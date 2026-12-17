/**
 * Map places — the single source of truth for /map markers, lists and
 * future route destinations.
 *
 * Coordinates are [longitude, latitude] in WGS84, sourced from OpenStreetMap
 * (ODbL, © OpenStreetMap contributors) on 2026-12-17. Where a point could not
 * be confirmed as the exact visitor spot, the entry carries a `// TODO verify`
 * note with the OpenStreetMap object used as the closest confirmed reference.
 *
 * // TODO verify: every `featured: true` entry is an owner-curated
 * "Local favourites" list — there are no visitor statistics, so the UI must
 * label this curation, never "most visited" or "most popular".
 * // TODO verify: `bestTime` notes are general seasonal guidance reused from
 * local knowledge and activities data; confirm with local operators.
 */

export type PlaceCategory =
  | "beach"
  | "reef"
  | "marine-park"
  | "creek"
  | "heritage"
  | "forest"
  | "town"
  | "viewpoint"
  | "activity-hub"
  | "landing-site";

export interface PlacePhoto {
  /** Existing asset in public/images — reuse, do not add duplicates. */
  src: string;
  alt: string;
}

export interface Place {
  slug: string;
  name: string;
  category: PlaceCategory;
  /** [longitude, latitude] — WGS84. */
  coordinates: [number, number];
  blurb: string;
  /** General advice only; never a promise about conditions or opening hours. */
  bestTime: string;
  /** Owner-curated "Local favourites" flag — not visitor data. */
  featured: boolean;
  /** Optional link to an entry in src/lib/activities.ts. */
  activitySlug?: string;
  photo: PlacePhoto;
}

export const places: Place[] = [
  {
    slug: "watamu-beach",
    name: "Watamu Beach",
    category: "beach",
    // OSM: way/612977851 centroid (mapped natural=beach along Watamu Beach).
    coordinates: [40.016491, -3.357934],
    blurb:
      "Long pale-sand beach fronting the village, with beach bars, boat launches and an easy walk south toward Garoda.",
    bestTime:
      "Late afternoon into sunset, when the beach cools and dhows head out.",
    featured: true, // TODO verify — curated "Local favourites" selection.
    activitySlug: "dhow-sunset-cruise",
    photo: {
      src: "/images/properties/watamu-beach.jpg",
      alt: "Dhow boat on the clear water off Watamu Beach",
    },
  },
  {
    slug: "turtle-bay",
    name: "Turtle Bay",
    category: "beach",
    // OSM: node/780985640 "Turtle Bay" (tourism=hotel) on Turtle Bay Road.
    // TODO verify: OSM maps the Turtle Bay hotel, not a separate bay/beach
    // point; confirm the public beach access marker on the ground.
    coordinates: [40.003841, -3.36283],
    blurb:
      "Quiet bay just south of the main beach strip, known as a turtle nesting beach and home to the turtle rescue centre.",
    bestTime: "Early morning, when the water is usually calmest.",
    featured: false,
    activitySlug: "turtle-rescue-centre",
    photo: {
      src: "/images/activities/turtle-rescue-centre/4.jpg",
      alt: "Beach where turtles come ashore to nest",
    },
  },
  {
    slug: "watamu-marine-national-park",
    name: "Watamu Marine National Park",
    category: "marine-park",
    // OSM: relation/16113938 centroid (protected area). OpenStreetMap centroid
    // of the marine polygon — not a specific boat entrance.
    coordinates: [39.9663294, -3.3609935],
    blurb:
      "Coral gardens and reef fish protected along this stretch of coast; most snorkelling and glass-bottom boat trips leave from Watamu Beach or Turtle Bay.",
    bestTime: "Morning, when the sea is usually calmest.",
    featured: true, // TODO verify — curated "Local favourites" selection.
    activitySlug: "marine-park-snorkelling",
    photo: {
      src: "/images/properties/reef-aerial.jpg",
      alt: "Aerial view of the reef and turquoise water off Watamu",
    },
  },
  {
    slug: "mida-creek",
    name: "Mida Creek",
    category: "creek",
    // OSM: node/5064540021 "Mida Creek Boardwalk" (visitor access point).
    coordinates: [39.9653622, -3.325731],
    blurb:
      "Sheltered tidal creek fringed with mangroves, with a boardwalk and boat channels for birdwatching and quiet sunsets.",
    bestTime:
      "Early morning; migratory birds are most likely November to April.",
    featured: true, // TODO verify — curated "Local favourites" selection.
    activitySlug: "mida-creek-bird-walk",
    photo: {
      src: "/images/activities/mida-creek-bird-walk/1.jpg",
      alt: "Boardwalk through mangrove forest at Mida Creek",
    },
  },
  {
    slug: "kite-point",
    name: "Kite Point",
    category: "beach",
    // OSM: way/612977843 centroid (northern mapped natural=beach).
    // TODO verify: "Kite Point" is not named in OpenStreetMap; this is the
    // northern beach stretch used by kite schools — confirm the exact spot
    // with a local school before routing.
    coordinates: [40.033938, -3.346606],
    blurb:
      "The northern flat-water stretch of Watamu Beach, used by kitesurfing schools when the kaskazi wind blows.",
    bestTime: "Around August to October, during the kaskazi winds.",
    featured: false,
    activitySlug: "kitesurfing-lessons",
    photo: {
      src: "/images/activities/kitesurfing-lessons/1.jpg",
      alt: "Kitesurfer over flat turquoise water near Watamu",
    },
  },
  {
    slug: "gedi-ruins",
    name: "Gedi Ruins",
    category: "heritage",
    // OSM: way/1567118250 "Magofu wa mji wa kale wa Gedi" centroid.
    coordinates: [40.0171081, -3.3096157],
    blurb:
      "Ruins of a medieval Swahili town hidden in coastal forest, with coral-stone mosques, houses and a palace.",
    bestTime: "Morning, before the heat builds.",
    featured: true, // TODO verify — curated "Local favourites" selection.
    activitySlug: "gedi-ruins-tour",
    photo: {
      src: "/images/activities/gedi-ruins-tour/1.jpg",
      alt: "Coral-stone walls of the Gedi Ruins",
    },
  },
  {
    slug: "arabuko-sokoke-forest",
    name: "Arabuko-Sokoke Forest",
    category: "forest",
    // OSM: way/169268896 "Arabuko-Sokoke Forest Reserve" centre.
    // TODO verify: centre of the mapped reserve; confirm the public entry gate
    // used by guides before adding driving routes.
    coordinates: [39.855476, -3.349628],
    blurb:
      "One of East Africa's largest remaining coastal forests, with rare birds and mammals and guided forest trails.",
    bestTime: "Year-round; birding is often best November to April.",
    featured: true, // TODO verify — curated "Local favourites" selection.
    activitySlug: "arabuko-sokoke-forest-trip",
    photo: {
      src: "/images/activities/arabuko-sokoke-forest-trip/1.jpg",
      alt: "Forest path under tall canopy trees in Arabuko-Sokoke",
    },
  },
  {
    slug: "malindi-old-town",
    name: "Malindi Old Town",
    category: "heritage",
    // OSM: way/453136121 "Malindi Museum" centroid (old-town anchor).
    // TODO verify: anchor point is the museum; confirm the preferred
    // old-town walking meeting point with local guides.
    coordinates: [40.1215876, -3.2159899],
    blurb:
      "Historic quarter around Malindi Museum and the Portuguese Chapel, with Swahili and colonial-era stories in a compact walk.",
    bestTime: "Morning or late afternoon, away from the heat.",
    featured: true, // TODO verify — curated "Local favourites" selection.
    activitySlug: "malindi-museum-heritage",
    photo: {
      src: "/images/activities/malindi-museum-heritage/1.jpg",
      alt: "Old building in Malindi's historic area",
    },
  },
  {
    slug: "malindi-night-market",
    name: "Malindi Night Market",
    category: "town",
    // OSM: way/279428136 "Malindi Curio Market" centroid.
    // TODO verify: OSM has no feature named "night market"; confirm the exact
    // evening market location with Malindi traders before launch.
    coordinates: [40.1231631, -3.2163495],
    blurb:
      "Evening stalls in Malindi town for grilled food, fruit, fabrics and everyday finds once the day's heat breaks.",
    bestTime: "Evening, after dusk.",
    featured: false,
    activitySlug: "malindi-night-market",
    photo: {
      src: "/images/activities/malindi-night-market/1.jpg",
      alt: "Night market stalls lit at dusk in Malindi",
    },
  },
  {
    slug: "marafa-stone-forest",
    name: "Marafa Stone Forest",
    category: "viewpoint",
    // OSM: node/44929645 "Marafa" place=village.
    // TODO verify: the Stone Forest / Hell's Kitchen formation is not mapped
    // in OpenStreetMap; this is the Marafa village reference point — replace
    // with the confirmed visitor entrance before routing.
    coordinates: [39.95, -3.0333],
    blurb:
      "Weathered sandstone ridges and gullies known as Hell's Kitchen, best visited in the cooler morning or late-afternoon light.",
    bestTime: "Morning or late afternoon, cooler and better light.",
    featured: true, // TODO verify — curated "Local favourites" selection.
    activitySlug: "marafa-stone-forest",
    photo: {
      src: "/images/activities/marafa-stone-forest/1.jpg",
      alt: "Stone pinnacles in the Marafa Hills",
    },
  },
  {
    slug: "watamu-town-centre",
    name: "Watamu Town Centre",
    category: "town",
    // OSM: node/44910418 "Watamu" place=town.
    coordinates: [40.0166, -3.35],
    blurb:
      "The everyday heart of Watamu: boda and matatu stages, shops, banks, market stalls and the road down to the beach.",
    bestTime: "Early morning or late afternoon, before the midday heat.",
    featured: false,
    photo: {
      src: "/images/properties/aerial-houses.jpg",
      alt: "Aerial view of houses nestled among palms near Watamu",
    },
  },
];

export function getPlaceBySlug(slug: string): Place | undefined {
  return places.find((place) => place.slug === slug);
}

export function getFeaturedPlaces(): Place[] {
  return places.filter((place) => place.featured);
}

export function getPlaceByActivitySlug(activitySlug: string): Place | undefined {
  return places.find((place) => place.activitySlug === activitySlug);
}
