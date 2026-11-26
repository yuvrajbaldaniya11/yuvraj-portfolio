## Introduction

Token authentication for a mobile app looks simple: log in, get a JWT, send it with each request. The difficult parts appear later. A long-lived token stolen from a device works until it expires. A short-lived token logs users out constantly unless refresh works. When five requests fail with `401` at the same moment, a naive client fires five refresh calls, and with rotating refresh tokens four of them can lock the user out.

This article walks through a design that holds up: short-lived JWT access tokens, rotating opaque refresh tokens with reuse detection, an Express 5 server using `jsonwebtoken` 9, secure storage on the device, and a client interceptor that refreshes exactly once under concurrent failures.

## How the token pair works

The design uses two tokens with different jobs.

The **access token** is a signed JWT with a short lifetime, typically 5 to 15 minutes. The API verifies it statelessly, by checking the signature, expiry, issuer and audience, with no database lookup. Because it cannot be revoked cheaply, its short lifetime limits the damage if one leaks.

The **refresh token** is long-lived (days or weeks) and is accepted by exactly one endpoint, `/auth/refresh`. It does not need to be a JWT. A random opaque string, stored on the server as a hash, is simpler and can be revoked. Every refresh **rotates** it: the server marks the presented token as used and issues a new one in the same *family*.

Rotation is what enables **reuse detection**. A used refresh token should never be presented again. If one is, either an attacker or the legitimate client holds a copy that has already been rotated, and the server cannot tell which. The safe response is to revoke the whole family, which forces a fresh login on every holder.

## Implementation approach

### Server: issuing and verifying tokens

```ts
import { createHash, randomBytes } from "node:crypto";
import jwt from "jsonwebtoken";

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing env ${name}`);
  return value;
}

const ACCESS_SECRET = requireEnv("JWT_ACCESS_SECRET");
const JWT_OPTS = { issuer: "api.example.com", audience: "mobile-app" };

export function signAccessToken(userId: string): string {
  return jwt.sign({}, ACCESS_SECRET, {
    ...JWT_OPTS,
    algorithm: "HS256",
    subject: userId,
    expiresIn: 15 * 60, // seconds
  });
}

export function verifyAccessToken(token: string): string {
  const payload = jwt.verify(token, ACCESS_SECRET, {
    ...JWT_OPTS,
    algorithms: ["HS256"], // never let the token choose
  });
  if (typeof payload === "string" || !payload.sub) {
    throw new Error("Invalid token payload");
  }
  return payload.sub;
}

export const sha256 = (s: string) =>
  createHash("sha256").update(s).digest("hex");

export function newRefreshToken() {
  const token = randomBytes(32).toString("base64url");
  return { token, hash: sha256(token) };
}
```

`jwt.verify` throws on a bad signature or an expired token. The auth middleware catches the error, returns `401`, and puts the user ID on `res.locals` so you do not need to augment Express's `Request` type. For shared middleware such as validation and rate limiting, see [Building Secure REST APIs with Node.js and Express](/notes/secure-rest-apis-node-express).

### Server: rotation with reuse detection

Each stored refresh token holds a hash, a user ID, a family ID, an expiry, a `usedAt` timestamp and a `revokedAt` timestamp. The important step is claiming the token **atomically**. In MongoDB, that is a `findOneAndUpdate` filtered on `{ hash, usedAt: null }`, so two simultaneous requests cannot both succeed.

```ts
import { Router } from "express";
import { AppError } from "../http/errors.js";
import { newRefreshToken, sha256, signAccessToken } from "./tokens.js";
import { refreshStore } from "./refresh-store.js"; // your DB layer

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;
const invalid = () =>
  new AppError(401, "invalid_refresh_token", "Please sign in again.");
export const authRouter = Router();

authRouter.post("/auth/refresh", async (req, res) => {
  const presented: unknown = req.body?.refreshToken;
  if (typeof presented !== "string") {
    throw new AppError(400, "missing_refresh_token", "Missing token.");
  }
  const hash = sha256(presented);
  const claimed = await refreshStore.claimUnused(hash);

  if (!claimed) {
    const known = await refreshStore.findByHash(hash);
    // A rotated token came back: assume theft, end the family.
    if (known) await refreshStore.revokeFamily(known.familyId);
    throw invalid();
  }
  if (claimed.revokedAt || claimed.expiresAt <= new Date()) {
    throw invalid();
  }

  const next = newRefreshToken();
  await refreshStore.insert({
    hash: next.hash,
    userId: claimed.userId,
    familyId: claimed.familyId,
    expiresAt: new Date(Date.now() + THIRTY_DAYS_MS),
  });
  res.json({
    accessToken: signAccessToken(claimed.userId),
    refreshToken: next.token,
  });
});
```

Express 5 forwards errors thrown in async handlers to the error middleware, so the `AppError`s above and any database failure reach the single error handler from the REST API article, with no try/catch in the route. Note also that `req.body` is `undefined` in Express 5 unless a body parser such as `express.json()` ran, which is why the handler reads it with optional chaining. On login, create a new family ID and insert the first refresh token the same way. To model the refresh token collection with a TTL index on `expiresAt`, see [MongoDB Data Modeling for Mobile Backends](/notes/mongodb-data-modeling-mobile).

### Client: storing tokens securely

Keep the access token in memory only. Persist the refresh token in the platform keystore. Never put either token in AsyncStorage: it is unencrypted, and on a rooted device or through a backup it can be read as plain text. With Expo, use `expo-secure-store`. In a bare React Native app, `react-native-keychain` offers equivalent Keychain and Keystore storage.

```ts
import * as SecureStore from "expo-secure-store";

const KEY = "auth.refreshToken";
const options: SecureStore.SecureStoreOptions = {
  // iOS: never synced or restored to another device.
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
};

export const tokenStorage = {
  saveRefresh: (token: string) =>
    SecureStore.setItemAsync(KEY, token, options),
  loadRefresh: () => SecureStore.getItemAsync(KEY, options),
  clear: () => SecureStore.deleteItemAsync(KEY, options),
};
```

`WHEN_UNLOCKED_THIS_DEVICE_ONLY` means a background task cannot read the token while the phone is locked. If your app refreshes in the background, weigh that against `AFTER_FIRST_UNLOCK`. The storage behavior differs by platform. On iOS, Keychain items can survive an uninstall. On Android, `expo-secure-store` data is removed with the app and, by default, excluded from Auto Backup. Read the [SecureStore documentation](https://docs.expo.dev/versions/latest/sdk/securestore/) for your SDK version.

### Client: single-flight refresh under concurrent 401s

Every request that fails with `401` should wait on the *same* refresh promise:

```ts
import axios from "axios";
import { tokenStorage } from "./token-storage";

type TokenPair = { accessToken: string; refreshToken: string };
export class SessionExpiredError extends Error {}

const API_URL = "https://api.example.com";
export const authClient = axios.create({ baseURL: API_URL });
let accessToken: string | null = null;
let inFlight: Promise<string> | null = null;

export const getAccessToken = () => accessToken;
export const setAccessToken = (t: string | null) => { accessToken = t; };

export function refreshOnce(): Promise<string> {
  inFlight ??= (async () => {
    const refreshToken = await tokenStorage.loadRefresh();
    if (!refreshToken) throw new SessionExpiredError();
    try {
      const { data } = await authClient.post<TokenPair>(
        "/auth/refresh", { refreshToken });
      await tokenStorage.saveRefresh(data.refreshToken);
      accessToken = data.accessToken;
      return data.accessToken;
    } catch (e) {
      const status = axios.isAxiosError(e) ? e.response?.status : 0;
      if (status === 401) throw new SessionExpiredError();
      throw e; // network error: keep the session, let the UI retry
    }
  })().finally(() => { inFlight = null; });
  return inFlight;
}
```

The interceptor retries each request at most once, and skips the refresh when another request has already refreshed:

```ts
import axios, { type InternalAxiosRequestConfig } from "axios";
import { getAccessToken, refreshOnce, SessionExpiredError } from "./refresh";
// Calls setAccessToken(null), tokenStorage.clear() and resets app state.
import { signOutLocally } from "./session";

type Retriable = InternalAxiosRequestConfig & { _retried?: boolean };
export const api = axios.create({ baseURL: "https://api.example.com" });

api.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(undefined, async (error: unknown) => {
  if (!axios.isAxiosError(error) || error.response?.status !== 401) {
    throw error;
  }
  const config = error.config as Retriable | undefined;
  if (!config || config._retried) throw error;
  config._retried = true;
  try {
    const current = getAccessToken();
    const sentWith = config.headers.Authorization;
    const token = current && sentWith !== `Bearer ${current}`
      ? current // another request already refreshed
      : await refreshOnce();
    config.headers.Authorization = `Bearer ${token}`;
    return api(config);
  } catch (e) {
    if (e instanceof SessionExpiredError) await signOutLocally();
    throw e;
  }
});
```

The refresh call uses a separate `authClient` with no interceptor. If it went through `api`, a `401` from `/auth/refresh` would trigger another refresh and loop. A failed refresh caused by a network error does not log the user out. Only a definitive `401` from the server does. How the navigator reacts to sign-out is covered in [React Navigation, Authentication Flows and Deep Linking](/notes/react-navigation-auth-deep-linking).

### Logout and revocation

On logout, send the refresh token to `/auth/logout`, revoke its family on the server, then clear secure storage and in-memory state. Clear local state even if the request fails. The access token stays valid until it expires, which is the trade-off you accept for stateless verification. If that window is too long, for example after a password change or an account ban, store a `tokenVersion` on the user, include it as a claim, and compare it on sensitive routes. That puts a database read back on those routes. "Log out everywhere" means revoking every family for the user.

## Common mistakes and pitfalls

- Storing tokens in AsyncStorage, or logging them in request interceptors and crash reports.
- Not pinning `algorithms` in `jwt.verify`. Always state the algorithms you accept.
- Putting personal data in the JWT payload. It is Base64-encoded, not encrypted.
- Refreshing on every `401` without single-flight logic. With rotation, concurrent refreshes trigger reuse detection and end the session.
- Logging the user out on a network error during refresh. A user in a tunnel should not lose their session.
- Saving the new refresh token *after* other async work. If the app is killed in between, the next launch presents a rotated token.

## Security and reliability considerations

Reuse detection has a false-positive mode. Suppose the server rotates the token, but the response never reaches the device because of a dropped connection or an app kill. The client then retries with the old token, and the server reads that as theft. Many implementations allow a short grace window, a few seconds, in which a just-used token returns the same new pair instead of revoking the family. It is a deliberate trade between security and user frustration, so make it explicit and log every time it is used.

Also set an absolute lifetime for each family, so a session cannot be extended forever by sliding refreshes. Rate-limit `/auth/refresh` and `/auth/login`. If several services verify tokens, move to an asymmetric algorithm such as RS256 or ES256 with a `kid` header, so only the auth service holds the signing key and keys can be rotated. `jwt.verify` accepts a small `clockTolerance` for servers with slightly mismatched clocks.

## Testing and debugging

- Write server integration tests (for example with Supertest) for these cases: refresh succeeds once; presenting the same token twice returns `401` and revokes the family; and an expired access token returns `401`.
- Test the client by firing five concurrent requests against a mocked adapter that returns `401`. Assert exactly one refresh call and five successful retries.
- Use short lifetimes (such as 30 seconds) in a staging build to exercise refresh during manual QA.
- Decode tokens locally with `jwt.decode` or a local script. Do not paste production tokens into third-party websites.
- Log the family ID and the refresh outcome, never the token itself.

## Key takeaways

- Use short-lived JWT access tokens in memory and long-lived opaque refresh tokens in the Keychain or Keystore, never AsyncStorage.
- Rotate refresh tokens on every use, claim them atomically, and revoke the family on reuse.
- Funnel concurrent `401`s through one shared refresh promise, and retry each request once.
- Log out only on a definitive refresh failure, not on network errors.
- Pin algorithms, keep personal data out of payloads, and set an absolute session lifetime.
- Decide consciously how you will handle the stale-access-token window after logout.
