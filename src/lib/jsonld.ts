/**
 * JSON-LD helpers for the /properties module.
 * Kept tiny on purpose — structured data is stringified inline in server
 * components, no runtime client JS involved.
 */

export function buildAgencyJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "RealEstateAgent",
    name: "Watamu Hub",
    description:
      "Boutique coastal agency for villas, beachfront homes and land in Watamu, Kenya.",
    areaServed: "Watamu, Kilifi County, Kenya",
    telephone: "+254745043121",
    address: {
      "@type": "PostalAddress",
      addressLocality: "Watamu",
      addressRegion: "Kilifi County",
      addressCountry: "KE",
    },
  };
}

/** Per-listing RealEstateListing for /properties/[slug] detail pages. */
export function buildListingJsonLd(property: {
  title: string;
  slug: string;
  description: string;
  image: { src: string; alt: string };
  priceKes: number;
  isMonthly: boolean;
  area: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "RealEstateListing",
    name: property.title,
    url: `/properties/${property.slug}`,
    description: property.description,
    image: property.image.src,
    datePosted: "2026-09-01",
    offers: {
      "@type": "Offer",
      price: property.priceKes,
      priceCurrency: "KES",
      ...(property.isMonthly ? { priceSpecification: "per month" } : {}),
    },
    address: {
      "@type": "PostalAddress",
      addressLocality: property.area,
      addressRegion: "Kilifi County",
      addressCountry: "KE",
    },
    breadcrumb: {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: "/" },
        { "@type": "ListItem", position: 2, name: "Properties", item: "/properties" },
        { "@type": "ListItem", position: 3, name: property.title },
      ],
    },
  };
}

export { buildAgencyJsonLd as buildEnquiryJsonLd };

/**
 * LocalBusiness JSON-LD for /fundis/[slug] profiles.
 * Phone is deliberately omitted — the public structured data must not leak
 * numbers beyond the click-to-chat link.
 */
export function buildFundiJsonLd(fundi: {
  name: string;
  slug: string;
  trade: string;
  bio: string;
  areas: string[];
  languages: string[];
  photoUrl?: string | null;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: fundi.name,
    description: fundi.bio,
    url: `/fundis/${fundi.slug}`,
    ...(fundi.photoUrl ? { image: fundi.photoUrl } : {}),
    knowsAbout: fundi.trade,
    knowsLanguage: fundi.languages,
    address: {
      "@type": "PostalAddress",
      addressLocality: "Watamu",
      addressRegion: "Kilifi County",
      addressCountry: "KE",
    },
    areaServed: fundi.areas.map((area) => ({ "@type": "Place", name: area })),
  };
}

/** TouristAttraction JSON-LD for /activities/[slug] detail pages. No price or offers. */
export function buildTouristAttractionJsonLd({
  title,
  description,
  location,
  area,
  image,
}: {
  title: string;
  description: string;
  location: string;
  area: string;
  image: { src: string; alt: string };
}) {
  return {
    "@context": "https://schema.org",
    "@type": "TouristAttraction",
    name: title,
    description,
    location: {
      "@type": "Place",
      name: location,
      address: {
        "@type": "PostalAddress",
        addressLocality: area === "watamu" ? "Watamu" : area === "malindi" ? "Malindi" : "Marafa",
        addressRegion: "Kilifi County",
        addressCountry: "KE",
      },
    },
    image: image.src,
    tourismType: "Cultural site",
  };
}
