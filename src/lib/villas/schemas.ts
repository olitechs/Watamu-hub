import { z } from "zod";

import { daysBetween, isYmd } from "@/lib/ical";
import { validateIcalUrlSyntax } from "@/lib/villas/url";

/** Validation schemas for Villa Sync auth and owner forms. */

export const ownerEmailSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Enter your email address")
    .max(200, "That email is too long")
    .email("That email doesn't look right"),
});

export const villaNameSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Villa name must be at least 2 characters")
    .max(120, "Keep the villa name under 120 characters"),
});

export const icalSourceSchema = z.object({
  source: z.enum(["airbnb", "booking", "other"], {
    error: "Choose the calendar source",
  }),
  url: z
    .string()
    .trim()
    .min(1, "Paste your iCal URL")
    .max(2048, "That URL is too long")
    .superRefine((value, ctx) => {
      const check = validateIcalUrlSyntax(value);
      if (!check.ok) {
        ctx.addIssue({ code: "custom", message: check.message });
      }
    }),
});

export const manualBookingSchema = z
  .object({
    startDate: z
      .string()
      .trim()
      .refine(isYmd, "Choose a valid check-in date"),
    endDate: z.string().trim().refine(isYmd, "Choose a valid check-out date"),
    summary: z
      .string()
      .trim()
      .max(200, "Keep the note under 200 characters")
      .optional(),
  })
  .superRefine((value, ctx) => {
    if (!isYmd(value.startDate) || !isYmd(value.endDate)) return;
    const nights = daysBetween(value.startDate, value.endDate);
    if (nights <= 0) {
      ctx.addIssue({
        code: "custom",
        path: ["endDate"],
        message: "Check-out must be after check-in",
      });
    } else if (nights > 730) {
      ctx.addIssue({
        code: "custom",
        path: ["endDate"],
        message: "Keep a single booking under 2 years",
      });
    }
  });

/** Turn a villa name into a URL-safe slug (max 60 chars). */
export function slugifyVillaName(name: string): string {
  const slug = name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/g, "");
  return slug || "villa";
}
