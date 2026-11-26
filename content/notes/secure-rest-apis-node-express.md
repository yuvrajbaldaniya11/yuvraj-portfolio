## Introduction

A REST API behind a mobile app has a constraint that a website backend does not. You cannot redeploy the client. Every version of the app that is still installed keeps calling the API with whatever request shapes it was built with, for months. At the same time, the API is public. Anyone can extract its base URL from the app bundle and call it with curl, so the app is not the only client you have to defend against.

This article shows how to structure an Express 5 API so that validation, errors, rate limits and versioning are handled once, consistently, instead of being reinvented in every route handler. The examples use TypeScript, zod 4, helmet 8, express-rate-limit 8 and pino-http.

## What Express 5 changes

Express 5 is the current major version, and a few of its changes affect how you write an API.

- **Async errors propagate.** If an async handler or middleware returns a rejected promise, Express 5 passes the error to `next(err)` for you. The `asyncHandler` wrappers and try/catch blocks that only call `next` are no longer needed.
- **`req.query` is a getter.** You cannot assign coerced or validated values back to it. Parse it into a local variable instead.
- **`req.body` is `undefined`** when no body parser ran. It is no longer `{}`, so a missing `express.json()` fails loudly.
- **Path syntax is stricter.** Wildcards must be named, as in `/*splat`, and optional segments use braces, as in `/files{/:name}`. Regex characters in path strings are no longer supported.

## Layered structure

Keep three layers, each with one job.

- **Routes** map a method and path to middleware and a controller. They contain no logic.
- **Controllers** translate HTTP into function calls. They validate the input, call a service and shape the response.
- **Services** hold the business rules and data access. They know nothing about `req` or `res`, so you can call them from a job, a script or a test.

This split is what makes the rest of the article cheap. Validation lives at the controller boundary, and errors all leave through one handler.

```ts
import { Router, type Request, type Response } from "express";
import { z } from "zod";
import { requireAuth, currentUserId } from "../auth/session.js";
import { ordersService } from "./orders.service.js";

const ListQuery = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(20),
  cursor: z.string().max(200).optional(),
});

const CreateBody = z.strictObject({
  items: z.array(z.strictObject({
    productId: z.string().regex(/^[a-f0-9]{24}$/),
    qty: z.number().int().min(1).max(20),
  })).min(1).max(50),
  note: z.string().trim().max(500).optional(),
});

async function list(req: Request, res: Response) {
  const query = ListQuery.parse(req.query); // throws ZodError
  const page = await ordersService.list(currentUserId(req), query);
  res.json({ data: page.items, nextCursor: page.nextCursor });
}

async function create(req: Request, res: Response) {
  const body = CreateBody.parse(req.body);
  const order = await ordersService.create(currentUserId(req), body);
  res.status(201).json({ data: order });
}

export const ordersRouter = Router()
  .get("/", requireAuth, list)
  .post("/", requireAuth, create);
```

`z.strictObject` rejects unknown keys. That blocks mass-assignment bugs, where a client sends `"status": "paid"` and a careless spread copies it into the database. The user ID comes from the verified token, never from the body. Token handling itself is covered in [JWT Authentication for Mobile Applications](/notes/jwt-auth-mobile).

## One error shape

Mobile clients need a stable, machine-readable error contract. The app branches on `code`, shows `message` only when it is safe for users, and attaches `requestId` to support tickets and crash reports.

```ts
import type { ErrorRequestHandler } from "express";
import { z } from "zod";

export class AppError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
  }
}

export const errorHandler: ErrorRequestHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err);
  let e: AppError;
  if (err instanceof AppError) e = err;
  else if (err instanceof z.ZodError)
    e = new AppError(400, "invalid_request", "Invalid input.",
      err.issues.map((i) => ({ path: i.path.join("."), msg: i.message })));
  else if (err?.type === "entity.too.large")
    e = new AppError(413, "payload_too_large", "Body too large.");
  else if (err?.type === "entity.parse.failed")
    e = new AppError(400, "malformed_json", "Malformed JSON.");
  else {
    req.log.error({ err }, "unhandled error");
    e = new AppError(500, "internal", "Something went wrong.");
  }
  res.status(e.status).json({ error: {
    code: e.code, message: e.message,
    details: e.details, requestId: req.id,
  } });
};
```

Only `AppError` messages reach the client. An unexpected error is logged with its stack and returned as a generic 500, so a database error message or a file path never ends up in a response.

## Common mistakes and pitfalls

- **Treating CORS as security.** CORS only tells browsers which origins may read responses. Native apps do not enforce it, and neither does curl. Configure it for your web clients and rely on authentication for everything else.
- **Validating only the body.** Path params and query strings are attacker-controlled too. A `limit=100000` query is a denial-of-service request.
- **Wrong `trust proxy`.** Behind a load balancer, `req.ip` is the balancer's address unless you set `trust proxy`. If you set it to `true`, any client can spoof `X-Forwarded-For`. Set the exact number of proxy hops.
- **Breaking response shapes.** Renaming a field, or turning a nullable field into a required one, breaks every installed build that still reads the old shape.
- **Logging request bodies.** They contain passwords, tokens, OTPs and personal data. Log metadata by default and redact headers explicitly.

## Security hardening

Wire the defaults in one place, in a deliberate order: the cheapest rejection first, then parsing, then routes, then the error handler last.

```ts
import express from "express";
import helmet from "helmet";
import cors from "cors";
import { pinoHttp } from "pino-http";
import { rateLimit } from "express-rate-limit";
import { v1Router } from "./v1/index.js";
import { errorHandler, AppError } from "./http/errors.js";

export const app = express();
app.set("trust proxy", 1); // exactly one load balancer in front

app.use(pinoHttp({
  redact: ["req.headers.authorization", "req.headers.cookie"],
}));
app.use(helmet());
app.use(cors({ origin: ["https://admin.example.com"] }));
app.use(rateLimit({
  windowMs: 60_000,
  limit: 300,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  handler: (_req, _res, next) =>
    next(new AppError(429, "rate_limited", "Too many requests.")),
}));
app.use(express.json({ limit: "100kb" }));

app.use("/v1", v1Router);
app.use((_req, _res, next) =>
  next(new AppError(404, "not_found", "Route not found.")));
app.use(errorHandler);
```

A few of these settings need context.

- `helmet()` sets headers such as `Strict-Transport-Security` and `X-Content-Type-Options`, and removes `X-Powered-By`. Most of them matter for browsers, but they cost nothing and protect any web client that shares the API.
- The JSON limit makes oversized bodies fail before any parsing work. Raise it per route for genuine bulk endpoints rather than globally. Send file uploads directly to object storage with signed URLs, not through Express.
- The global limiter is a coarse flood guard. Mobile users often share an IPv4 address through carrier-grade NAT, so keep per-IP limits generous, and add a much stricter limiter on login, OTP and password-reset routes. The default store is in-memory and per process. With several instances, use a shared store such as Redis, or each instance counts separately.

### Versioning for clients you cannot force-update

Prefix routes with a major version (`/v1`) and treat everything under it as a contract. You can add optional fields and new endpoints freely. Removing or renaming anything requires `/v2`, and `/v1` stays up until analytics show its traffic is negligible.

```ts
import type { RequestHandler } from "express";
import { AppError } from "../http/errors.js";

// Example value. Raise it when a build can no longer use the API.
const MIN_SUPPORTED_BUILD = 120;

export const requireSupportedBuild: RequestHandler = (req, _res, next) => {
  const build = Number(req.get("X-App-Build"));
  if (Number.isInteger(build) && build < MIN_SUPPORTED_BUILD) {
    throw new AppError(426, "upgrade_required", "Please update the app.");
  }
  next();
};
```

The app sends its build number on every request and shows a blocking update screen on `upgrade_required`. This is your last resort, so ship the handling for it in the very first release. A softer, earlier nudge can come from [Remote Config](/notes/remote-config-feature-rollouts).

## Testing and debugging

Because `app` is exported without calling `listen`, integration tests can drive it in-process with `supertest`. Test the edges, not only the happy path:

- a body with an unknown key returns 400 with `invalid_request`;
- a 200 KB body returns 413 in the standard error shape;
- with a login limiter of, say, 10 attempts per window, the 11th returns 429;
- a request with `X-App-Build: 1` returns 426;
- a thrown non-`AppError` returns a generic 500 and does not leak its message.

Snapshot the JSON shape of key responses, so that an accidental breaking change fails CI rather than an installed app.

In production, return `requestId` in every error and have the mobile app attach it to Crashlytics logs. You can then go from a user's crash report straight to the server log line. Data modelling and pagination for these endpoints are covered in [MongoDB Data Modeling for Mobile Backends](/notes/mongodb-data-modeling-mobile).

## Key takeaways

- Express 5 forwards async errors automatically, so put all error mapping in one handler that returns `{ error: { code, message, details, requestId } }`.
- Validate body, query and params with zod at the controller boundary, and use strict objects to block mass assignment.
- Keep services free of `req` and `res` so they stay reusable and testable.
- Use helmet, a body size limit, a correct `trust proxy` and layered rate limits, and remember that CORS is not access control.
- Redact authorization headers and never log bodies by default.
- Version the API under `/v1`, make only additive changes within a version, and ship a minimum-build gate from day one.
