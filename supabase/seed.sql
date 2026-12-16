-- supabase/seed.sql
--
-- Sample data for the Watamu Hub /properties module.
-- Run after the migrations (0001, 0002, 0003, 0004) in order.
--
// TODO verify: prices, agent contact numbers and property details with the
// listing agent before going live. All property content below is illustrative
// demo data.

insert into public.agents (id, name, initials, role, languages, areas, blurb, whatsapp_number, is_active)
values
  ('11111111-1111-1111-1111-111111111101', 'Asha M.', 'AM', 'Beachfront specialist',
   ARRAY['English', 'Kiswahili', 'German'], ARRAY['Watamu Beach', 'Turtle Bay'],
   'Sells the sand-line villas — knows every tide table and title deed on the beach strip.',
   '254745043121', true),
  ('11111111-1111-1111-1111-111111111102', 'Juma K.', 'JK', 'Land & plots advisor',
   ARRAY['English', 'Kiswahili'], ARRAY['Mida Creek', 'Local Ocean'],
   'Guides buyers through title searches, surveyors and county approvals without the runaround.',
   '254745043121', true),
  ('11111111-1111-1111-1111-111111111103', 'Neema T.', 'NT', 'Rentals & holiday homes',
   ARRAY['English', 'Kiswahili', 'Italian'], ARRAY['Blue Lagoon', 'Watamu Beach'],
   'Matches seasonal renters with furnished homes and handles viewings end to end.',
   '254745043121', true)
on conflict (id) do nothing;

insert into public.properties (id, slug, title, area, type, status, price_kes, is_monthly, beds, baths, size_sqm, features, description, has_virtual_tour, agent_id, image_src, image_alt, image_width, image_height, approved, source)
values
  ('22222222-2222-2222-2222-222222222201', 'kaskazi-beach-villa', 'Kaskazi beachfront villa', 'Watamu Beach', 'villa', 'for-sale', 42000000, false, 4, 4, 320,
   ARRAY['Oceanfront', 'Pool', 'Staff quarter', 'Solar backup'],
   'A four-bedroom villa sitting directly on the Watamu Beach sand line, with an infinity pool facing the Indian Ocean, mature coconut gardens, and staff accommodation. Ten minutes by dhow from the Marine Park channels.',
   true, '11111111-1111-1111-1111-111111111101',
   '/images/properties/villa-pool.jpg', 'White-walled beachfront villa with a pool framed by palms at dusk', 1400, 934, true, 'seed'),
  ('22222222-2222-2222-2222-222222222202', 'mida-creek-view-plot', 'Mida Creek view plot', 'Mida Creek', 'land', 'for-sale', 3900000, false, null, null, 4000,
   ARRAY['0.5 acre', 'Creek view', 'Title deed ready', 'Water on plot'],
   'A half-acre titled plot on the Mida Creek side of Watamu, gently elevated with sunset views over the mangroves. Power and water connections at the boundary; building plans available on request.',
   false, '11111111-1111-1111-1111-111111111102',
   '/images/properties/coastal-ground.jpg', 'Sandy coastal plot with palms and low greenery under a bright sky', 1400, 934, true, 'seed'),
  ('22222222-2222-2222-2222-222222222203', 'turtle-bay-garden-villa', 'Turtle Bay garden villa', 'Turtle Bay', 'villa', 'just-listed', 24500000, false, 3, 3, 240,
   ARRAY['200m to beach', 'Tropical garden', 'Generator', 'Fenced'],
   'A calm three-bedroom villa set back 200 metres from Turtle Bay behind a mature tropical garden. Open-plan living opens onto a covered terrace; borehole water, standby generator and a fully fenced compound.',
   true, '11111111-1111-1111-1111-111111111101',
   '/images/properties/thatch-cottage.jpg', 'Thatched-roof villa behind palm trees on a sandy lane', 1400, 880, true, 'seed'),
  ('22222222-2222-2222-2222-222222222204', 'blue-lagoon-sea-view-apartment', 'Blue Lagoon sea-view apartment', 'Blue Lagoon', 'apartment', 'for-rent', 145000, true, 2, 2, 130,
   ARRAY['Sea view', 'Fully furnished', 'WiFi ready', 'Shared pool'],
   'A furnished two-bedroom apartment above the Blue Lagoon channel with wide sea views from the balcony. Ideal for a season-by-the-ocean workation: fibre WiFi at the door, shared pool, housekeeping optional.',
   false, '11111111-1111-1111-1111-111111111103',
   '/images/properties/living-pool.jpg', 'Bright living room looking out to a pool and tropical greenery', 1400, 934, true, 'seed'),
  ('22222222-2222-2222-2222-222222222205', 'local-ocean-surf-house', 'Local Ocean surf house', 'Local Ocean', 'house', 'for-sale', 18750000, false, 3, 2, 195,
   ARRAY['Walk to surf', 'Roof terrace', 'Borehole', 'Cozy garden'],
   'A characterful three-bedroom surf house two minutes walk from the Local Ocean break. Rooftop terrace for sundowners, outdoor shower, borehole water and a cosy bougainvillea garden.',
   false, '11111111-1111-1111-1111-111111111102',
   '/images/properties/palm-dunes.jpg', 'Palm tree leaning over pale sand dunes near the shore', 1400, 1854, true, 'seed'),
  ('22222222-2222-2222-2222-222222222206', 'jacana-bay-beach-house', 'Jacana bay beach house', 'Watamu Beach', 'house', 'for-sale', 31200000, false, 5, 4, 410,
   ARRAY['Beach access', 'Two floors', 'Cottage', 'Mature trees'],
   'A generous five-bedroom family beach house a short barefoot walk from the sand at Jacana Bay, with a separate one-bedroom cottage, mature shade trees and a wide veranda built for long lunches.',
   true, '11111111-1111-1111-1111-111111111103',
   '/images/properties/aerial-houses.jpg', 'Aerial view of beach houses nestled among palms near the shore', 1400, 1246, true, 'seed')
on conflict (slug) do nothing;

insert into public.transport_fares (id, route_id, from_place, to_place, time, tuk_tuk, boda, taxi, note, active)
values
  ('33333333-3333-3333-3333-333333333301', 'town-turtle-bay', 'Watamu town', 'Turtle Bay / Marine Park gate', '10 min', '200–300', '150–200', '500', null, true),
  ('33333333-3333-3333-3333-333333333302', 'town-jacaranda', 'Watamu town', 'Jacaranda & Mida lane', '10–15 min', '250–350', '150–250', '600', null, true),
  ('33333333-3333-3333-3333-333333333303', 'town-araha', 'Watamu town', 'Araha Bay', '15 min', '300–400', '250', '700', null, true),
  ('33333333-3333-3333-3333-333333333304', 'town-mida', 'Watamu town', 'Mida Creek bridge', '20 min', '400–500', '300', '800', 'Add a little after dark — the last stretch has no lighting.', true),
  ('33333333-3333-3333-3333-333333333305', 'watamu-malindi', 'Watamu', 'Malindi town', '40–50 min', '1,000–1,300', '700–900', '2,000–2,500', 'Agree the full price before you set off; tolls included.', true),
  ('33333333-3333-3333-3333-333333333306', 'watamu-kilifi', 'Watamu', 'Kilifi town', '45 min', '1,200', '900', '2,500', 'Long tuk-tuk runs — bring water and agree a stop if you need one.', true)
on conflict (route_id) do nothing;

insert into public.transport_drivers (id, name, vehicle, base, languages, note, active)
values
  ('44444444-4444-4444-4444-444444444401', 'Bwana Tuk Tuk (Ali)', 'Tuk-tuk · town & Malindi runs', 'Watamu town rank, next to the market', 'English · Kiswahili', "Villagers' regular for airport runs — patient with luggage.", true),
  ('44444444-4444-4444-4444-444444444402', 'Mwanaisha Boda', 'Boda boda · Watamu, Mida & Araha', 'Watamu town stage', 'Kiswahili · basic English', 'Knows every shortcut to Mida Creek; helmet always on.', true),
  ('44444444-4444-4444-4444-444444444403', 'Coast Driver (Juma)', 'Private car · villas, airport, day trips', 'Mobile — books through the hub', 'English · Kiswahili · German (basic)', 'The name villas mention for 4am airport transfers.', true)
on conflict (id) do nothing;
