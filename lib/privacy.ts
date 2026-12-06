import { createHash } from "crypto";

/** One-way hash of an IP address — raw IPs are never stored. */
export function hashIp(ip: string | null): string | null {
  if (!ip) return null;
  return createHash("sha256").update(ip).digest("hex").slice(0, 32);
}

/** "user@gmail.com" -> "gmail.com" (model feature `email_domain`). */
export function emailDomain(email: string): string {
  const at = email.lastIndexOf("@");
  return at >= 0 ? email.slice(at + 1).toLowerCase() : "";
}

/** Well-known disposable/temporary email domains (small built-in list). */
const DISPOSABLE_DOMAINS = new Set([
  "tempmail.com", "temp-mail.org", "10minutemail.com", "guerrillamail.com",
  "mailinator.com", "yopmail.com", "throwawaymail.com", "dispostable.com",
  "tempmail.dev", "trashmail.com", "fakeinbox.com", "sharklasers.com",
  "getnada.com", "maildrop.cc", "teml.net", "moakt.com", "emailondeck.com",
  "33mail.com", "inboxkitten.com", "tempmailo.com", "burnermail.io",
]);

export function isDisposableEmail(email: string): boolean {
  return DISPOSABLE_DOMAINS.has(emailDomain(email));
}
