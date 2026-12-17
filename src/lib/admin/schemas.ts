import { z } from "zod";

import { isValidKenyanPhone } from "@/lib/phone";

/**
 * Validation schemas for the /admin edit forms and auth. Every server action
 * re-validates with these — the client forms mirror them for instant
 * feedback only.
 */

export const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
  return UUID_RE.test(value);
}

/** Split a comma/newline-separated list into trimmed, non-empty items. */
export function splitCsv(raw: string, maxItems = 20): string[] {
  return raw
    .split(/[,\n]/)
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, maxItems);
}

const phoneField = z
  .string()
  .trim()
  .min(1, "Please add a phone number")
  .refine(isValidKenyanPhone, "Enter a Kenyan number, e.g. 0712 345 678");

const optionalCount = z
  .union([z.literal(""), z.coerce.number().int("Use whole numbers").min(0).max(1000)])
  .transform((value) => (value === "" ? null : value));

// HTML checkboxes submit "on" when checked and are omitted when unchecked.
// All admin forms also send an explicit boolean from tests / API callers.
const checkboxField = z.preprocess(
  (value) => value === true || value === "on" || value === "true" || value === "1",
  z.boolean(),
);

export const adminEmailSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Enter your email address")
    .max(200, "That email is too long")
    .email("That email doesn't look right"),
});

export const adminFundiSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(100, "Keep the name under 100 characters"),
  trade: z
    .string()
    .trim()
    .min(2, "Trade must be at least 2 characters")
    .max(60, "Keep the trade under 60 characters"),
  areas: z
    .string()
    .trim()
    .min(2, "Add at least one area")
    .max(300, "Keep the areas under 300 characters"),
  languages: z
    .string()
    .trim()
    .max(200, "Keep the languages under 200 characters"),
  bio: z
    .string()
    .trim()
    .min(10, "Bio must be at least 10 characters")
    .max(1200, "Keep the bio under 1200 characters"),
  phone: phoneField,
});

export const adminCatchSchema = z.object({
  sellerName: z
    .string()
    .trim()
    .min(2, "Seller name must be at least 2 characters")
    .max(80, "Keep the seller name under 80 characters"),
  phone: phoneField,
  species: z
    .string()
    .trim()
    .min(2, "Species must be at least 2 characters")
    .max(60, "Keep the species under 60 characters"),
  pricePerKg: z.coerce
    .number({ error: "Enter a price per kg in KES" })
    .int("Use a whole shilling amount")
    .min(1, "Price per kg must be at least 1")
    .max(1_000_000, "That price looks too high"),
  quantityKg: z.coerce
    .number({ error: "Enter the quantity in kg" })
    .positive("Quantity must be greater than 0")
    .max(100_000, "That quantity looks too high"),
  landingSite: z
    .string()
    .trim()
    .min(2, "Landing site must be at least 2 characters")
    .max(80, "Keep the landing site under 80 characters"),
  status: z.enum(["pending", "approved", "rejected"]),
  renewFor24h: checkboxField,
});

export const adminPropertySchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, "Title must be at least 2 characters")
    .max(140, "Keep the title under 140 characters"),
  slug: z
    .string()
    .trim()
    .min(2, "Slug must be at least 2 characters")
    .max(100, "Keep the slug under 100 characters")
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "Use lowercase letters, numbers and single hyphens only",
    ),
  area: z
    .string()
    .trim()
    .min(2, "Area must be at least 2 characters")
    .max(80, "Keep the area under 80 characters"),
  type: z.enum(["villa", "house", "apartment", "land"]),
  status: z.enum(["for-sale", "for-rent", "just-listed"]),
  priceKes: z.coerce
    .number({ error: "Enter the price in KES" })
    .int("Use a whole shilling amount")
    .min(1, "Price must be at least 1")
    .max(999_999_999_999, "That price looks too high"),
  isMonthly: checkboxField,
  beds: optionalCount,
  baths: optionalCount,
  sizeSqm: z.coerce
    .number({ error: "Enter the size in square metres" })
    .int("Use whole square metres")
    .min(1, "Size must be greater than 0")
    .max(1_000_000, "That size looks too high"),
  features: z
    .string()
    .trim()
    .max(600, "Keep the features list under 600 characters"),
  description: z
    .string()
    .trim()
    .min(10, "Description must be at least 10 characters")
    .max(4000, "Keep the description under 4000 characters"),
  hasVirtualTour: checkboxField,
  agentId: z.string().regex(UUID_RE, "Choose an agent"),
  imageSrc: z
    .string()
    .trim()
    .min(2, "Image path or URL is required")
    .max(500, "Keep the image path under 500 characters"),
  imageAlt: z
    .string()
    .trim()
    .min(2, "Image alt text is required")
    .max(300, "Keep the alt text under 300 characters"),
  imageWidth: z.coerce
    .number({ error: "Enter the image width" })
    .int("Use whole pixels")
    .min(1, "Width must be greater than 0")
    .max(20_000, "Width looks too large"),
  imageHeight: z.coerce
    .number({ error: "Enter the image height" })
    .int("Use whole pixels")
    .min(1, "Height must be greater than 0")
    .max(20_000, "Height looks too large"),
  approved: checkboxField,
});

export const adminAgentSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(100, "Keep the name under 100 characters"),
  initials: z
    .string()
    .trim()
    .min(1, "Initials are required")
    .max(4, "Use up to 4 characters"),
  role: z
    .string()
    .trim()
    .min(2, "Role must be at least 2 characters")
    .max(80, "Keep the role under 80 characters"),
  languages: z
    .string()
    .trim()
    .max(200, "Keep the languages under 200 characters"),
  areas: z
    .string()
    .trim()
    .min(2, "Add at least one area")
    .max(300, "Keep the areas under 300 characters"),
  blurb: z
    .string()
    .trim()
    .max(500, "Keep the blurb under 500 characters"),
  whatsappNumber: phoneField,
  isActive: checkboxField,
});

export type AdminFundiInput = z.input<typeof adminFundiSchema>;
export type AdminCatchInput = z.input<typeof adminCatchSchema>;
export type AdminPropertyInput = z.input<typeof adminPropertySchema>;
export type AdminAgentInput = z.input<typeof adminAgentSchema>;
