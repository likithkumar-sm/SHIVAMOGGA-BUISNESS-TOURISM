import { count, eq } from 'drizzle-orm';
import { db } from './index.ts';
import {
  businesses,
  categories,
  destinations,
  reviews,
  services,
  users,
} from './schema.ts';

let seedPromise: Promise<void> | null = null;

export async function ensureSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = runSeed().catch((err) => {
      seedPromise = null;
      console.error('Database seed failed:', err);
      throw err;
    });
  }
  return seedPromise;
}

async function runSeed(): Promise<void> {
  const existingDest = await db.select({ total: count() }).from(destinations);
  if (Number(existingDest[0]?.total ?? 0) > 0) {
    return;
  }

  // Ensure a sample system demo owner & initial admin record exist cleanly
  const sampleOwnerRows = await db
    .insert(users)
    .values({
      uid: 'sample-local-partner',
      email: 'sample.partner@exploreshivamogga.demo',
      name: 'Malnad Community Collective (Sample)',
      role: 'business_owner',
      preferredLanguage: 'en',
      phone: '+91 90000 00100',
    })
    .onConflictDoUpdate({
      target: users.uid,
      set: { name: 'Malnad Community Collective (Sample)' },
    })
    .returning();
  const sampleOwnerId = sampleOwnerRows[0].id;

  const sampleReviewerRows = await db
    .insert(users)
    .values({
      uid: 'sample-traveler-demo',
      email: 'sample.traveler@exploreshivamogga.demo',
      name: 'Sample Visitor Profile',
      role: 'tourist',
      preferredLanguage: 'en',
    })
    .onConflictDoUpdate({
      target: users.uid,
      set: { name: 'Sample Visitor Profile' },
    })
    .returning();
  const sampleReviewerId = sampleReviewerRows[0].id;

  // 1. Seed 6 Categories
  const categoryData = [
    {
      slug: 'homestays-lodges',
      nameEn: 'Homestays & Lodges',
      nameKn: 'ಹೋಂಸ್ಟೇ ಮತ್ತು ವಸತಿ ಗೃಹಗಳು',
      descriptionEn: 'Family-run estate cottages, forest retreats, and eco-lodges across Malnad.',
      descriptionKn: 'ಮಲೆನಾಡಿನ ಕುಟುಂಬ ನಿರ್ವಹಣೆಯ ಕಾಫಿ ತೋಟದ ಹೋಂಸ್ಟೇಗಳು ಮತ್ತು ಪರಿಸರ ಸ್ನೇಹಿ ವಸತಿ.',
      iconKey: 'Home',
    },
    {
      slug: 'restaurants-food',
      nameEn: 'Local Restaurants & Food Stalls',
      nameKn: 'ಸ್ಥಳೀಯ ಹೋಟೆಲ್ ಮತ್ತು ಆಹಾರ ಮಳಿಗೆಗಳು',
      descriptionEn: 'Authentic Malnad home kitchens serving Akki Rotti, Neer Dosa, and Kadubu.',
      descriptionKn: 'ಅಕ್ಕಿ ರೊಟ್ಟಿ, ನೀರ್ ದೋಸೆ ಮತ್ತು ಕಡುಬು ನೀಡುವ ಅಪ್ಪಟ ಮಲೆನಾಡು ಭೋಜನಾಲಯಗಳು.',
      iconKey: 'UtensilsCrossed',
    },
    {
      slug: 'tour-guides',
      nameEn: 'Tour Guides',
      nameKn: 'ಪ್ರವಾಸಿ ಮಾರ್ಗದರ್ಶಕರು',
      descriptionEn: 'Local heritage storytellers, wildlife naturalists, and Western Ghats trail experts.',
      descriptionKn: 'ಸ್ಥಳೀಯ ಇತಿಹಾಸ ತಜ್ಞರು, ವನ್ಯಜೀವಿ ಮಾರ್ಗದರ್ಶಕರು ಮತ್ತು ಚಾರಣ ತಜ್ಞರು.',
      iconKey: 'Compass',
    },
    {
      slug: 'taxi-transport',
      nameEn: 'Taxi & Transport Services',
      nameKn: 'ಟ್ಯಾಕ್ಸಿ ಮತ್ತು ಸಾರಿಗೆ ಸೇವೆಗಳು',
      descriptionEn: 'Local cab drivers, 4x4 hill jeeps for Kodachadri, and station pickups.',
      descriptionKn: 'ಕೊಡಚಾದ್ರಿ ಜೀಪ್ ಸಫಾರಿ, ಸ್ಥಳೀಯ ಟ್ಯಾಕ್ಸಿ ಮತ್ತು ನಿಲ್ದಾಣ ಪಿಕಪ್ ಸೇವೆಗಳು.',
      iconKey: 'Car',
    },
    {
      slug: 'handicrafts-souvenirs',
      nameEn: 'Handicrafts & Souvenir Shops',
      nameKn: 'ಕರಕುಶಲ ಮತ್ತು ಸ್ಮರಣಿಕೆ ಮಳಿಗೆಗಳು',
      descriptionEn: 'Sagar sandalwood carvings, Hase Chittara folk art, bamboo crafts, and spices.',
      descriptionKn: 'ಸಾಗರದ ಶ್ರೀಗಂಧದ ಕೆತ್ತನೆ, ಹಸೆ ಚಿತ್ತಾರ ಕಲೆ, ಬಿದಿರಿನ ವಸ್ತುಗಳು ಮತ್ತು ಮಸಾಲೆಗಳು.',
      iconKey: 'ShoppingBag',
    },
    {
      slug: 'trekking-adventure',
      nameEn: 'Trekking & Adventure Activities',
      nameKn: 'ಚಾರಣ ಮತ್ತು ಸಾಹಸ ಚಟುವಟಿಕೆಗಳು',
      descriptionEn: 'Guided mountain treks, coracle rides, birding walks, and river kayaking.',
      descriptionKn: 'ಬೆಟ್ಟದ ಚಾರಣ, ತೆಪ್ಪ ಸವಾರಿ, ಪಕ್ಷಿ ವೀಕ್ಷಣೆ ಮತ್ತು ನದಿ ಸಾಹಸ ಚಟುವಟಿಕೆಗಳು.',
      iconKey: 'Mountain',
    },
  ];

  const insertedCategories = await db
    .insert(categories)
    .values(categoryData)
    .onConflictDoNothing()
    .returning();

  const allCategories =
    insertedCategories.length > 0 ? insertedCategories : await db.select().from(categories);
  const catBySlug: Record<string, number> = {};
  for (const c of allCategories) {
    catBySlug[c.slug] = c.id;
  }

  // 2. Seed all 10 Shivamogga Destinations
  const destinationData = [
    {
      slug: 'jog-falls',
      nameEn: 'Jog Falls',
      nameKn: 'ಜೋಗ ಜಲಪಾತ',
      region: 'Sagara Taluk',
      taglineEn: 'India’s second-highest plunge waterfall roaring down the Sharavathi gorge.',
      taglineKn: 'ಶರಾವತಿ ಕಣಿವೆಯಲ್ಲಿ ಧುಮ್ಮಿಕ್ಕುವ ಭಾರತದ ಅತಿ ಎತ್ತರದ ಜಲಪಾತಗಳಲ್ಲಿ ಒಂದು.',
      descriptionEn:
        'Formed by the Sharavathi River dropping 253 metres in four distinct cascades — Raja, Rani, Roarer, and Rocket — Jog Falls is the crown jewel of Shivamogga. Mist-wrapped cliffs, viewing decks, and stone steps to the base offer unforgettable views during monsoon and post-monsoon months.',
      descriptionKn:
        'ಶರಾವತಿ ನದಿಯಿಂದ 253 ಮೀಟರ್ ಎತ್ತರದಿಂದ ರಾಜ, ರಾಣಿ, ರೋರರ್ ಮತ್ತು ರಾಕೆಟ್ ಎಂಬ ನಾಲ್ಕು ಧಾರೆಗಳಾಗಿ ಧುಮ್ಮಿಕ್ಕುವ ಜೋಗ ಜಲಪಾತವು ಶಿವಮೊಗ್ಗದ ಹೆಮ್ಮೆಯಾಗಿದೆ.',
      highlightsEn: JSON.stringify([
        'Four iconic cascades: Raja, Rani, Roarer & Rocket',
        'Sharavathi Valley viewpoint & base trek steps',
        'Proximity to Linganamakki Dam & Sagara craft town',
      ]),
      highlightsKn: JSON.stringify([
        'ರಾಜ, ರಾಣಿ, ರೋರರ್ ಮತ್ತು ರಾಕೆಟ್ ನಾಲ್ಕು ಪ್ರಮುಖ ಧಾರೆಗಳು',
        'ಶರಾವತಿ ಕಣಿವೆ ವೀಕ್ಷಣಾ ಗೋಪುರ ಮತ್ತು ಕೆಳಭಾಗದ ಮೆಟ್ಟಿಲುಗಳು',
        'ಲಿಂಗನಮಕ್ಕಿ ಅಣೆಕಟ್ಟು ಮತ್ತು ಸಾಗರದ ಕರಕುಶಲ ಕೇಂದ್ರಕ್ಕೆ ಸಮೀಪ',
      ]),
      bestTimeEn: 'July to December (peak monsoon flow Jul–Sep; clear mist views Oct–Dec)',
      bestTimeKn: 'ಜುಲೈ ನಿಂದ ಡಿಸೆಂಬರ್ (ಮಳೆಗಾಲದಲ್ಲಿ ಭೋರ್ಗರೆತ, ಅಕ್ಟೋಬರ್–ಡಿಸೆಂಬರ್ ಶುಭ್ರ ದೃಶ್ಯ)',
      lat: 14.2292,
      lng: 74.8124,
      imageUrl: '/src/assets/images/hero_jog_falls_1796286839665.jpg',
      artworkTheme: 'waterfall',
      featured: true,
    },
    {
      slug: 'agumbe',
      nameEn: 'Agumbe',
      nameKn: 'ಆಗುಂಬೆ',
      region: 'Thirthahalli Taluk',
      taglineEn: 'Emerald rainforest canopy, iconic Sunset Point, and Malgudi heritage.',
      taglineKn: 'ಹಸಿರು ಮಳೆಕಾಡು, ಪ್ರಸಿದ್ಧ ಸೂರ್ಯಾಸ್ತ ತಾಣ ಮತ್ತು ಮಾಲ್ಗುಡಿ ನೆನಪುಗಳ ನಾಡು.',
      descriptionEn:
        'Perched atop the Western Ghats, Agumbe is known as the Cherrapunji of the South for its lush rainforests, King Cobra research heritage, and hairpin ghat vistas overlooking the Arabian Sea horizon at sunset.',
      descriptionKn:
        'ಪಶ್ಚಿಮ ಘಟ್ಟದ ತುತ್ತತುದಿಯಲ್ಲಿರುವ ಆಗುಂಬೆ ದಟ್ಟ ಮಳೆಕಾಡುಗಳು, ಸೂರ್ಯಾಸ್ತ ವೀಕ್ಷಣಾ ತಾಣ ಮತ್ತು ಮಾಲ್ಗುಡಿ ಡೇಸ್ ಚಿತ್ರೀಕರಣದ ಹಳೆಯ ಮನೆಗೆ ಪ್ರಸಿದ್ಧವಾಗಿದೆ.',
      highlightsEn: JSON.stringify([
        'Agumbe Sunset Viewpoint over the Someshwara ghats',
        'Historic Dodda Mane heritage house (Malgudi Days)',
        'Rainforest walks & Barkana / Onake Abbi waterfalls',
      ]),
      highlightsKn: JSON.stringify([
        'ಸೋಮೇಶ್ವರ ಘಟ್ಟದ ಮೇಲಿನ ಆಗುಂಬೆ ಸೂರ್ಯಾಸ್ತ ವೀಕ್ಷಣಾ ತಾಣ',
        'ಐತಿಹಾಸಿಕ ದೊಡ್ಡಮನೆ (ಮಾಲ್ಗುಡಿ ಡೇಸ್ ಮನೆ)',
        'ಬರ್ಕಣ ಮತ್ತು ಒನಕೆ ಅಬ್ಬಿ ಜಲಪಾತಗಳ ಮಳೆಕಾಡು ಹಾದಿ',
      ]),
      bestTimeEn: 'October to February for sunsets; June to September for misty rainforests',
      bestTimeKn: 'ಅಕ್ಟೋಬರ್–ಫೆಬ್ರವರಿ ಸೂರ್ಯಾಸ್ತಕ್ಕೆ ಉತ್ತಮ; ಜೂನ್–ಸೆಪ್ಟೆಂಬರ್ ಮಳೆಕಾಡಿನ ಸೊಬಗು',
      lat: 13.5087,
      lng: 75.0956,
      imageUrl: '/src/assets/images/dest_agumbe_rainforest_1796286838615.jpg',
      artworkTheme: 'rainforest',
      featured: true,
    },
    {
      slug: 'sakrebailu-elephant-camp',
      nameEn: 'Sakrebailu Elephant Camp',
      nameKn: 'ಸಕ್ರೆಬೈಲು ಆನೆ ಬಿಡಾರ',
      region: 'Shivamogga – Thirthahalli Road',
      taglineEn: 'Morning forest camp where captive elephants bathe along Tunga backwaters.',
      taglineKn: 'ತುಂಗಾ ನದಿ ದಡದಲ್ಲಿ ಆನೆಗಳ ಸ್ನಾನ ಮತ್ತು ಅರಣ್ಯ ವೀಕ್ಷಣೆಯ ಮುಂಜಾನೆಯ ತಾಣ.',
      descriptionEn:
        'Located 14 km from Shivamogga city along the Tunga River backwaters, this Karnataka Forest Department ecotourism camp welcomes visitors early morning to observe elephants bathing and interacting with mahouts.',
      descriptionKn:
        'ಶಿವಮೊಗ್ಗ ನಗರದಿಂದ 14 ಕಿ.ಮೀ ದೂರದಲ್ಲಿರುವ ಸಕ್ರೆಬೈಲು ಆನೆ ಬಿಡಾರದಲ್ಲಿ ಮುಂಜಾನೆ 8:30 ರಿಂದ 11:00 ರವರೆಗೆ ತುಂಗಾ ನದಿಯಲ್ಲಿ ಆನೆಗಳ ಸ್ನಾನವನ್ನು ವೀಕ್ಷಿಸಬಹುದು.',
      highlightsEn: JSON.stringify([
        'Morning elephant bathing session (8:30 AM – 11:00 AM)',
        'Tunga River bamboo-fringed riverbank trail',
        'Forest conservation interpretation & eco-walks',
      ]),
      highlightsKn: JSON.stringify([
        'ಬೆಳಗ್ಗೆ 8:30 ರಿಂದ 11:00 ರವರೆಗೆ ಆನೆಗಳ ನದಿ ಸ್ನಾನ ವೀಕ್ಷಣೆ',
        'ಬಿದಿರು ಕಾಡಿನ ನಡುವೆ ತುಂಗಾ ನದಿ ತೀರದ ನಡಿಗೆ',
        'ಅರಣ್ಯ ಸಂರಕ್ಷಣೆ ಮತ್ತು ವನ್ಯಜೀವಿ ಮಾಹಿತಿ ಕೇಂದ್ರ',
      ]),
      bestTimeEn: 'September to March (arrive between 8:15 AM and 10:30 AM)',
      bestTimeKn: 'ಸೆಪ್ಟೆಂಬರ್ ನಿಂದ ಮಾರ್ಚ್ (ಬೆಳಗ್ಗೆ 8:15 – 10:30 ಭೇಟಿಗೆ ಸೂಕ್ತ)',
      lat: 13.8414,
      lng: 75.5078,
      imageUrl: '/src/assets/images/dest_sakrebailu_elephants_1796286840489.jpg',
      artworkTheme: 'elephant',
      featured: true,
    },
    {
      slug: 'gajanur-dam',
      nameEn: 'Gajanur Dam',
      nameKn: 'ಗಾಜನೂರು ಅಣೆಕಟ್ಟು',
      region: 'Gajanur, Shivamogga',
      taglineEn: 'Serene reservoir across the Tunga River framed by forested hills.',
      taglineKn: 'ಹಸಿರು ಬೆಟ್ಟಗಳ ನಡುವೆ ತುಂಗಾ ನದಿಗೆ ಅಡ್ಡಲಾಗಿ ಕಟ್ಟಲಾದ ಶಾಂತ ಜಲಾಶಯ.',
      descriptionEn:
        'Just 12 km southwest of Shivamogga near Sakrebailu, Gajanur Dam spans the Tunga River with panoramic crest views, migrating waterbirds, and breezy evening walks along the reservoir embankment.',
      descriptionKn:
        'ಶಿವಮೊಗ್ಗದಿಂದ ಕೇವಲ 12 ಕಿ.ಮೀ ದೂರದಲ್ಲಿರುವ ಗಾಜನೂರು ಅಣೆಕಟ್ಟು ತುಂಗಾ ನದಿಯ ಸೌಂದರ್ಯ, ಪಕ್ಷಿ ವೀಕ್ಷಣೆ ಮತ್ತು ಸಂಜೆಯ ವಿಹಾರಕ್ಕೆ ಪ್ರಸಿದ್ಧವಾಗಿದೆ.',
      highlightsEn: JSON.stringify([
        'Panoramic crest gates & Tunga reservoir backwaters',
        'Ideal pair with Sakrebailu Elephant Camp',
        'Peaceful birdwatching & sunset photography spot',
      ]),
      highlightsKn: JSON.stringify([
        'ತುಂಗಾ ಜಲಾಶಯ ಮತ್ತು ಅಣೆಕಟ್ಟಿನ ವಿಶಾಲ ನೋಟ',
        'ಸಕ್ರೆಬೈಲು ಆನೆ ಬಿಡಾರದೊಂದಿಗೆ ಸುಲಭವಾಗಿ ಭೇಟಿ ನೀಡಬಹುದಾದ ತಾಣ',
        'ಪಕ್ಷಿ ವೀಕ್ಷಣೆ ಮತ್ತು ಸಂಜೆಯ ಶಾಂತ ವಾತಾವರಣ',
      ]),
      bestTimeEn: 'August to February (monsoon overflow and cool winter evenings)',
      bestTimeKn: 'ಆಗಸ್ಟ್ ನಿಂದ ಫೆಬ್ರವರಿ (ಮಳೆಗಾಲದ ನೀರಿನ ಹರಿವು ಮತ್ತು ತಂಪಾದ ಸಂಜೆ)',
      lat: 13.8475,
      lng: 75.524,
      imageUrl: '',
      artworkTheme: 'dam',
      featured: false,
    },
    {
      slug: 'kodachadri',
      nameEn: 'Kodachadri',
      nameKn: 'ಕೊಡಚಾದ್ರಿ ಬೆಟ್ಟ',
      region: 'Hosanagara Taluk',
      taglineEn: '1,343 m Western Ghats summit, shola grasslands, and Sarvajna Peetha.',
      taglineKn: '1,343 ಮೀಟರ್ ಎತ್ತರದ ಪಶ್ಚಿಮ ಘಟ್ಟದ ಶಿಖರ, ಹುಲ್ಲುಗಾವಲು ಮತ್ತು ಸರ್ವಜ್ಞ ಪೀಠ.',
      descriptionEn:
        'A revered mountain peak inside Mookambika Wildlife Sanctuary, Kodachadri rewards trekkers and 4x4 jeep travellers with sweeping shola ridges, Hidlumane Falls, and views stretching toward the Arabian Sea.',
      descriptionKn:
        'ಮೂಕಾಂಬಿಕಾ ವನ್ಯಜೀವಿ ಅಭಯಾರಣ್ಯದ ವ್ಯಾಪ್ತಿಯಲ್ಲಿರುವ ಕೊಡಚಾದ್ರಿ ಶಿಖರವು ಚಾರಣ, ಜೀಪ್ ಸವಾರಿ, ಹಿಡ್ಲುಮನೆ ಜಲಪಾತ ಮತ್ತು ಸರ್ವಜ್ಞ ಪೀಠಕ್ಕೆ ಹೆಸರುವಾಸಿಯಾಗಿದೆ.',
      highlightsEn: JSON.stringify([
        'Summit trek & local 4x4 jeep ascent from Nittur / Kattinahole',
        'Hidlumane Falls trail & Adi Shankaracharya Sarvajna Peetha',
        '360-degree sunrise above sea of clouds',
      ]),
      highlightsKn: JSON.stringify([
        'ನಿಟ್ಟೂರು / ಕಟ್ಟಿನಹೊಳೆಯಿಂದ ಚಾರಣ ಮತ್ತು 4x4 ಜೀಪ್ ಹಾದಿ',
        'ಹಿಡ್ಲುಮನೆ ಜಲಪಾತ ಮತ್ತು ಸರ್ವಜ್ಞ ಪೀಠ ದರ್ಶನ',
        'ಮೋಡಗಳ ಮೇಲಿನ ಸೂರ್ಯೋದಯದ ಅದ್ಭುತ ದೃಶ್ಯ',
      ]),
      bestTimeEn: 'September to January (clear post-monsoon trekking conditions)',
      bestTimeKn: 'ಸೆಪ್ಟೆಂಬರ್ ನಿಂದ ಜನವರಿ (ಚಾರಣಕ್ಕೆ ಅನುಕೂಲಕರ ಹವಾಮಾನ)',
      lat: 13.8583,
      lng: 74.8672,
      imageUrl: '/src/assets/images/dest_kodachadri_peaks_1796286839452.jpg',
      artworkTheme: 'peak',
      featured: true,
    },
    {
      slug: 'keladi',
      nameEn: 'Keladi',
      nameKn: 'ಕೆಳದಿ',
      region: 'Sagara Taluk',
      taglineEn: '16th-century Keladi Nayaka capital and Rameshwara temple architecture.',
      taglineKn: '16ನೇ ಶತಮಾನದ ಕೆಳದಿ ನಾಯಕರ ರಾಜಧಾನಿ ಮತ್ತು ರಾಮೇಶ್ವರ ದೇವಾಲಯ.',
      descriptionEn:
        'The founding seat of the Keladi Nayaka dynasty (1499–1763), Keladi houses the intricately carved Rameshwara and Veerabhadra twin shrines alongside a peaceful local museum preserving palm-leaf manuscripts and sculptures.',
      descriptionKn:
        'ಕೆಳದಿ ನಾಯಕ ರಾಜವಂಶದ ಪ್ರಥಮ ರಾಜಧಾನಿಯಾದ ಕೆಳದಿಯಲ್ಲಿ ರಾಮೇಶ್ವರ ಮತ್ತು ವೀರಭದ್ರ ದೇವಾಲಯಗಳು ಹಾಗೂ ಐತಿಹಾಸಿಕ ವಸ್ತು ಸಂಗ್ರಹಾಲಯವಿದೆ.',
      highlightsEn: JSON.stringify([
        'Hoysala–Dravidian–Kadamba stone carvings at Rameshwara Temple',
        'Gandaberunda ceiling motif & Veerabhadra shrine',
        'Keladi Historical Museum with copper plates & palm-leaf manuscripts',
      ]),
      highlightsKn: JSON.stringify([
        'ರಾಮೇಶ್ವರ ದೇವಾಲಯದ ಹೊಯ್ಸಳ ಮತ್ತು ದ್ರಾವಿಡ ಶೈಲಿಯ ಶಿಲ್ಪಕಲೆ',
        'ಗಂಡಭೇರುಂಡ ಕೆತ್ತನೆ ಮತ್ತು ವೀರಭದ್ರ ಗುಡಿ',
        'ತಾಳೆಗರಿ ಮತ್ತು ತಾಮ್ರ ಶಾಸನಗಳ ಕೆಳದಿ ವಸ್ತು ಸಂಗ್ರಹಾಲಯ',
      ]),
      bestTimeEn: 'October to March (pleasant heritage sightseeing weather)',
      bestTimeKn: 'ಅಕ್ಟೋಬರ್ ನಿಂದ ಮಾರ್ಚ್ (ಐತಿಹಾಸಿಕ ಪ್ರವಾಸಕ್ಕೆ ಹಿತಕರ ಹವಾಮಾನ)',
      lat: 14.2194,
      lng: 75.0175,
      imageUrl: '',
      artworkTheme: 'temple',
      featured: false,
    },
    {
      slug: 'ikkeri',
      nameEn: 'Ikkeri',
      nameKn: 'ಇಕ್ಕೇರಿ',
      region: 'Sagara Taluk',
      taglineEn: 'Granite Aghoreshwara temple built by Keladi rulers in serene green hills.',
      taglineKn: 'ಕೆಳದಿ ಅರಸರು ನಿರ್ಮಿಸಿದ ಕಲ್ಲಿನ ಅಘೋರೇಶ್ವರ ದೇವಾಲಯದ ಐತಿಹಾಸಿಕ ತಾಣ.',
      descriptionEn:
        'Meaning "Two Streets" in Kannada, Ikkeri served as the second capital of the Keladi Nayakas. Its grand Aghoreshwara Temple blends Vijayanagara and Hoysala craftsmanship with a massive open courtyard and carved Nandi pavilion.',
      descriptionKn:
        'ಕೆಳದಿ ನಾಯಕರ ಎರಡನೇ ರಾಜಧಾನಿಯಾಗಿದ್ದ ಇಕ್ಕೇರಿಯ ಅಘೋರೇಶ್ವರ ದೇವಾಲಯವು ವಿಜಯನಗರ ಮತ್ತು ಹೊಯ್ಸಳ ಶೈಲಿಯ ಭವ್ಯ ಶಿಲ್ಪಕಲೆಗೆ ಸಾಕ್ಷಿಯಾಗಿದೆ.',
      highlightsEn: JSON.stringify([
        'Aghoreshwara Temple built from dark granite stone',
        'Monolithic Nandi Pavilion & Akhilandeshwari shrine',
        'Quiet heritage village surrounded by arecanut groves',
      ]),
      highlightsKn: JSON.stringify([
        'ಕಪ್ಪು ಗ್ರಾನೈಟ್ ಶಿಲೆಯಲ್ಲಿ ನಿರ್ಮಿತ ಅಘೋರೇಶ್ವರ ದೇವಾಲಯ',
        'ಏಕಶಿಲಾ ನಂದಿ ಮಂಟಪ ಮತ್ತು ಅಖಿಲಾಂಡೇಶ್ವರಿ ಗುಡಿ',
        'ಅಡಿಕೆ ತೋಟಗಳ ನಡುವೆ ಶಾಂತ ಐತಿಹಾಸಿಕ ಪರಿಸರ',
      ]),
      bestTimeEn: 'October to March',
      bestTimeKn: 'ಅಕ್ಟೋಬರ್ ನಿಂದ ಮಾರ್ಚ್',
      lat: 14.1292,
      lng: 75.0114,
      imageUrl: '',
      artworkTheme: 'temple',
      featured: false,
    },
    {
      slug: 'kundadri-hills',
      nameEn: 'Kundadri Hills',
      nameKn: 'ಕುಂದಾದ್ರಿ ಬೆಟ್ಟ',
      region: 'Thirthahalli – Agumbe Belt',
      taglineEn: 'Monolithic rock hill with a 17th-century Jain temple above misty valleys.',
      taglineKn: 'ಮಂಜಿನ ಕಣಿವೆಗಳ ನಡುವೆ 17ನೇ ಶತಮಾನದ ಜೈನ ಬಸದಿ ಇರುವ ಏಕಶಿಲಾ ಬೆಟ್ಟ.',
      descriptionEn:
        'Rising 826 metres above sea level near Agumbe, Kundadri is a dramatic granite monolith crowned by a tranquil Parshwanatha Jain temple and natural rock ponds reflecting sunrise and monsoon clouds.',
      descriptionKn:
        'ಆಗುಂಬೆ ಸಮೀಪ ಸಮುದ್ರ ಮಟ್ಟದಿಂದ 826 ಮೀಟರ್ ಎತ್ತರದಲ್ಲಿರುವ ಕುಂದಾದ್ರಿ ಬೆಟ್ಟವು ಪಾರ್ಶ್ವನಾಥ ಜೈನ ಬಸದಿ ಮತ್ತು ಸೂರ್ಯೋದಯ ವೀಕ್ಷಣೆಗೆ ಪ್ರಸಿದ್ಧವಾಗಿದೆ.',
      highlightsEn: JSON.stringify([
        '17th-century Parshwanatha Jain Basadi on the summit',
        'Twin natural lotus rock ponds near the shrine',
        'Breathtaking sunrise over misty Western Ghats valleys',
      ]),
      highlightsKn: JSON.stringify([
        'ಶಿಖರದ ಮೇಲಿನ 17ನೇ ಶತಮಾನದ ಪಾರ್ಶ್ವನಾಥ ಜೈನ ಬಸದಿ',
        'ದೇವಾಲಯದ ಪಕ್ಕದ ನೈಸರ್ಗಿಕ ಕಲ್ಲಿನ ಕೊಳಗಳು',
        'ಮಂಜಿನ ಕಣಿವೆಗಳ ಮೇಲಿನ ಸೂರ್ಯೋದಯ ವೀಕ್ಷಣೆ',
      ]),
      bestTimeEn: 'October to February (early morning 6:00 AM–8:30 AM)',
      bestTimeKn: 'ಅಕ್ಟೋಬರ್ ನಿಂದ ಫೆಬ್ರವರಿ (ಮುಂಜಾನೆ 6:00 – 8:30 ಉತ್ತಮ)',
      lat: 13.5539,
      lng: 75.1586,
      imageUrl: '',
      artworkTheme: 'peak',
      featured: false,
    },
    {
      slug: 'tunga-river',
      nameEn: 'Tunga River',
      nameKn: 'ತುಂಗಾ ನದಿ',
      region: 'Thirthahalli & Shivamogga',
      taglineEn: 'Crystal-clear Malnad river flowing past heritage bridges, ghats, and farms.',
      taglineKn: 'ತೀರ್ಥಹಳ್ಳಿ ಮತ್ತು ಶಿವಮೊಗ್ಗದ ಜೀವನದಿಯಾದ ಸ್ವಚ್ಛ ತುಂಗಾ ನದಿ ತೀರ.',
      descriptionEn:
        'Originating in the Western Ghats, the Tunga River winds gracefully through Thirthahalli’s iconic Kuruvalli arch bridge, Kuppalli’s literary trails, and Shivamogga’s riverside ghats before meeting the Bhadra at Kudli.',
      descriptionKn:
        'ಪಶ್ಚಿಮ ಘಟ್ಟದಲ್ಲಿ ಹುಟ್ಟಿ ತೀರ್ಥಹಳ್ಳಿಯ ಐತಿಹಾಸಿಕ ಸೇತುವೆ, ಕುಪ್ಪಳ್ಳಿ ಕವಿಶೈಲದ ಪರಿಸರ ಮತ್ತು ಶಿವಮೊಗ್ಗದ ಮೂಲಕ ಹರಿದು ಕೂಡಲಿಯಲ್ಲಿ ಭದ್ರೆಯನ್ನು ಸೇರುತ್ತದೆ.',
      highlightsEn: JSON.stringify([
        'Thirthahalli riverside ghats & heritage arch bridge',
        'Sacred confluence of Tunga & Bhadra at Kudli',
        'Riverside temple walks & local coracle crossings',
      ]),
      highlightsKn: JSON.stringify([
        'ತೀರ್ಥಹಳ್ಳಿಯ ತುಂಗಾ ತೀರ ಮತ್ತು ಐತಿಹಾಸಿಕ ಸೇತುವೆ',
        'ಕೂಡಲಿಯಲ್ಲಿ ತುಂಗಾ–ಭದ್ರಾ ನದಿಗಳ ಪವಿತ್ರ ಸಂಗಮ',
        'ನದಿ ತೀರದ ದೇವಾಲಯಗಳು ಮತ್ತು ಪರಿಸರ ನಡಿಗೆ',
      ]),
      bestTimeEn: 'September to March',
      bestTimeKn: 'ಸೆಪ್ಟೆಂಬರ್ ನಿಂದ ಮಾರ್ಚ್',
      lat: 13.9299,
      lng: 75.5681,
      imageUrl: '',
      artworkTheme: 'river',
      featured: false,
    },
    {
      slug: 'bhadra-wildlife-sanctuary',
      nameEn: 'Bhadra Wildlife Sanctuary',
      nameKn: 'ಭದ್ರಾ ವನ್ಯಜೀವಿ ಅಭಯಾರಣ್ಯ',
      region: 'Lakkavalli – Bhadravathi Belt',
      taglineEn: 'Protected tiger reserve of moist deciduous forests, river islands, and birdlife.',
      taglineKn: 'ದಟ್ಟ ಅರಣ್ಯ, ಜಲಾಶಯ ದ್ವೀಪಗಳು ಮತ್ತು ಅಪರೂಪದ ಪಕ್ಷಿ ಸಂಕುಲದ ಹುಲಿ ಸಂರಕ್ಷಿತಾರಣ್ಯ.',
      descriptionEn:
        'Spread across the Malnad hills bordering Shivamogga and Chikkamagaluru, Bhadra Wildlife Sanctuary is home to over 250 bird species, Malabar giant squirrels, elephants, gaur, and tigers around the Bhadra backwaters.',
      descriptionKn:
        'ಶಿವಮೊಗ್ಗ ಮತ್ತು ಚಿಕ್ಕಮಗಳೂರು ಗಡಿಯಲ್ಲಿರುವ ಭದ್ರಾ ವನ್ಯಜೀವಿ ಅಭಯಾರಣ್ಯವು 250ಕ್ಕೂ ಹೆಚ್ಚು ಪಕ್ಷಿ ಪ್ರಭೇದಗಳು, ಆನೆ, ಕಾಡುಕೋಣ ಮತ್ತು ಹುಲಿ ಸಂರಕ್ಷಣೆಗೆ ಹೆಸರುವಾಸಿಯಾಗಿದೆ.',
      highlightsEn: JSON.stringify([
        '250+ bird species including Malabar Trogon & Hornbills',
        'Lakkavalli range forest safari & backwater views',
        'Responsible wildlife viewing with certified naturalists',
      ]),
      highlightsKn: JSON.stringify([
        '250ಕ್ಕೂ ಹೆಚ್ಚು ಅಪರೂಪದ ಪಕ್ಷಿ ಪ್ರಭೇದಗಳ ವೀಕ್ಷಣೆ',
        'ಲಕ್ಕವಳ್ಳಿ ವಲಯದ ಅರಣ್ಯ ಸಫಾರಿ ಮತ್ತು ಭದ್ರಾ ಹಿನ್ನೀರು',
        'ಪರಿಣಿತ ನಿಸರ್ಗ ತಜ್ಞರೊಂದಿಗೆ ಪರಿಸರ ಸ್ನೇಹಿ ಸಫಾರಿ',
      ]),
      bestTimeEn: 'November to March (cool dry season for wildlife sightings)',
      bestTimeKn: 'ನವೆಂಬರ್ ನಿಂದ ಮಾರ್ಚ್ (ವನ್ಯಜೀವಿ ವೀಕ್ಷಣೆಗೆ ಸೂಕ್ತ ಅವಧಿ)',
      lat: 13.6869,
      lng: 75.6378,
      imageUrl: '',
      artworkTheme: 'sanctuary',
      featured: true,
    },
  ];

  const insertedDests = await db
    .insert(destinations)
    .values(destinationData)
    .onConflictDoNothing()
    .returning();

  const allDests =
    insertedDests.length > 0 ? insertedDests : await db.select().from(destinations);
  const destBySlug: Record<string, number> = {};
  for (const d of allDests) {
    destBySlug[d.slug] = d.id;
  }

  // 3. Seed Sample Demonstration Businesses (clearly flagged isSampleData: true with fictional placeholder numbers)
  const businessSeedList = [
    {
      ownerUserId: sampleOwnerId,
      categoryId: catBySlug['homestays-lodges'],
      destinationId: destBySlug['agumbe'],
      nameEn: 'Malnad Arecanut Heritage Homestay',
      nameKn: 'ಮಲೆನಾಡು ಅಡಿಕೆ ತೋಟದ ಹೆರಿಟೇಜ್ ಹೋಂಸ್ಟೇ',
      locationArea: 'Agumbe – Thirthahalli Road',
      descriptionEn:
        'Sample demonstration listing: Eco-friendly wooden family homestay inside a spice and arecanut plantation, serving home-cooked Malnad meals and solar-heated water.',
      descriptionKn:
        'ಮಾದರಿ ಪಟ್ಟಿ: ಮಸಾಲೆ ಮತ್ತು ಅಡಿಕೆ ತೋಟದ ನಡುವಿನ ಕುಟುಂಬ ನಿರ್ವಹಣೆಯ ಪರಿಸರ ಸ್ನೇಹಿ ಹೋಂಸ್ಟೇ ಮತ್ತು ಮನೆ ಅಡುಗೆ.',
      priceLabel: '₹2,400 / night',
      pricePerUnitInr: 2400,
      contactPhone: '+91 90000 00101',
      whatsappNumber: '919000000101',
      availabilityStatus: 'Available',
      availabilityNote: 'Sample Demo Availability · Enquire for weekend dates',
      imageUrl: '/src/assets/images/biz_malnad_homestay_1796286840039.jpg',
      artworkTheme: 'homestay',
      lat: 13.5245,
      lng: 75.112,
      verified: true,
      approvalStatus: 'approved',
      featured: true,
      isSampleData: true,
      ratingAvg: 4.8,
      reviewCount: 2,
      services: [
        {
          titleEn: 'Garden Veranda Cottage (2 Guests)',
          titleKn: 'ತೋಟದ ವರಾಂಡ ಕಾಟೇಜ್ (2 ಅತಿಥಿಗಳು)',
          descriptionEn: 'Includes Malnad breakfast and evening filter coffee.',
          priceInr: 2400,
          unitLabel: 'per night',
        },
        {
          titleEn: 'Family Heritage Suite (4 Guests)',
          titleKn: 'ಕುಟುಂಬ ಹೆರಿಟೇಜ್ ಕೊಠಡಿ (4 ಅತಿಥಿಗಳು)',
          descriptionEn: 'Traditional red-oxide floor suite with plantation walk.',
          priceInr: 4200,
          unitLabel: 'per night',
        },
      ],
    },
    {
      ownerUserId: sampleOwnerId,
      categoryId: catBySlug['homestays-lodges'],
      destinationId: destBySlug['jog-falls'],
      nameEn: 'Sharavathi Mist Eco Lodge',
      nameKn: 'ಶರಾವತಿ ಮಿಸ್ಟ್ ಇಕೋ ಲಾಡ್ಜ್',
      locationArea: 'Kargal – Jog Falls Belt',
      descriptionEn:
        'Sample demonstration listing: Quiet stone-and-timber lodge 4 km from Jog Falls viewpoint with rain-harvested gardens and family dining.',
      descriptionKn:
        'ಮಾದರಿ ಪಟ್ಟಿ: ಜೋಗ ಜಲಪಾತದಿಂದ 4 ಕಿ.ಮೀ ದೂರದಲ್ಲಿರುವ ಶಾಂತ ಪರಿಸರ ಸ್ನೇಹಿ ವಸತಿ ಗೃಹ.',
      priceLabel: '₹1,950 / night',
      pricePerUnitInr: 1950,
      contactPhone: '+91 90000 00102',
      whatsappNumber: '919000000102',
      availabilityStatus: 'Available',
      availabilityNote: 'Sample Demo Availability · Direct booking request',
      imageUrl: '/src/assets/images/hero_jog_falls_1796286839665.jpg',
      artworkTheme: 'homestay',
      lat: 14.2168,
      lng: 74.8285,
      verified: true,
      approvalStatus: 'approved',
      featured: true,
      isSampleData: true,
      ratingAvg: 4.7,
      reviewCount: 1,
      services: [
        {
          titleEn: 'Standard Mist Room',
          titleKn: 'ಸ್ಟ್ಯಾಂಡರ್ಡ್ ಮಿಸ್ಟ್ ಕೊಠಡಿ',
          descriptionEn: 'Clean private room with balcony and breakfast.',
          priceInr: 1950,
          unitLabel: 'per night',
        },
      ],
    },
    {
      ownerUserId: sampleOwnerId,
      categoryId: catBySlug['restaurants-food'],
      destinationId: destBySlug['tunga-river'],
      nameEn: 'Tunga Banana Leaf Kitchen',
      nameKn: 'ತುಂಗಾ ಬಾಳೆ ಎಲೆ ಭೋಜನಾಲಯ',
      locationArea: 'Thirthahalli Town',
      descriptionEn:
        'Sample demonstration listing: Family-run lunch and breakfast home kitchen featuring Akki Rotti, Neer Dosa, Kesuvina Ele Patrode, and fresh jaggery Kashaya.',
      descriptionKn:
        'ಮಾದರಿ ಪಟ್ಟಿ: ಅಕ್ಕಿ ರೊಟ್ಟಿ, ನೀರ್ ದೋಸೆ, ಪತ್ರೊಡೆ ಮತ್ತು ಮಲೆನಾಡು ಕಷಾಯದ ಸಾಂಪ್ರದಾಯಿಕ ಅಡುಗೆ ಮನೆ.',
      priceLabel: '₹220 / meal',
      pricePerUnitInr: 220,
      contactPhone: '+91 90000 00103',
      whatsappNumber: '919000000103',
      availabilityStatus: 'Available',
      availabilityNote: 'Sample Demo Hours · 7:30 AM – 9:30 PM',
      imageUrl: '/src/assets/images/culture_malnad_cuisine_1796286840320.jpg',
      artworkTheme: 'cuisine',
      lat: 13.6889,
      lng: 75.245,
      verified: true,
      approvalStatus: 'approved',
      featured: true,
      isSampleData: true,
      ratingAvg: 4.9,
      reviewCount: 2,
      services: [
        {
          titleEn: 'Traditional Malnad Banana Leaf Thali',
          titleKn: 'ಸಾಂಪ್ರದಾಯಿಕ ಮಲೆನಾಡು ಬಾಳೆ ಎಲೆ ಊಟ',
          descriptionEn: 'Full seasonal vegetarian Malnad meal with sweet payasa.',
          priceInr: 220,
          unitLabel: 'per person',
        },
        {
          titleEn: 'Morning Akki Rotti & Neer Dosa Breakfast',
          titleKn: 'ಬೆಳಗಿನ ಅಕ್ಕಿ ರೊಟ್ಟಿ ಮತ್ತು ನೀರ್ ದೋಸೆ',
          descriptionEn: 'Served with roasted coconut chutney and filter coffee.',
          priceInr: 140,
          unitLabel: 'per person',
        },
      ],
    },
    {
      ownerUserId: sampleOwnerId,
      categoryId: catBySlug['restaurants-food'],
      destinationId: destBySlug['sakrebailu-elephant-camp'],
      nameEn: 'Gajanur Spice & Filter Coffee Stall',
      nameKn: 'ಗಾಜನೂರು ಮಸಾಲೆ ಮತ್ತು ಫಿಲ್ಟರ್ ಕಾಫಿ ಮಳಿಗೆ',
      locationArea: 'Gajanur Junction',
      descriptionEn:
        'Sample demonstration listing: Morning refreshment stop near Sakrebailu & Gajanur Dam serving hot Buns, Maddur Vada, and estate filter coffee.',
      descriptionKn:
        'ಮಾದರಿ ಪಟ್ಟಿ: ಸಕ್ರೆಬೈಲು ಮತ್ತು ಗಾಜನೂರು ಬಳಿ ಬಿಸಿ ಮಂಗಳೂರು ಬನ್ಸ್, ವಡೆ ಮತ್ತು ಫಿಲ್ಟರ್ ಕಾಫಿ.',
      priceLabel: '₹120 / combo',
      pricePerUnitInr: 120,
      contactPhone: '+91 90000 00104',
      whatsappNumber: '919000000104',
      availabilityStatus: 'Available',
      availabilityNote: 'Sample Demo Hours · 6:30 AM – 7:00 PM',
      imageUrl: '',
      artworkTheme: 'cuisine',
      lat: 13.845,
      lng: 75.518,
      verified: true,
      approvalStatus: 'approved',
      featured: false,
      isSampleData: true,
      ratingAvg: 4.6,
      reviewCount: 1,
      services: [
        {
          titleEn: 'Morning Tiffin & Coffee Combo',
          titleKn: 'ಬೆಳಗಿನ ತಿಂಡಿ ಮತ್ತು ಕಾಫಿ ಕಾಂಬೊ',
          descriptionEn: 'Ideal after Sakrebailu morning elephant camp visit.',
          priceInr: 120,
          unitLabel: 'per person',
        },
      ],
    },
    {
      ownerUserId: sampleOwnerId,
      categoryId: catBySlug['tour-guides'],
      destinationId: destBySlug['keladi'],
      nameEn: 'Keladi & Ikkeri Heritage Walks Collective',
      nameKn: 'ಕೆಳದಿ ಮತ್ತು ಇಕ್ಕೇರಿ ಪರಂಪರೆ ಮಾರ್ಗದರ್ಶಕರು',
      locationArea: 'Sagara Heritage Circuit',
      descriptionEn:
        'Sample demonstration listing: Bilingual Kannada & English local historians guiding visitors through Keladi Rameshwara, Ikkeri Aghoreshwara, and Sagara markets.',
      descriptionKn:
        'ಮಾದರಿ ಪಟ್ಟಿ: ಕೆಳದಿ ಮತ್ತು ಇಕ್ಕೇರಿ ದೇವಾಲಯಗಳ ಇತಿಹಾಸವನ್ನು ಕನ್ನಡ ಮತ್ತು ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ ವಿವರಿಸುವ ಸ್ಥಳೀಯ ಮಾರ್ಗದರ್ಶಕರು.',
      priceLabel: '₹950 / half-day',
      pricePerUnitInr: 950,
      contactPhone: '+91 90000 00105',
      whatsappNumber: '919000000105',
      availabilityStatus: 'Available',
      availabilityNote: 'Sample Demo Schedule · Morning & Afternoon slots',
      imageUrl: '',
      artworkTheme: 'temple',
      lat: 14.174,
      lng: 75.019,
      verified: true,
      approvalStatus: 'approved',
      featured: false,
      isSampleData: true,
      ratingAvg: 4.9,
      reviewCount: 1,
      services: [
        {
          titleEn: 'Keladi + Ikkeri Guided Heritage Circuit (4 hrs)',
          titleKn: 'ಕೆಳದಿ + ಇಕ್ಕೇರಿ ಇತಿಹಾಸ ಪ್ರವಾಸ (4 ಗಂಟೆ)',
          descriptionEn: 'For up to 6 visitors, includes museum orientation.',
          priceInr: 950,
          unitLabel: 'per group',
        },
      ],
    },
    {
      ownerUserId: sampleOwnerId,
      categoryId: catBySlug['tour-guides'],
      destinationId: destBySlug['bhadra-wildlife-sanctuary'],
      nameEn: 'Bhadra Basin Birding & Nature Guides',
      nameKn: 'ಭದ್ರಾ ಪಕ್ಷಿ ವೀಕ್ಷಣೆ ಮತ್ತು ನಿಸರ್ಗ ಮಾರ್ಗದರ್ಶಕರು',
      locationArea: 'Lakkavalli – Bhadra Gate',
      descriptionEn:
        'Sample demonstration listing: Community-trained eco-naturalists leading low-impact morning birding walks and conservation briefings around Bhadra Sanctuary.',
      descriptionKn:
        'ಮಾದರಿ ಪಟ್ಟಿ: ಭದ್ರಾ ಅಭಯಾರಣ್ಯದ ಸುತ್ತಮುತ್ತ ಪರಿಸರ ಸ್ನೇಹಿ ಪಕ್ಷಿ ವೀಕ್ಷಣೆ ಮತ್ತು ಪ್ರಕೃತಿ ನಡಿಗೆ.',
      priceLabel: '₹1,200 / walk',
      pricePerUnitInr: 1200,
      contactPhone: '+91 90000 00106',
      whatsappNumber: '919000000106',
      availabilityStatus: 'Limited',
      availabilityNote: 'Sample Demo Schedule · Dawn slots (6:00 AM)',
      imageUrl: '',
      artworkTheme: 'sanctuary',
      lat: 13.701,
      lng: 75.629,
      verified: true,
      approvalStatus: 'approved',
      featured: true,
      isSampleData: true,
      ratingAvg: 4.8,
      reviewCount: 1,
      services: [
        {
          titleEn: 'Dawn Birding Trail (3 hrs)',
          titleKn: 'ಮುಂಜಾನೆ ಪಕ್ಷಿ ವೀಕ್ಷಣೆ ನಡಿಗೆ (3 ಗಂಟೆ)',
          descriptionEn: 'Includes binoculars sharing & regional bird checklist.',
          priceInr: 1200,
          unitLabel: 'per group',
        },
      ],
    },
    {
      ownerUserId: sampleOwnerId,
      categoryId: catBySlug['taxi-transport'],
      destinationId: destBySlug['kodachadri'],
      nameEn: 'Nittur 4x4 Kodachadri Hill Jeeps',
      nameKn: 'ನಿಟ್ಟೂರು 4x4 ಕೊಡಚಾದ್ರಿ ಬೆಟ್ಟದ ಜೀಪ್ ಸೇವೆ',
      locationArea: 'Nittur – Kattinahole Base',
      descriptionEn:
        'Sample demonstration listing: Experienced local hill drivers operating licensed 4x4 jeeps from Nittur and Kattinahole to Kodachadri summit viewpoint.',
      descriptionKn:
        'ಮಾದರಿ ಪಟ್ಟಿ: ನಿಟ್ಟೂರು ಮತ್ತು ಕಟ್ಟಿನಹೊಳೆಯಿಂದ ಕೊಡಚಾದ್ರಿ ಶಿಖರಕ್ಕೆ ಸುರಕ್ಷಿತ 4x4 ಜೀಪ್ ಸೇವೆ.',
      priceLabel: '₹2,800 / jeep',
      pricePerUnitInr: 2800,
      contactPhone: '+91 90000 00107',
      whatsappNumber: '919000000107',
      availabilityStatus: 'Available',
      availabilityNote: 'Sample Demo Schedule · 6:00 AM – 4:00 PM',
      imageUrl: '/src/assets/images/dest_kodachadri_peaks_1796286839452.jpg',
      artworkTheme: 'peak',
      lat: 13.8895,
      lng: 74.918,
      verified: true,
      approvalStatus: 'approved',
      featured: true,
      isSampleData: true,
      ratingAvg: 4.7,
      reviewCount: 1,
      services: [
        {
          titleEn: 'Round-Trip 4x4 Summit Jeep (Up to 6 Pax)',
          titleKn: 'ಕೊಡಚಾದ್ರಿ ಶಿಖರದ 4x4 ಜೀಪ್ ಸವಾರಿ (6 ಜನರು)',
          descriptionEn: 'Includes 2-hour summit waiting time at Sarvajna Peetha.',
          priceInr: 2800,
          unitLabel: 'per jeep',
        },
      ],
    },
    {
      ownerUserId: sampleOwnerId,
      categoryId: catBySlug['taxi-transport'],
      destinationId: destBySlug['tunga-river'],
      nameEn: 'Shivamogga Malnad Tourist Cabs',
      nameKn: 'ಶಿವಮೊಗ್ಗ ಮಲೆನಾಡು ಟೂರಿಸ್ಟ್ ಕ್ಯಾಬ್ಸ್',
      locationArea: 'Shivamogga Railway Station & Bus Stand',
      descriptionEn:
        'Sample demonstration listing: Local station pickup & multi-stop sightseeing sedans and Innova cabs for Jog Falls, Agumbe, Sakrebailu, and Kundadri.',
      descriptionKn:
        'ಮಾದರಿ ಪಟ್ಟಿ: ಶಿವಮೊಗ್ಗ ರೈಲ್ವೆ ನಿಲ್ದಾಣ ಪಿಕಪ್ ಮತ್ತು ಜೋಗ, ಆಗುಂಬೆ, ಸಕ್ರೆಬೈಲು ಪ್ರವಾಸಿ ಟ್ಯಾಕ್ಸಿ ಸೇವೆ.',
      priceLabel: '₹2,200 / day',
      pricePerUnitInr: 2200,
      contactPhone: '+91 90000 00108',
      whatsappNumber: '919000000108',
      availabilityStatus: 'Available',
      availabilityNote: 'Sample Demo Availability · 24-hour advance booking',
      imageUrl: '',
      artworkTheme: 'river',
      lat: 13.934,
      lng: 75.573,
      verified: true,
      approvalStatus: 'approved',
      featured: false,
      isSampleData: true,
      ratingAvg: 4.6,
      reviewCount: 1,
      services: [
        {
          titleEn: 'Full-Day Shivamogga Local Circuit (Sedan)',
          titleKn: 'ಪೂರ್ಣ ದಿನದ ಶಿವಮೊಗ್ಗ ಪ್ರವಾಸಿ ಕ್ಯಾಬ್',
          descriptionEn: 'Covers up to 200 km across Shivamogga attractions.',
          priceInr: 2200,
          unitLabel: 'per day',
        },
      ],
    },
    {
      ownerUserId: sampleOwnerId,
      categoryId: catBySlug['handicrafts-souvenirs'],
      destinationId: destBySlug['keladi'],
      nameEn: 'Sagara Gudigara Craft & Hase Chittara Studio',
      nameKn: 'ಸಾಗರ ಗುಡಿಗಾರ ಕರಕುಶಲ ಮತ್ತು ಹಸೆ ಚಿತ್ತಾರ ಸ್ಟುಡಿಯೋ',
      locationArea: 'Sagara Craft Lane',
      descriptionEn:
        'Sample demonstration listing: Artisans cooperative showcasing authentic wooden carvings, Deewaru Hase Chittara folk paintings, and pure Malnad honey & spices.',
      descriptionKn:
        'ಮಾದರಿ ಪಟ್ಟಿ: ಸಾಗರದ ಗುಡಿಗಾರ ಕರಕುಶಲ ಕೆತ್ತನೆ, ದೀವರ ಹಸೆ ಚಿತ್ತಾರ ಚಿತ್ರಕಲೆ ಮತ್ತು ಮಲೆನಾಡು ಜೇನು.',
      priceLabel: '₹450 onwards',
      pricePerUnitInr: 450,
      contactPhone: '+91 90000 00109',
      whatsappNumber: '919000000109',
      availabilityStatus: 'Available',
      availabilityNote: 'Sample Demo Hours · 10:00 AM – 7:30 PM',
      imageUrl: '',
      artworkTheme: 'craft',
      lat: 14.165,
      lng: 75.029,
      verified: true,
      approvalStatus: 'approved',
      featured: true,
      isSampleData: true,
      ratingAvg: 4.9,
      reviewCount: 1,
      services: [
        {
          titleEn: 'Framed Hase Chittara Folk Art Print',
          titleKn: 'ಹಸೆ ಚಿತ್ತಾರ ಜಾನಪದ ಕಲಾಕೃತಿ',
          descriptionEn: 'Natural pigment folk art painted by local rural women artisans.',
          priceInr: 850,
          unitLabel: 'per piece',
        },
        {
          titleEn: '2-Hour Artisan Woodcraft Demonstration',
          titleKn: '2 ಗಂಟೆಗಳ ಕರಕುಶಲ ಕಲಾ ಪ್ರದರ್ಶನ',
          descriptionEn: 'Meet local Gudigara craftsmen and learn traditional motifs.',
          priceInr: 450,
          unitLabel: 'per visitor',
        },
      ],
    },
    {
      ownerUserId: sampleOwnerId,
      categoryId: catBySlug['trekking-adventure'],
      destinationId: destBySlug['kundadri-hills'],
      nameEn: 'Western Ghats Rainforest Trek Guild',
      nameKn: 'ಪಶ್ಚಿಮ ಘಟ್ಟ ಮಳೆಕಾಡು ಚಾರಣ ಸಂಘ',
      locationArea: 'Agumbe & Kundadri Belt',
      descriptionEn:
        'Sample demonstration listing: Certified local trek leaders organizing safe sunrise hikes to Kundadri Hills, Kodachadri trails, and guided rainforest ecology walks.',
      descriptionKn:
        'ಮಾದರಿ ಪಟ್ಟಿ: ಕುಂದಾದ್ರಿ ಬೆಟ್ಟ ಮತ್ತು ಕೊಡಚಾದ್ರಿ ಚಾರಣಕ್ಕೆ ಸ್ಥಳೀಯ ಪರಿಣಿತ ಚಾರಣ ಮಾರ್ಗದರ್ಶಕರು.',
      priceLabel: '₹800 / person',
      pricePerUnitInr: 800,
      contactPhone: '+91 90000 00110',
      whatsappNumber: '919000000110',
      availabilityStatus: 'Available',
      availabilityNote: 'Sample Demo Schedule · Weekend & custom treks',
      imageUrl: '/src/assets/images/dest_agumbe_rainforest_1796286838615.jpg',
      artworkTheme: 'peak',
      lat: 13.549,
      lng: 75.145,
      verified: true,
      approvalStatus: 'approved',
      featured: true,
      isSampleData: true,
      ratingAvg: 4.8,
      reviewCount: 1,
      services: [
        {
          titleEn: 'Kundadri Sunrise Trail & Rainforest Walk',
          titleKn: 'ಕುಂದಾದ್ರಿ ಸೂರ್ಯೋದಯ ಚಾರಣ',
          descriptionEn: 'Guided 4-hour morning hike with packed Malnad snacks.',
          priceInr: 800,
          unitLabel: 'per person',
        },
      ],
    },
    {
      ownerUserId: sampleOwnerId,
      categoryId: catBySlug['homestays-lodges'],
      destinationId: destBySlug['gajanur-dam'],
      nameEn: 'Tunga Riverside Bamboo Cottages',
      nameKn: 'ತುಂಗಾ ನದಿ ತೀರದ ಬಿದಿರು ಕಾಟೇಜ್',
      locationArea: 'Near Gajanur & Sakrebailu',
      descriptionEn:
        'Sample demonstration listing: Eco-built bamboo-lined cottages minutes away from Sakrebailu Elephant Camp and Gajanur Dam.',
      descriptionKn:
        'ಮಾದರಿ ಪಟ್ಟಿ: ಸಕ್ರೆಬೈಲು ಆನೆ ಬಿಡಾರ ಮತ್ತು ಗಾಜನೂರು ಅಣೆಕಟ್ಟಿನ ಸಮೀಪವಿರುವ ಪರಿಸರ ಸ್ನೇಹಿ ಕಾಟೇಜ್.',
      priceLabel: '₹2,100 / night',
      pricePerUnitInr: 2100,
      contactPhone: '+91 90000 00111',
      whatsappNumber: '919000000111',
      availabilityStatus: 'Available',
      availabilityNote: 'Sample Demo Availability · Direct enquiry',
      imageUrl: '/src/assets/images/dest_sakrebailu_elephants_1796286840489.jpg',
      artworkTheme: 'elephant',
      lat: 13.844,
      lng: 75.514,
      verified: true,
      approvalStatus: 'approved',
      featured: false,
      isSampleData: true,
      ratingAvg: 4.7,
      reviewCount: 1,
      services: [
        {
          titleEn: 'Bamboo Garden Room',
          titleKn: 'ಬಿದಿರು ಉದ್ಯಾನ ಕೊಠಡಿ',
          descriptionEn: 'Includes morning tea before 8:00 AM elephant camp departure.',
          priceInr: 2100,
          unitLabel: 'per night',
        },
      ],
    },
    {
      ownerUserId: sampleOwnerId,
      categoryId: catBySlug['handicrafts-souvenirs'],
      destinationId: destBySlug['jog-falls'],
      nameEn: 'Malnad Spice & Bamboo Basket Co-op',
      nameKn: 'ಮಲೆನಾಡು ಮಸಾಲೆ ಮತ್ತು ಬಿದಿರು ಸಹಕಾರ ಮಳಿಗೆ',
      locationArea: 'Jog – Siddapura Road',
      descriptionEn:
        'Sample demonstration listing: Women-led self-help group outlet offering woven bamboo baskets, black pepper, cardamom, and natural kokum syrup.',
      descriptionKn:
        'ಮಾದರಿ ಪಟ್ಟಿ: ಮಹಿಳಾ ಸ್ವಸಹಾಯ ಸಂಘದ ಬಿದಿರಿನ ಬುಟ್ಟಿಗಳು, ಕಾಳುಮೆಣಸು, ಏಲಕ್ಕಿ ಮತ್ತು ಕೋಕಂ ಪಾನೀಯ.',
      priceLabel: '₹300 onwards',
      pricePerUnitInr: 300,
      contactPhone: '+91 90000 00112',
      whatsappNumber: '919000000112',
      availabilityStatus: 'Available',
      availabilityNote: 'Sample Demo Hours · 9:00 AM – 6:30 PM',
      imageUrl: '',
      artworkTheme: 'craft',
      lat: 14.221,
      lng: 74.821,
      verified: true,
      approvalStatus: 'approved',
      featured: false,
      isSampleData: true,
      ratingAvg: 4.8,
      reviewCount: 1,
      services: [
        {
          titleEn: 'Malnad Spice & Kokum Gift Hamper',
          titleKn: 'ಮಲೆನಾಡು ಮಸಾಲೆ ಮತ್ತು ಕೋಕಂ ಉಡುಗೊರೆ ಪ್ಯಾಕ್',
          descriptionEn: 'Sourced directly from smallholder farmers near Sagara.',
          priceInr: 550,
          unitLabel: 'per box',
        },
      ],
    },
  ];

  const sampleComments = [
    'Sample Demo Review: Warm hospitality, serene plantation surroundings, and wonderful home-style Akki Rotti breakfast.',
    'Sample Demo Review: Direct coordination via WhatsApp saved us intermediary fees and helped us reach early morning.',
    'Sample Demo Review: Deep local knowledge of Western Ghats ecology and courteous service throughout our Shivamogga trip.',
  ];

  for (let i = 0; i < businessSeedList.length; i++) {
    const item = businessSeedList[i];
    const { services: svcList, ...bizPayload } = item;
    const insertedBiz = await db.insert(businesses).values(bizPayload).returning();
    const bizId = insertedBiz[0].id;

    if (svcList.length > 0) {
      await db.insert(services).values(
        svcList.map((s) => ({
          businessId: bizId,
          titleEn: s.titleEn,
          titleKn: s.titleKn,
          descriptionEn: s.descriptionEn,
          priceInr: s.priceInr,
          unitLabel: s.unitLabel,
          available: true,
        }))
      );
    }

    await db.insert(reviews).values({
      userId: sampleReviewerId,
      businessId: bizId,
      authorName: `Sample Traveler ${i + 1}`,
      rating: i % 2 === 0 ? 5 : 4,
      comment: sampleComments[i % sampleComments.length],
      isSampleData: true,
      moderationStatus: 'approved',
    });

    await db
      .update(businesses)
      .set({ reviewCount: 1 })
      .where(eq(businesses.id, bizId));
  }
}
