import { z } from "zod";
import { isValidKenyanPhone, normaliseKenyanPhone } from "./phone";

/**
 * Catch Board validation, shared by the "Post today's catch" form (instant
 * feedback) and the server action (authoritative check). Phone numbers must
 * normalise to +254 and are only used for the click-to-chat button.
 */
export const catchSchema = z.object({
  sellerName: z
    .string()
    .trim()
    .min(2, "Please tell us your name")
    .max(80, "That name is a little long"),
  phone: z
    .string()
    .trim()
    .min(1, "Please add a phone number")
    .refine(isValidKenyanPhone, "Enter a Kenyan number, e.g. 0712 345 678"),
  species: z
    .string()
    .trim()
    .min(2, "What fish or seafood is it? e.g. Red snapper")
    .max(60, "Keep the species under 60 characters"),
  pricePerKg: z.coerce
    .number({ error: "Enter a price per kg in KES" })
    .int("Use a whole shilling amount")
    .min(1, "Enter a price per kg in KES")
    .max(1_000_000, "That price looks too high"),
  quantityKg: z.coerce
    .number({ error: "Enter how many kg you have" })
    .positive("Enter how many kg you have")
    .max(100_000, "That quantity looks too high"),
  landingSite: z
    .string()
    .trim()
    .min(2, "Where is it landing? e.g. Watamu Fish Market")
    .max(80, "Keep the landing site under 80 characters"),
});

export type CatchInput = z.input<typeof catchSchema>;
export type CatchValues = z.output<typeof catchSchema>;

/** Raw values captured in the form for the WhatsApp fallback. */
export type CatchFallback = {
  sellerName: string;
  phone: string;
  species: string;
  pricePerKg: string;
  quantityKg: string;
  landingSite: string;
};

export const MAX_CATCH_PHOTO_BYTES = 5 * 1024 * 1024; // 5 MB
export const CATCH_PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export type CatchPhotoType = (typeof CATCH_PHOTO_TYPES)[number];

export function catchPhotoExtension(type: string): string | null {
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
export function normalisedCatchPhone(raw: string): string {
  return normaliseKenyanPhone(raw) ?? raw;
}

/** Round a quantity to 2 decimal places to match numeric(10, 2). */
export function roundQuantityKg(value: number): number {
  return Math.round(value * 100) / 100;
}
