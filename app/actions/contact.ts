"use server";

import { headers } from "next/headers";
import { site } from "@/content/site";
import { validateContact, type ContactFields, type ContactState } from "@/lib/contact";

/**
 * Contact-form server action.
 *
 * Delivery is optional by design: set RESEND_API_KEY (and optionally
 * CONTACT_FROM_EMAIL) in the environment and submissions are emailed to
 * site.email. With no key the action returns "unconfigured" and the form falls
 * back to a prefilled mailto, so the section still works on a fresh deploy
 * instead of silently swallowing messages. See docs/CONTENT_TODO.md.
 */

/** Sliding-window limit per IP. In-memory, so it resets when the lambda does. */
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 3;
const hits = new Map<string, number[]>();

function rateLimited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= MAX_PER_WINDOW) {
    hits.set(ip, recent);
    return true;
  }
  recent.push(now);
  hits.set(ip, recent);
  // Keep the map from growing without bound on a long-lived instance.
  if (hits.size > 5000) for (const [k, v] of hits) if (v.every((t) => now - t >= WINDOW_MS)) hits.delete(k);
  return false;
}

async function send(fields: ContactFields) {
  const key = process.env.RESEND_API_KEY;
  if (!key) return "unconfigured" as const;

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      // Resend requires a verified sender; onboarding@resend.dev works for tests.
      from: process.env.CONTACT_FROM_EMAIL ?? "Portfolio <onboarding@resend.dev>",
      to: [site.email],
      reply_to: fields.email,
      subject: `Portfolio enquiry from ${fields.name}`,
      text: `${fields.message}\n\n— ${fields.name} <${fields.email}>`,
    }),
  });

  if (!res.ok) {
    console.error("[contact] Resend rejected the message:", res.status, await res.text().catch(() => ""));
    return "failed" as const;
  }
  return "sent" as const;
}

export async function submitContact(_prev: ContactState, formData: FormData): Promise<ContactState> {
  const fields: ContactFields = {
    name: String(formData.get("name") ?? ""),
    email: String(formData.get("email") ?? ""),
    message: String(formData.get("message") ?? ""),
  };

  // Honeypot: a field hidden from people but filled in by naive bots. Report
  // success so the bot does not learn to adapt; nothing is sent.
  if (String(formData.get("company") ?? "").trim() !== "") return { status: "sent" };

  const errors = validateContact(fields);
  if (Object.keys(errors).length > 0) return { status: "invalid", errors, values: fields };

  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (rateLimited(ip)) {
    return {
      status: "error",
      reason: "A few messages have already gone through from here. Please try again in a few minutes.",
      values: fields,
    };
  }

  const trimmed: ContactFields = {
    name: fields.name.trim(),
    email: fields.email.trim(),
    message: fields.message.trim(),
  };

  try {
    const result = await send(trimmed);
    if (result === "sent") return { status: "sent" };
    if (result === "unconfigured") return { status: "unconfigured", values: trimmed };
    return {
      status: "error",
      reason: "The message could not be delivered just now.",
      values: trimmed,
    };
  } catch (err) {
    console.error("[contact] send threw:", err);
    return {
      status: "error",
      reason: "The message could not be delivered just now.",
      values: trimmed,
    };
  }
}
