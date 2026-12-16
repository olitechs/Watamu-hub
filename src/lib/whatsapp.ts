/**
 * WhatsApp click-to-chat helpers.
 *
 * Watamu Hub never pays for WhatsApp — every "chat" action is a plain
 * https://wa.me/<number>?text=<prefilled> link that opens the app.
 *
 * Replace WHATSAPP_NUMBER with the agency's real number when going live
 * (digits only, country code, no `+`).
 */

export const WHATSAPP_NUMBER = "254745043121";

/**
 * Build a wa.me deep link with a prefilled message.
 * @param message plain-text message, URL-encoded automatically
 * @param number digits-only number with country code (default: agency line)
 */
export function whatsappLink(message: string, number: string = WHATSAPP_NUMBER): string {
  const text = encodeURIComponent(message);
  return `https://wa.me/${number}?text=${text}`;
}

/** Generic "I found you on Watamu Hub" opener for a property. */
export function propertyWhatsappMessage(title: string, area: string): string {
  return `Hello Watamu Hub 👋 I'm interested in "${title}" in ${area}. Is it still available? I found it on your properties page.`;
}

/** Prefilled Status Board report (outage / back-on) for the WhatsApp fallback. */
export function statusWhatsappMessage(details: {
  utility: "water" | "power" | "gas";
  kind: "outage" | "back";
  area: string;
  note?: string;
  phone?: string;
}): string {
  const label = details.utility === "gas" ? "gas (LPG)" : details.utility;
  const headline =
    details.kind === "back"
      ? `Hello Watamu Hub 👋 Heads up: ${label} is back on in ${details.area}.`
      : `Hello Watamu Hub 👋 Heads up: ${label} is OUT in ${details.area}.`;
  const lines = [headline];
  if (details.note) lines.push("", details.note);
  if (details.phone) lines.push("", `My number: ${details.phone}`);
  return lines.join("\n");
}

/** Prefilled "I found you on Fundi Finder" chat for a fundi profile. */
export function fundiWhatsappMessage(fundi: {
  name: string;
  trade: string;
  areas: string[];
}): string {
  const area = fundi.areas[0] ?? "Watamu";
  return `Hello ${fundi.name} 👋 I found your profile on Watamu Hub Fundi Finder. I'm looking for a ${fundi.trade.toLowerCase()} in ${area}. Are you available?`;
}

/** Prefilled Fundi Finder application used by the join-form WhatsApp fallback. */
export function fundiJoinWhatsappMessage(details: {
  name: string;
  trade: string;
  areas: string;
  languages?: string;
  bio: string;
  phone: string;
}): string {
  const lines = [
    "Hello Watamu Hub 👋 I'd like to join Fundi Finder.",
    "",
    `Name: ${details.name}`,
    `Trade: ${details.trade}`,
    `Phone: ${details.phone}`,
    `Areas: ${details.areas}`,
  ];
  if (details.languages) lines.push(`Languages: ${details.languages}`);
  if (details.bio) lines.push("", details.bio);
  return lines.join("\n");
}

/** Prefilled "is this still available?" chat for a Catch Board listing. */
export function catchWhatsappMessage(listing: {
  sellerName: string;
  species: string;
  pricePerKg: number;
  quantityKg: number;
  landingSite: string;
}): string {
  const quantity = Number.isInteger(listing.quantityKg)
    ? listing.quantityKg
    : listing.quantityKg.toFixed(1).replace(/\.0$/, "");
  return `Hello ${listing.sellerName} 👋 I saw your ${listing.species} listing on Watamu Hub Catch Board — ${quantity} kg at KES ${Math.round(listing.pricePerKg)}/kg from ${listing.landingSite}. Is it still available?`;
}

/** Prefilled Catch Board post used by the form's WhatsApp fallback. */
export function catchPostWhatsappMessage(details: {
  sellerName: string;
  phone: string;
  species: string;
  pricePerKg: string;
  quantityKg: string;
  landingSite: string;
}): string {
  return [
    "Hello Watamu Hub 👋 I'd like to post today's catch.",
    "",
    `Name: ${details.sellerName}`,
    `Phone: ${details.phone}`,
    `Species: ${details.species}`,
    `Price: KES ${details.pricePerKg} per kg`,
    `Quantity: ${details.quantityKg} kg`,
    `Landing site: ${details.landingSite}`,
  ].join("\n");
}

/** Prefilled enquiry summary used by the "Continue on WhatsApp" fallback. */
export function enquiryWhatsappMessage(details: {
  name: string;
  phone: string;
  email?: string;
  property?: string;
  message?: string;
}): string {
  const lines = [
    "Hello Watamu Hub 👋 I'd like to enquire about a property.",
    "",
    `Name: ${details.name}`,
    `Phone: ${details.phone}`,
  ];
  if (details.email) lines.push(`Email: ${details.email}`);
  if (details.property) lines.push(`Interested in: ${details.property}`);
  if (details.message) lines.push("", `"${details.message}"`);
  return lines.join("\n");
}
