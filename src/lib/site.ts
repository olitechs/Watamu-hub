/**
 * Canonical site metadata, shared by the layout, sitemap, robots.txt and the
 * footer so the public URL and contact details only live in one place.
 *
 * `NEXT_PUBLIC_SITE_URL` wins in production; the fallback is the production
 * domain used by the contact email.
 *
 * TODO verify: confirm `watamuhub.co.ke` is the live domain and that the
 * social accounts below exist before launch. Until then the footer renders
 * them as clearly marked "coming soon" placeholders.
 */

export const SITE_NAME = "Watamu Hub";

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://watamuhub.co.ke"
).replace(/\/+$/, "");

export const CONTACT_EMAIL = "hello@watamuhub.co.ke";

/** WhatsApp number in wa.me format (country code + digits, no `+`). */
export const CONTACT_WHATSAPP = "254745043121";

/** Human-readable version of {@link CONTACT_WHATSAPP}. */
export const CONTACT_WHATSAPP_LABEL = "+254 745 043 121";

export interface SocialLink {
  label: string;
  /** `null` means the official account is not known yet (placeholder). */
  href: string | null;
}

/**
 * TODO verify: replace `null` with the official profile URLs once the
 * accounts exist. The footer labels `null` entries as "coming soon" instead
 * of linking to a platform homepage.
 */
export const SOCIAL_LINKS: SocialLink[] = [
  { label: "Instagram", href: null },
  { label: "Facebook", href: null },
  { label: "LinkedIn", href: null },
];
