"use client";

import { useActionState } from "react";
import { Send } from "lucide-react";
import { submitContact } from "@/app/actions/contact";
import { site } from "@/content/site";
import { LIMITS, contactMailto, type ContactState } from "@/lib/contact";
import { cn } from "@/lib/utils";

const initial: ContactState = { status: "idle" };

const fieldBase =
  "w-full rounded-md border bg-background px-4 py-3 text-sm text-foreground transition-colors placeholder:text-muted-foreground/80 focus-visible:border-primary";

/** Error text and values survive a failed submit so nothing has to be retyped. */
function errorFor(state: ContactState, field: "name" | "email" | "message") {
  return state.status === "invalid" ? state.errors[field] : undefined;
}
function valueFor(state: ContactState, field: "name" | "email" | "message") {
  return "values" in state ? state.values[field] : undefined;
}

/**
 * "Tell me what you're building" form (reference: its name / email / message
 * form). Posts to a server action; on a deployment with no mail transport
 * configured it falls back to a prefilled mailto rather than pretending to send.
 */
export function ContactForm() {
  const [state, formAction, pending] = useActionState(submitContact, initial);

  const mailto = contactMailto(site.email, "values" in state ? state.values : undefined);
  const failed = state.status === "unconfigured" || state.status === "error";

  return (
    <div className="rounded-lg border border-border bg-card p-6 md:p-8">
      <h3 className="text-xl font-extrabold tracking-tight stretch-108 md:text-2xl">
        Tell me what you&apos;re building
      </h3>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        A couple of lines about the app or the role is plenty. I read everything that arrives.
      </p>

      <form action={formAction} className="mt-6 grid gap-5" noValidate>
        {/* Honeypot: off-screen, not hidden, so bots that read the DOM still fill it. */}
        <div aria-hidden="true" className="absolute left-[-9999px] top-auto size-px overflow-hidden">
          <label htmlFor="contact-company">Company (leave this empty)</label>
          <input id="contact-company" name="company" type="text" tabIndex={-1} autoComplete="off" />
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="contact-name" className="mono-label mb-2 block uppercase text-muted-foreground">
              Your name
            </label>
            <input
              id="contact-name"
              name="name"
              type="text"
              required
              maxLength={LIMITS.name}
              autoComplete="name"
              defaultValue={valueFor(state, "name")}
              aria-invalid={errorFor(state, "name") ? true : undefined}
              aria-describedby={errorFor(state, "name") ? "contact-name-error" : undefined}
              placeholder="Yuvraj"
              className={cn(fieldBase, errorFor(state, "name") ? "border-destructive" : "border-input")}
            />
            {errorFor(state, "name") && (
              <p id="contact-name-error" className="mt-2 text-xs text-destructive">
                {errorFor(state, "name")}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="contact-email" className="mono-label mb-2 block uppercase text-muted-foreground">
              Email
            </label>
            <input
              id="contact-email"
              name="email"
              type="email"
              required
              maxLength={LIMITS.email}
              autoComplete="email"
              defaultValue={valueFor(state, "email")}
              aria-invalid={errorFor(state, "email") ? true : undefined}
              aria-describedby={errorFor(state, "email") ? "contact-email-error" : undefined}
              placeholder="you@company.com"
              className={cn(fieldBase, errorFor(state, "email") ? "border-destructive" : "border-input")}
            />
            {errorFor(state, "email") && (
              <p id="contact-email-error" className="mt-2 text-xs text-destructive">
                {errorFor(state, "email")}
              </p>
            )}
          </div>
        </div>

        <div>
          <label htmlFor="contact-message" className="mono-label mb-2 block uppercase text-muted-foreground">
            Message
          </label>
          <textarea
            id="contact-message"
            name="message"
            required
            rows={5}
            maxLength={LIMITS.message}
            defaultValue={valueFor(state, "message")}
            aria-invalid={errorFor(state, "message") ? true : undefined}
            aria-describedby={errorFor(state, "message") ? "contact-message-error" : undefined}
            placeholder="What are you building, and where do you need a hand?"
            className={cn(
              fieldBase,
              "resize-y",
              errorFor(state, "message") ? "border-destructive" : "border-input",
            )}
          />
          {errorFor(state, "message") && (
            <p id="contact-message-error" className="mt-2 text-xs text-destructive">
              {errorFor(state, "message")}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <button
            type="submit"
            disabled={pending}
            className="btn-push inline-flex items-center justify-center gap-2 rounded-full bg-primary px-7 py-3.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {pending ? "Sending…" : "Send message"}
            <Send aria-hidden="true" className="size-4" />
          </button>
          <p className="mono-label text-muted-foreground">
            Or email{" "}
            <a href={`mailto:${site.email}`} className="text-foreground underline-offset-4 hover:text-accent hover:underline">
              {site.email}
            </a>
          </p>
        </div>

        {/* One live region for every outcome, so a screen reader hears the result once. */}
        <div role="status" aria-live="polite" className="empty:hidden">
          {state.status === "sent" && (
            <p className="rounded-md border border-primary/40 bg-primary/10 px-4 py-3 text-sm text-accent">
              Thanks — your message is on its way. I&apos;ll reply to the address you gave.
            </p>
          )}
          {failed && (
            <div className="rounded-md border border-border bg-background px-4 py-3 text-sm text-muted-foreground">
              <p>
                {state.status === "unconfigured"
                  ? "This form is not wired up to an inbox on this deployment yet."
                  : state.reason}
              </p>
              <a
                href={mailto}
                className="mt-2 inline-flex min-h-11 items-center font-semibold text-accent underline-offset-4 hover:underline"
              >
                Send it by email instead →
              </a>
            </div>
          )}
        </div>
      </form>
    </div>
  );
}
