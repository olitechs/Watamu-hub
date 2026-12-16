import { z } from "zod";
import { isValidKenyanPhone, normaliseKenyanPhone } from "./phone";

/**
 * Fundi Finder validation shared by the join form (instant feedback) and the
 * server action (authoritative check) — same pattern as `enquirySchema`.
 * Phone numbers must normalise to +254. Areas and languages are entered as
 * comma-separated lists and split server-side.
 */
export const fundiJoinSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Please tell us your name")
    .max(100, "That name is a little long"),
  trade: z
    .string()
    .trim()
    .min(2, "What's your trade? e.g. Plumber")
    .max(60, "Keep the trade under 60 characters"),
  areas: z
    .string()
    .trim()
    .min(2, "Which areas do you cover? e.g. Watamu town, Turtle Bay")
    .max(240, "Keep the areas list under 240 characters"),
  languages: z
    .string()
    .trim()
    .max(160, "Keep the languages list under 160 characters")
    .optional(),
  bio: z
    .string()
    .trim()
    .min(30, "Tell neighbours a little more — at least 30 characters")
    .max(600, "Keep your bio under 600 characters"),
  phone: z
    .string()
    .trim()
    .min(1, "Please add a phone number")
    .refine(isValidKenyanPhone, "Enter a Kenyan number, e.g. 0712 345 678"),
});

export type FundiJoinInput = z.input<typeof fundiJoinSchema>;
export type FundiJoinValues = z.output<typeof fundiJoinSchema>;

/** Raw values captured in the form for the WhatsApp fallback. */
export type FundiJoinFallback = {
  name: string;
  trade: string;
  areas: string;
  languages: string;
  bio: string;
  phone: string;
};

export const MAX_FUNDI_PHOTO_BYTES = 5 * 1024 * 1024; // 5 MB
export const FUNDI_PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export type FundiPhotoType = (typeof FUNDI_PHOTO_TYPES)[number];

export function fundiPhotoExtension(type: string): string | null {
  switch (type) {
    case "image/jpeg":
      return "jpg";
    case "image/png":
      return "png";
    case "image/webp":
      return "webp";
    default:
      return null;
  }
}

/** Normalise phone for storage once the schema has approved it. */
export function normalisedFundiPhone(raw: string): string {
  return normaliseKenyanPhone(raw) ?? raw;
}

/** Split a comma/newline-separated list into trimmed, non-empty items. */
export function splitList(raw: string, maxItems = 12): string[] {
  return raw
    .split(/[,\n]/)
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, maxItems);
}
