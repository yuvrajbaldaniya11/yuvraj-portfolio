/**
 * Contact-form shapes and validation. Pure functions only, so the same rules
 * run on the client (instant feedback) and on the server (the rules that
 * actually count).
 */

export type ContactFields = { name: string; email: string; message: string };

export type FieldErrors = Partial<Record<keyof ContactFields, string>>;

export type ContactState =
  /** Nothing submitted yet. */
  | { status: "idle" }
  /** Delivered to the owner's inbox. */
  | { status: "sent" }
  /** The submission did not validate; `errors` is keyed by field. */
  | { status: "invalid"; errors: FieldErrors; values: ContactFields }
  /**
   * No mail transport is configured on this deployment (no RESEND_API_KEY), so
   * the form cannot deliver. The UI falls back to a prefilled mailto.
   */
  | { status: "unconfigured"; values: ContactFields }
  /** Transport was configured but the send failed, or the sender was rate limited. */
  | { status: "error"; reason: string; values: ContactFields };

export const LIMITS = { name: 80, email: 160, message: 2000 } as const;

/** Deliberately permissive: one @, a dot in the domain, no spaces. */
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateContact(fields: ContactFields): FieldErrors {
  const errors: FieldErrors = {};
  const name = fields.name.trim();
  const email = fields.email.trim();
  const message = fields.message.trim();

  if (name.length < 2) errors.name = "Please enter your name.";
  else if (name.length > LIMITS.name) errors.name = `Keep this under ${LIMITS.name} characters.`;

  if (!email) errors.email = "Please enter an email address so I can reply.";
  else if (!EMAIL.test(email)) errors.email = "That does not look like an email address.";
  else if (email.length > LIMITS.email) errors.email = `Keep this under ${LIMITS.email} characters.`;

  if (message.length < 10) errors.message = "Tell me a little more — at least 10 characters.";
  else if (message.length > LIMITS.message)
    errors.message = `Keep this under ${LIMITS.message} characters.`;

  return errors;
}

/** A prefilled mailto used as the fallback when the form cannot deliver. */
export function contactMailto(to: string, fields: Partial<ContactFields> = {}) {
  const subject = fields.name ? `Portfolio enquiry from ${fields.name}` : "Portfolio enquiry";
  const body = [fields.message, fields.email && `\n\n— ${fields.name ?? ""} <${fields.email}>`]
    .filter(Boolean)
    .join("");
  const params = new URLSearchParams({ subject });
  if (body) params.set("body", body);
  return `mailto:${to}?${params.toString()}`;
}
