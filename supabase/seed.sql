-- supabase/seed.sql
--
-- Sample data for the Watamu Hub modules (properties, transport, fundis, catch).
-- Run after the migrations (0001–0007) in order.
--
-- TODO verify: prices, agent contact numbers and property details with the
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

-- Fundi Finder — illustrative demo profiles. TODO verify: names, trades,
-- areas, bios and phone numbers are placeholder content; confirm with each
-- fundi before going live. Phones are normalised to +254 and are never
-- exposed through the public `fundis_public` view.
insert into public.fundis (id, slug, name, trade, areas, languages, bio, phone, photo_path, status, score)
values
  ('55555555-5555-5555-5555-555555555501', 'juma-kaingu-plumber', 'Juma Kaingu', 'Plumber',
   ARRAY['Watamu town', 'Turtle Bay', 'Jacaranda'], ARRAY['English', 'Kiswahili'],
   'Fixes burst pipes, blocked drains, pumps and tank fittings across Watamu. Brings his own tools and walks you through what went wrong before he leaves.',
   '+254745043121', null, 'approved', 0),
  ('55555555-5555-5555-5555-555555555502', 'grace-wanjiru-electrician', 'Grace Wanjiru', 'Electrician',
   ARRAY['Watamu Beach', 'Blue Lagoon', 'Watamu town'], ARRAY['English', 'Kiswahili'],
   'Certified electrician for villa rewiring, sockets, lighting, solar inverters and generator changeovers. Clean, tidy work and clear quotes before starting.',
   '+254745043121', null, 'approved', 0),
  ('55555555-5555-5555-5555-555555555503', 'mary-muthoni-cleaner', 'Mary Muthoni', 'Cleaner',
   ARRAY['Watamu Beach', 'Turtle Bay', 'Blue Lagoon', 'Local Ocean'], ARRAY['Kiswahili', 'English'],
   'Reliable villa and holiday-home cleaning — deep cleans between guests, linen changes, poolside tidying and regular weekly upkeep. Brings a small team for big houses.',
   '+254745043121', null, 'approved', 0),
  ('55555555-5555-5555-5555-555555555504', 'said-omar-mason', 'Said Omar', 'Mason',
   ARRAY['Mida Creek', 'Araha', 'Watamu town'], ARRAY['Kiswahili', 'English'],
   'Builds boundary walls, repairs plaster, lays paving and handles small concrete jobs. Used to working on sandy coastal plots and matching coral-stone finishes.',
   '+254745043121', null, 'approved', 0),
  ('55555555-5555-5555-5555-555555555505', 'peter-mwangi-carpenter', 'Peter Mwangi', 'Carpenter',
   ARRAY['Watamu town', 'Jacaranda', 'Turtle Bay'], ARRAY['English', 'Kiswahili'],
   'Repairs doors, windows, roofs and built-in furniture, and makes custom beds and shelving in hardwood or mahogany. Small repairs or full fits-outs welcome.',
   '+254745043121', null, 'approved', 0),
  ('55555555-5555-5555-5555-555555555506', 'amina-hassan-painter', 'Amina Hassan', 'Painter',
   ARRAY['Turtle Bay', 'Watamu Beach', 'Blue Lagoon'], ARRAY['Kiswahili', 'English'],
   'Interior and exterior painting for villas and apartments — prep, filling and two coats done properly. Advises on colours that hold up in coastal salt air.',
   '+254745043121', null, 'approved', 0),
  ('55555555-5555-5555-5555-555555555507', 'daniel-kiprop-gardener', 'Daniel Kiprop', 'Gardener',
   ARRAY['Mida Creek', 'Local Ocean', 'Watamu Beach'], ARRAY['Kiswahili', 'English'],
   'Keeps gardens looking sharp: mowing, palm trimming, hedging, irrigation checks and seasonal planting. Knows which plants thrive on the sandy Watamu soil.',
   '+254745043121', null, 'approved', 0)
on conflict (id) do nothing;

-- Demo votes so the cached score equals the vote tally. The voter hashes are
-- synthetic MD5 pairs (64 hex chars) — never real identifiers.
insert into public.fundi_votes (fundi_id, voter_hash, value)
select
  f.id,
  md5(f.id::text || g::text) || md5(g::text || f.id::text),
  1
from (values
  ('55555555-5555-5555-5555-555555555501'::uuid, 8),
  ('55555555-5555-5555-5555-555555555502'::uuid, 6),
  ('55555555-5555-5555-5555-555555555503'::uuid, 7),
  ('55555555-5555-5555-5555-555555555504'::uuid, 4),
  ('55555555-5555-5555-5555-555555555505'::uuid, 3),
  ('55555555-5555-5555-5555-555555555506'::uuid, 2),
  ('55555555-5555-5555-5555-555555555507'::uuid, 5)
) as f(id, votes)
cross join generate_series(1, f.votes) as g
on conflict (fundi_id, voter_hash) do nothing;

update public.fundis f
set score = coalesce(
  (select sum(v.value)::integer from public.fundi_votes v where v.fundi_id = f.id),
  0
)
where f.id in (
  '55555555-5555-5555-5555-555555555501',
  '55555555-5555-5555-5555-555555555502',
  '55555555-5555-5555-5555-555555555503',
  '55555555-5555-5555-5555-555555555504',
  '55555555-5555-5555-5555-555555555505',
  '55555555-5555-5555-5555-555555555506',
  '55555555-5555-5555-5555-555555555507'
);

-- Catch Board — illustrative demo listings (approved, live for 24 hours from
-- when the seed runs). TODO verify: seller names, species, prices, quantities
-- and landing sites are placeholder content; confirm real market prices with
-- Watamu fishermen / traders before going live. Phones are stored in +254
-- format and are never exposed through the public `catch_listings_public` view.
insert into public.catch_listings (id, seller_name, phone, species, price_per_kg, quantity_kg, landing_site, photo_path, status, created_at, expires_at)
values
  ('66666666-6666-6666-6666-666666666601', 'Ali Bakari', '+254745043121', 'Red snapper', 900, 12.00, 'Watamu Fish Market', null, 'approved', now() - interval '45 minutes', now() + interval '24 hours'),
  ('66666666-6666-6666-6666-666666666602', 'Fatuma Juma', '+254745043121', 'Kingfish', 700, 8.50, 'Watamu Fish Market', null, 'approved', now() - interval '1 hour 25 minutes', now() + interval '24 hours'),
  ('66666666-6666-6666-6666-666666666603', 'Hassan Mwinyi', '+254745043121', 'Octopus', 650, 5.00, 'Mida Creek', null, 'approved', now() - interval '2 hours 10 minutes', now() + interval '24 hours'),
  ('66666666-6666-6666-6666-666666666604', 'Zainab Ali', '+254745043121', 'Prawns', 1200, 3.50, 'Mida Creek', null, 'approved', now() - interval '3 hours 30 minutes', now() + interval '24 hours'),
  ('66666666-6666-6666-6666-666666666605', 'Salim Said', '+254745043121', 'Rabbitfish', 500, 15.00, 'Uyombo', null, 'approved', now() - interval '5 hours', now() + interval '24 hours'),
  ('66666666-6666-6666-6666-666666666606', 'Mariam Omar', '+254745043121', 'Crab', 550, 6.00, 'Watamu Fish Market', null, 'approved', now() - interval '6 hours 30 minutes', now() + interval '24 hours')
on conflict (id) do nothing;
