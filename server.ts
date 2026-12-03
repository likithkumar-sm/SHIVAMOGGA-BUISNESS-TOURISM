import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { and, asc, count, desc, eq, gte, ilike, inArray, lte, or } from 'drizzle-orm';
import { db } from './src/db/index.ts';
import {
  bookings,
  businesses,
  categories,
  destinations,
  enquiries,
  favourites,
  reviews,
  services,
  users,
} from './src/db/schema.ts';
import { ensureSeeded } from './src/db/seed.ts';
import { AuthRequest, optionalAuth, requireAuth, requireRole } from './src/middleware/auth.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT || 3000);

app.use(express.json({ limit: '4mb' }));

function isValidImageUrl(url: string): boolean {
  if (!url) return true;
  if (url.startsWith('/src/assets/images/')) return true;
  if (/^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(url)) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

async function recalculateBusinessRating(businessId: number) {
  const approvedReviews = await db
    .select({ rating: reviews.rating })
    .from(reviews)
    .where(and(eq(reviews.businessId, businessId), eq(reviews.moderationStatus, 'approved')));

  const total = approvedReviews.length;
  const avg =
    total > 0
      ? Math.round((approvedReviews.reduce((sum, r) => sum + r.rating, 0) / total) * 10) / 10
      : 0;

  await db
    .update(businesses)
    .set({ ratingAvg: avg, reviewCount: total })
    .where(eq(businesses.id, businessId));
}

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'explore-shivamogga' });
});

// Categories
app.get('/api/categories', async (_req, res) => {
  try {
    await ensureSeeded();
    const rows = await db.select().from(categories).orderBy(asc(categories.id));
    res.json(rows);
  } catch (error) {
    console.error('Failed to load categories:', error);
    res.status(500).json({ error: 'Unable to load categories right now.' });
  }
});

// Destinations
app.get('/api/destinations', async (req, res) => {
  try {
    await ensureSeeded();
    const q = String(req.query.q || '').trim();
    const featured = req.query.featured === 'true';

    const conditions = [];
    if (featured) conditions.push(eq(destinations.featured, true));
    if (q) {
      const pattern = `%${q}%`;
      conditions.push(
        or(
          ilike(destinations.nameEn, pattern),
          ilike(destinations.nameKn, pattern),
          ilike(destinations.region, pattern),
          ilike(destinations.taglineEn, pattern)
        )
      );
    }

    const rows =
      conditions.length > 0
        ? await db
            .select()
            .from(destinations)
            .where(and(...conditions))
            .orderBy(asc(destinations.id))
        : await db.select().from(destinations).orderBy(asc(destinations.id));

    res.json(rows);
  } catch (error) {
    console.error('Failed to load destinations:', error);
    res.status(500).json({ error: 'Unable to load destinations right now.' });
  }
});

app.get('/api/destinations/:slug', async (req, res) => {
  try {
    await ensureSeeded();
    const slug = String(req.params.slug || '').trim();
    const found = await db
      .select()
      .from(destinations)
      .where(eq(destinations.slug, slug))
      .limit(1);

    if (found.length === 0) {
      return res.status(404).json({ error: 'Destination not found.' });
    }

    const destination = found[0];
    const allCats = await db.select().from(categories);
    const catMap: Record<number, (typeof allCats)[number]> = {};
    for (const c of allCats) catMap[c.id] = c;

    const approvedBiz = await db
      .select()
      .from(businesses)
      .where(eq(businesses.approvalStatus, 'approved'))
      .orderBy(desc(businesses.featured), desc(businesses.ratingAvg));

    const nearbyBusinesses = approvedBiz
      .map((b) => ({
        ...b,
        category: catMap[b.categoryId] || null,
        distanceKm:
          Math.round(haversineKm(destination.lat, destination.lng, b.lat, b.lng) * 10) / 10,
      }))
      .filter((b) => b.destinationId === destination.id || b.distanceKm <= 45)
      .sort((a, b) => a.distanceKm - b.distanceKm);

    res.json({
      destination,
      nearbyBusinesses,
    });
  } catch (error) {
    console.error('Failed to fetch destination detail:', error);
    res.status(500).json({ error: 'Unable to fetch destination details.' });
  }
});

// Businesses directory
app.get('/api/businesses', async (req, res) => {
  try {
    await ensureSeeded();
    const q = String(req.query.q || '').trim();
    const categorySlug = String(req.query.category || '').trim();
    const location = String(req.query.location || '').trim();
    const minRating = Number(req.query.minRating || 0);
    const maxBudget = Number(req.query.maxBudget || 0);
    const featured = req.query.featured === 'true';

    const allCats = await db.select().from(categories);
    const allDests = await db.select().from(destinations);
    const catById: Record<number, (typeof allCats)[number]> = {};
    const catBySlug: Record<string, (typeof allCats)[number]> = {};
    for (const c of allCats) {
      catById[c.id] = c;
      catBySlug[c.slug] = c;
    }
    const destById: Record<number, (typeof allDests)[number]> = {};
    for (const d of allDests) destById[d.id] = d;

    const conditions = [eq(businesses.approvalStatus, 'approved')];
    if (featured) conditions.push(eq(businesses.featured, true));
    if (categorySlug && catBySlug[categorySlug]) {
      conditions.push(eq(businesses.categoryId, catBySlug[categorySlug].id));
    }
    if (minRating > 0) {
      conditions.push(gte(businesses.ratingAvg, minRating));
    }
    if (maxBudget > 0) {
      conditions.push(lte(businesses.pricePerUnitInr, maxBudget));
    }
    if (location) {
      conditions.push(ilike(businesses.locationArea, `%${location}%`));
    }
    if (q) {
      const pattern = `%${q}%`;
      const searchCond = or(
        ilike(businesses.nameEn, pattern),
        ilike(businesses.nameKn, pattern),
        ilike(businesses.locationArea, pattern),
        ilike(businesses.descriptionEn, pattern)
      );
      if (searchCond) conditions.push(searchCond);
    }

    const rows = await db
      .select()
      .from(businesses)
      .where(and(...conditions))
      .orderBy(desc(businesses.featured), desc(businesses.verified), desc(businesses.ratingAvg));

    const bizIds = rows.map((r) => r.id);
    const serviceRows =
      bizIds.length > 0
        ? await db.select().from(services).where(inArray(services.businessId, bizIds))
        : [];
    const servicesByBiz: Record<number, typeof serviceRows> = {};
    for (const s of serviceRows) {
      if (!servicesByBiz[s.businessId]) servicesByBiz[s.businessId] = [];
      servicesByBiz[s.businessId].push(s);
    }

    const enriched = rows.map((b) => ({
      ...b,
      category: catById[b.categoryId] || null,
      destination: b.destinationId ? destById[b.destinationId] || null : null,
      services: servicesByBiz[b.id] || [],
    }));

    res.json(enriched);
  } catch (error) {
    console.error('Failed to fetch businesses:', error);
    res.status(500).json({ error: 'Unable to fetch local businesses.' });
  }
});

app.get('/api/businesses/:id', async (req, res) => {
  try {
    await ensureSeeded();
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid business ID.' });
    }

    const found = await db.select().from(businesses).where(eq(businesses.id, id)).limit(1);
    if (found.length === 0) {
      return res.status(404).json({ error: 'Business listing not found.' });
    }

    const biz = found[0];
    const [cat] = await db
      .select()
      .from(categories)
      .where(eq(categories.id, biz.categoryId))
      .limit(1);
    const dest = biz.destinationId
      ? (await db.select().from(destinations).where(eq(destinations.id, biz.destinationId)).limit(1))[0] ||
        null
      : null;
    const bizServices = await db
      .select()
      .from(services)
      .where(eq(services.businessId, biz.id))
      .orderBy(asc(services.id));
    const bizReviews = await db
      .select()
      .from(reviews)
      .where(and(eq(reviews.businessId, biz.id), eq(reviews.moderationStatus, 'approved')))
      .orderBy(desc(reviews.createdAt));

    res.json({
      ...biz,
      category: cat || null,
      destination: dest,
      services: bizServices,
      reviews: bizReviews,
    });
  } catch (error) {
    console.error('Failed to load business detail:', error);
    res.status(500).json({ error: 'Unable to load business details.' });
  }
});

// Current User Profile
app.get('/api/me', requireAuth, async (req: AuthRequest, res) => {
  res.json(req.dbUser);
});

app.patch('/api/me', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = req.dbUser!;
    const updates: Partial<{
      name: string;
      phone: string | null;
      preferredLanguage: string;
      role: string;
    }> = {};

    if (typeof req.body.name === 'string' && req.body.name.trim().length >= 2) {
      updates.name = req.body.name.trim().slice(0, 80);
    }
    if (typeof req.body.phone === 'string') {
      updates.phone = req.body.phone.trim().slice(0, 24) || null;
    }
    if (req.body.preferredLanguage === 'en' || req.body.preferredLanguage === 'kn') {
      updates.preferredLanguage = req.body.preferredLanguage;
    }
    // Allow non-admin users to switch between tourist & business_owner only
    if (
      user.role !== 'admin' &&
      (req.body.role === 'tourist' || req.body.role === 'business_owner')
    ) {
      updates.role = req.body.role;
    }

    if (Object.keys(updates).length === 0) {
      return res.json(user);
    }

    const updated = await db
      .update(users)
      .set(updates)
      .where(eq(users.id, user.id))
      .returning();

    res.json(updated[0]);
  } catch (error) {
    console.error('Failed to update profile:', error);
    res.status(500).json({ error: 'Unable to update profile.' });
  }
});

// Favourites
app.get('/api/favourites', requireAuth, async (req: AuthRequest, res) => {
  try {
    const rows = await db
      .select()
      .from(favourites)
      .where(eq(favourites.userId, req.dbUser!.id))
      .orderBy(desc(favourites.createdAt));
    res.json(rows);
  } catch (error) {
    console.error('Failed to fetch favourites:', error);
    res.status(500).json({ error: 'Unable to load saved places.' });
  }
});

app.post('/api/favourites/toggle', requireAuth, async (req: AuthRequest, res) => {
  try {
    const userId = req.dbUser!.id;
    const destinationId = req.body.destinationId ? Number(req.body.destinationId) : null;
    const businessId = req.body.businessId ? Number(req.body.businessId) : null;

    if (!destinationId && !businessId) {
      return res.status(400).json({ error: 'Specify destinationId or businessId.' });
    }

    const existing = destinationId
      ? await db
          .select()
          .from(favourites)
          .where(and(eq(favourites.userId, userId), eq(favourites.destinationId, destinationId)))
      : await db
          .select()
          .from(favourites)
          .where(and(eq(favourites.userId, userId), eq(favourites.businessId, businessId!)));

    if (existing.length > 0) {
      await db.delete(favourites).where(eq(favourites.id, existing[0].id));
      return res.json({ saved: false });
    }

    const inserted = await db
      .insert(favourites)
      .values({
        userId,
        destinationId,
        businessId,
      })
      .returning();

    res.json({ saved: true, favourite: inserted[0] });
  } catch (error) {
    console.error('Failed to toggle favourite:', error);
    res.status(500).json({ error: 'Unable to update saved list.' });
  }
});

// Tourist Bookings
app.get('/api/bookings/mine', requireAuth, async (req: AuthRequest, res) => {
  try {
    const myBookings = await db
      .select()
      .from(bookings)
      .where(eq(bookings.userId, req.dbUser!.id))
      .orderBy(desc(bookings.createdAt));

    const bizIds = Array.from(new Set(myBookings.map((b) => b.businessId)));
    const bizRows =
      bizIds.length > 0
        ? await db.select().from(businesses).where(inArray(businesses.id, bizIds))
        : [];
    const bizMap: Record<number, (typeof bizRows)[number]> = {};
    for (const b of bizRows) bizMap[b.id] = b;

    res.json(
      myBookings.map((bk) => ({
        ...bk,
        business: bizMap[bk.businessId] || null,
      }))
    );
  } catch (error) {
    console.error('Failed to fetch user bookings:', error);
    res.status(500).json({ error: 'Unable to load your bookings.' });
  }
});

app.post('/api/bookings', requireAuth, async (req: AuthRequest, res) => {
  try {
    const businessId = Number(req.body.businessId);
    const serviceId = req.body.serviceId ? Number(req.body.serviceId) : null;
    const guestName = String(req.body.guestName || req.dbUser!.name || '').trim();
    const guestPhone = String(req.body.guestPhone || '').trim();
    const visitDate = String(req.body.visitDate || '').trim();
    const guestsCount = Math.max(1, Math.min(30, Number(req.body.guestsCount || 2)));
    const notes = String(req.body.notes || '').trim().slice(0, 500);

    if (!Number.isInteger(businessId) || businessId <= 0) {
      return res.status(400).json({ error: 'Valid businessId is required.' });
    }
    if (guestName.length < 2 || guestPhone.length < 7 || !visitDate) {
      return res
        .status(400)
        .json({ error: 'Guest name, valid contact number, and visit date are required.' });
    }

    const bizRows = await db
      .select()
      .from(businesses)
      .where(eq(businesses.id, businessId))
      .limit(1);
    if (bizRows.length === 0) {
      return res.status(404).json({ error: 'Business not found.' });
    }

    let unitPrice = bizRows[0].pricePerUnitInr;
    if (serviceId) {
      const svcRows = await db
        .select()
        .from(services)
        .where(and(eq(services.id, serviceId), eq(services.businessId, businessId)))
        .limit(1);
      if (svcRows.length > 0) unitPrice = svcRows[0].priceInr;
    }

    const inserted = await db
      .insert(bookings)
      .values({
        userId: req.dbUser!.id,
        businessId,
        serviceId,
        guestName: guestName.slice(0, 80),
        guestPhone: guestPhone.slice(0, 24),
        visitDate: visitDate.slice(0, 20),
        guestsCount,
        totalEstimatedInr: unitPrice,
        notes,
        status: 'pending',
      })
      .returning();

    res.status(201).json(inserted[0]);
  } catch (error) {
    console.error('Failed to create booking request:', error);
    res.status(500).json({ error: 'Unable to submit booking request.' });
  }
});

app.patch('/api/bookings/:id/cancel', requireAuth, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const existing = await db.select().from(bookings).where(eq(bookings.id, id)).limit(1);
    if (existing.length === 0) {
      return res.status(404).json({ error: 'Booking not found.' });
    }
    if (existing[0].userId !== req.dbUser!.id && req.dbUser!.role !== 'admin') {
      return res.status(403).json({ error: 'Not authorized to cancel this booking.' });
    }

    const updated = await db
      .update(bookings)
      .set({ status: 'cancelled' })
      .where(eq(bookings.id, id))
      .returning();
    res.json(updated[0]);
  } catch (error) {
    console.error('Failed to cancel booking:', error);
    res.status(500).json({ error: 'Unable to cancel booking.' });
  }
});

// Enquiries (supports both authenticated and direct guest enquiries)
app.get('/api/enquiries/mine', requireAuth, async (req: AuthRequest, res) => {
  try {
    const rows = await db
      .select()
      .from(enquiries)
      .where(eq(enquiries.userId, req.dbUser!.id))
      .orderBy(desc(enquiries.createdAt));

    const bizIds = Array.from(new Set(rows.map((e) => e.businessId)));
    const bizRows =
      bizIds.length > 0
        ? await db.select().from(businesses).where(inArray(businesses.id, bizIds))
        : [];
    const bizMap: Record<number, (typeof bizRows)[number]> = {};
    for (const b of bizRows) bizMap[b.id] = b;

    res.json(rows.map((e) => ({ ...e, business: bizMap[e.businessId] || null })));
  } catch (error) {
    console.error('Failed to load enquiries:', error);
    res.status(500).json({ error: 'Unable to fetch enquiries.' });
  }
});

app.post('/api/enquiries', optionalAuth, async (req: AuthRequest, res) => {
  try {
    const businessId = Number(req.body.businessId);
    const senderName = String(req.body.senderName || req.dbUser?.name || '').trim();
    const senderPhone = String(req.body.senderPhone || '').trim();
    const message = String(req.body.message || '').trim();
    const preferredDate = String(req.body.preferredDate || '').trim();

    if (!Number.isInteger(businessId) || businessId <= 0) {
      return res.status(400).json({ error: 'Valid businessId is required.' });
    }
    if (senderName.length < 2 || senderPhone.length < 7 || message.length < 5) {
      return res
        .status(400)
        .json({ error: 'Name, contact number, and enquiry message are required.' });
    }

    const bizRows = await db
      .select()
      .from(businesses)
      .where(eq(businesses.id, businessId))
      .limit(1);
    if (bizRows.length === 0) {
      return res.status(404).json({ error: 'Business not found.' });
    }

    const inserted = await db
      .insert(enquiries)
      .values({
        userId: req.dbUser?.id || null,
        businessId,
        senderName: senderName.slice(0, 80),
        senderPhone: senderPhone.slice(0, 24),
        message: message.slice(0, 800),
        preferredDate: preferredDate.slice(0, 30),
        status: 'open',
      })
      .returning();

    res.status(201).json(inserted[0]);
  } catch (error) {
    console.error('Failed to send enquiry:', error);
    res.status(500).json({ error: 'Unable to submit enquiry.' });
  }
});

// Reviews
app.post('/api/reviews', requireAuth, async (req: AuthRequest, res) => {
  try {
    const businessId = Number(req.body.businessId);
    const rating = Number(req.body.rating);
    const comment = String(req.body.comment || '').trim();

    if (!Number.isInteger(businessId) || businessId <= 0) {
      return res.status(400).json({ error: 'Valid businessId is required.' });
    }
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({ error: 'Rating must be between 1 and 5.' });
    }
    if (comment.length < 4) {
      return res.status(400).json({ error: 'Please write a short review comment.' });
    }

    const inserted = await db
      .insert(reviews)
      .values({
        userId: req.dbUser!.id,
        businessId,
        authorName: req.dbUser!.name || 'Verified Traveler',
        rating,
        comment: comment.slice(0, 600),
        isSampleData: false,
        moderationStatus: 'approved',
      })
      .returning();

    await recalculateBusinessRating(businessId);
    res.status(201).json(inserted[0]);
  } catch (error) {
    console.error('Failed to submit review:', error);
    res.status(500).json({ error: 'Unable to submit review.' });
  }
});

// Business Owner Dashboard & Management
app.get('/api/owner/businesses', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const ownerId = req.dbUser!.id;
    const myBusinesses = await db
      .select()
      .from(businesses)
      .where(eq(businesses.ownerUserId, ownerId))
      .orderBy(desc(businesses.createdAt));

    const bizIds = myBusinesses.map((b) => b.id);
    const svcRows =
      bizIds.length > 0
        ? await db.select().from(services).where(inArray(services.businessId, bizIds))
        : [];
    const bkRows =
      bizIds.length > 0
        ? await db
            .select()
            .from(bookings)
            .where(inArray(bookings.businessId, bizIds))
            .orderBy(desc(bookings.createdAt))
        : [];
    const enqRows =
      bizIds.length > 0
        ? await db
            .select()
            .from(enquiries)
            .where(inArray(enquiries.businessId, bizIds))
            .orderBy(desc(enquiries.createdAt))
        : [];

    res.json({
      businesses: myBusinesses,
      services: svcRows,
      bookings: bkRows,
      enquiries: enqRows,
    });
  } catch (error) {
    console.error('Failed to load owner dashboard:', error);
    res.status(500).json({ error: 'Unable to load business owner dashboard.' });
  }
});

app.post('/api/businesses', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const user = req.dbUser!;
    const categoryId = Number(req.body.categoryId);
    const destinationId = req.body.destinationId ? Number(req.body.destinationId) : null;
    const nameEn = String(req.body.nameEn || '').trim();
    const nameKn = String(req.body.nameKn || nameEn).trim();
    const locationArea = String(req.body.locationArea || '').trim();
    const descriptionEn = String(req.body.descriptionEn || '').trim();
    const descriptionKn = String(req.body.descriptionKn || descriptionEn).trim();
    const pricePerUnitInr = Math.max(0, Number(req.body.pricePerUnitInr || 0));
    const priceLabel = String(
      req.body.priceLabel || (pricePerUnitInr > 0 ? `₹${pricePerUnitInr}` : 'On Enquiry')
    ).trim();
    const contactPhone = String(req.body.contactPhone || '').trim();
    const whatsappNumber = String(req.body.whatsappNumber || contactPhone).replace(/\D/g, '');
    const availabilityStatus = String(req.body.availabilityStatus || 'Available');
    const availabilityNote = String(
      req.body.availabilityNote || 'Direct phone & WhatsApp enquiry'
    ).trim();
    const imageUrl = String(req.body.imageUrl || '').trim();
    const lat = Number(req.body.lat || 13.9299);
    const lng = Number(req.body.lng || 75.5681);

    if (!Number.isInteger(categoryId) || nameEn.length < 3 || locationArea.length < 2) {
      return res
        .status(400)
        .json({ error: 'Business name, category, and location area are required.' });
    }
    if (descriptionEn.length < 10 || contactPhone.length < 7) {
      return res
        .status(400)
        .json({ error: 'Description and valid contact phone are required.' });
    }
    if (!isValidImageUrl(imageUrl)) {
      return res.status(400).json({ error: 'Invalid image format or URL.' });
    }

    if (user.role === 'tourist') {
      await db.update(users).set({ role: 'business_owner' }).where(eq(users.id, user.id));
    }

    const inserted = await db
      .insert(businesses)
      .values({
        ownerUserId: user.id,
        categoryId,
        destinationId,
        nameEn: nameEn.slice(0, 120),
        nameKn: nameKn.slice(0, 120),
        locationArea: locationArea.slice(0, 100),
        descriptionEn: descriptionEn.slice(0, 1200),
        descriptionKn: descriptionKn.slice(0, 1200),
        priceLabel: priceLabel.slice(0, 60),
        pricePerUnitInr,
        contactPhone: contactPhone.slice(0, 24),
        whatsappNumber: whatsappNumber.slice(0, 20),
        availabilityStatus,
        availabilityNote: availabilityNote.slice(0, 160),
        imageUrl,
        artworkTheme: 'homestay',
        lat,
        lng,
        verified: user.role === 'admin',
        approvalStatus: user.role === 'admin' ? 'approved' : 'pending',
        featured: false,
        isSampleData: false,
      })
      .returning();

    const newBiz = inserted[0];
    if (req.body.initialServiceTitle && Number(req.body.initialServicePrice) >= 0) {
      await db.insert(services).values({
        businessId: newBiz.id,
        titleEn: String(req.body.initialServiceTitle).trim().slice(0, 100),
        titleKn: String(req.body.initialServiceTitle).trim().slice(0, 100),
        descriptionEn: String(req.body.initialServiceDesc || 'Primary local service').slice(
          0,
          250
        ),
        priceInr: Number(req.body.initialServicePrice || pricePerUnitInr),
        unitLabel: String(req.body.initialServiceUnit || 'per booking').slice(0, 40),
        available: true,
      });
    }

    res.status(201).json(newBiz);
  } catch (error) {
    console.error('Failed to register business:', error);
    res.status(500).json({ error: 'Unable to register business.' });
  }
});

app.patch('/api/businesses/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const existing = await db.select().from(businesses).where(eq(businesses.id, id)).limit(1);
    if (existing.length === 0) {
      return res.status(404).json({ error: 'Business not found.' });
    }
    if (existing[0].ownerUserId !== req.dbUser!.id && req.dbUser!.role !== 'admin') {
      return res.status(403).json({ error: 'Not authorized to edit this business.' });
    }

    const updates: Record<string, unknown> = {};
    if (typeof req.body.nameEn === 'string' && req.body.nameEn.trim().length >= 3) {
      updates.nameEn = req.body.nameEn.trim().slice(0, 120);
    }
    if (typeof req.body.nameKn === 'string' && req.body.nameKn.trim().length >= 2) {
      updates.nameKn = req.body.nameKn.trim().slice(0, 120);
    }
    if (typeof req.body.locationArea === 'string' && req.body.locationArea.trim()) {
      updates.locationArea = req.body.locationArea.trim().slice(0, 100);
    }
    if (typeof req.body.descriptionEn === 'string' && req.body.descriptionEn.trim()) {
      updates.descriptionEn = req.body.descriptionEn.trim().slice(0, 1200);
    }
    if (typeof req.body.priceLabel === 'string' && req.body.priceLabel.trim()) {
      updates.priceLabel = req.body.priceLabel.trim().slice(0, 60);
    }
    if (typeof req.body.pricePerUnitInr === 'number' && req.body.pricePerUnitInr >= 0) {
      updates.pricePerUnitInr = req.body.pricePerUnitInr;
    }
    if (typeof req.body.contactPhone === 'string' && req.body.contactPhone.trim()) {
      updates.contactPhone = req.body.contactPhone.trim().slice(0, 24);
    }
    if (typeof req.body.whatsappNumber === 'string' && req.body.whatsappNumber.trim()) {
      updates.whatsappNumber = req.body.whatsappNumber.replace(/\D/g, '').slice(0, 20);
    }
    if (
      req.body.availabilityStatus === 'Available' ||
      req.body.availabilityStatus === 'Limited' ||
      req.body.availabilityStatus === 'Closed'
    ) {
      updates.availabilityStatus = req.body.availabilityStatus;
    }
    if (typeof req.body.availabilityNote === 'string') {
      updates.availabilityNote = req.body.availabilityNote.trim().slice(0, 160);
    }
    if (typeof req.body.imageUrl === 'string') {
      if (!isValidImageUrl(req.body.imageUrl)) {
        return res.status(400).json({ error: 'Invalid image format or URL.' });
      }
      updates.imageUrl = req.body.imageUrl;
    }

    const updated = await db
      .update(businesses)
      .set(updates)
      .where(eq(businesses.id, id))
      .returning();
    res.json(updated[0]);
  } catch (error) {
    console.error('Failed to update business:', error);
    res.status(500).json({ error: 'Unable to update business.' });
  }
});

app.post('/api/businesses/:id/services', requireAuth, async (req: AuthRequest, res) => {
  try {
    const businessId = Number(req.params.id);
    const existing = await db
      .select()
      .from(businesses)
      .where(eq(businesses.id, businessId))
      .limit(1);
    if (existing.length === 0) {
      return res.status(404).json({ error: 'Business not found.' });
    }
    if (existing[0].ownerUserId !== req.dbUser!.id && req.dbUser!.role !== 'admin') {
      return res.status(403).json({ error: 'Not authorized to add services.' });
    }

    const titleEn = String(req.body.titleEn || '').trim();
    const titleKn = String(req.body.titleKn || titleEn).trim();
    const descriptionEn = String(req.body.descriptionEn || '').trim();
    const priceInr = Math.max(0, Number(req.body.priceInr || 0));
    const unitLabel = String(req.body.unitLabel || 'per booking').trim();

    if (titleEn.length < 2) {
      return res.status(400).json({ error: 'Service title is required.' });
    }

    const inserted = await db
      .insert(services)
      .values({
        businessId,
        titleEn: titleEn.slice(0, 100),
        titleKn: titleKn.slice(0, 100),
        descriptionEn: descriptionEn.slice(0, 300),
        priceInr,
        unitLabel: unitLabel.slice(0, 40),
        available: true,
      })
      .returning();

    res.status(201).json(inserted[0]);
  } catch (error) {
    console.error('Failed to add service:', error);
    res.status(500).json({ error: 'Unable to add service.' });
  }
});

app.delete('/api/services/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const svc = await db.select().from(services).where(eq(services.id, id)).limit(1);
    if (svc.length === 0) return res.status(404).json({ error: 'Service not found.' });

    const biz = await db
      .select()
      .from(businesses)
      .where(eq(businesses.id, svc[0].businessId))
      .limit(1);
    if (biz.length === 0 || (biz[0].ownerUserId !== req.dbUser!.id && req.dbUser!.role !== 'admin')) {
      return res.status(403).json({ error: 'Not authorized.' });
    }

    await db.delete(services).where(eq(services.id, id));
    res.json({ deleted: true });
  } catch (error) {
    console.error('Failed to delete service:', error);
    res.status(500).json({ error: 'Unable to remove service.' });
  }
});

app.patch('/api/owner/bookings/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const status = String(req.body.status || '');
    const ownerReply = String(req.body.ownerReply || '').trim().slice(0, 400);

    if (status !== 'accepted' && status !== 'rejected') {
      return res.status(400).json({ error: 'Status must be accepted or rejected.' });
    }

    const bk = await db.select().from(bookings).where(eq(bookings.id, id)).limit(1);
    if (bk.length === 0) return res.status(404).json({ error: 'Booking not found.' });

    const biz = await db
      .select()
      .from(businesses)
      .where(eq(businesses.id, bk[0].businessId))
      .limit(1);
    if (biz.length === 0 || (biz[0].ownerUserId !== req.dbUser!.id && req.dbUser!.role !== 'admin')) {
      return res.status(403).json({ error: 'Not authorized to manage this booking.' });
    }

    const updated = await db
      .update(bookings)
      .set({ status, ownerReply })
      .where(eq(bookings.id, id))
      .returning();
    res.json(updated[0]);
  } catch (error) {
    console.error('Failed to update booking status:', error);
    res.status(500).json({ error: 'Unable to update booking status.' });
  }
});

app.patch('/api/owner/enquiries/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const status = String(req.body.status || 'replied');
    const ownerReply = String(req.body.ownerReply || '').trim().slice(0, 500);

    if (status !== 'replied' && status !== 'closed' && status !== 'open') {
      return res.status(400).json({ error: 'Invalid enquiry status.' });
    }

    const enq = await db.select().from(enquiries).where(eq(enquiries.id, id)).limit(1);
    if (enq.length === 0) return res.status(404).json({ error: 'Enquiry not found.' });

    const biz = await db
      .select()
      .from(businesses)
      .where(eq(businesses.id, enq[0].businessId))
      .limit(1);
    if (biz.length === 0 || (biz[0].ownerUserId !== req.dbUser!.id && req.dbUser!.role !== 'admin')) {
      return res.status(403).json({ error: 'Not authorized to manage this enquiry.' });
    }

    const updated = await db
      .update(enquiries)
      .set({ status, ownerReply })
      .where(eq(enquiries.id, id))
      .returning();
    res.json(updated[0]);
  } catch (error) {
    console.error('Failed to update enquiry:', error);
    res.status(500).json({ error: 'Unable to update enquiry.' });
  }
});

// Admin Dashboard & Moderation
app.get('/api/admin/overview', requireAuth, requireRole('admin'), async (_req, res) => {
  try {
    await ensureSeeded();
    const [allUsers, allBusinesses, allBookings, allEnquiries, allReviews, allDests, allCats] =
      await Promise.all([
        db.select().from(users).orderBy(desc(users.createdAt)),
        db.select().from(businesses).orderBy(desc(businesses.createdAt)),
        db.select().from(bookings).orderBy(desc(bookings.createdAt)),
        db.select().from(enquiries).orderBy(desc(enquiries.createdAt)),
        db.select().from(reviews).orderBy(desc(reviews.createdAt)),
        db.select().from(destinations).orderBy(asc(destinations.id)),
        db.select().from(categories).orderBy(asc(categories.id)),
      ]);

    res.json({
      stats: {
        usersCount: allUsers.length,
        businessesCount: allBusinesses.length,
        pendingApprovals: allBusinesses.filter((b) => b.approvalStatus === 'pending').length,
        bookingsCount: allBookings.length,
        enquiriesCount: allEnquiries.length,
        reviewsCount: allReviews.length,
      },
      users: allUsers,
      businesses: allBusinesses,
      bookings: allBookings,
      enquiries: allEnquiries,
      reviews: allReviews,
      destinations: allDests,
      categories: allCats,
    });
  } catch (error) {
    console.error('Failed to fetch admin overview:', error);
    res.status(500).json({ error: 'Unable to load admin overview.' });
  }
});

app.patch('/api/admin/businesses/:id', requireAuth, requireRole('admin'), async (req, res) => {
  try {
    const id = Number(req.params.id);
    const updates: Record<string, unknown> = {};

    if (
      req.body.approvalStatus === 'approved' ||
      req.body.approvalStatus === 'rejected' ||
      req.body.approvalStatus === 'pending'
    ) {
      updates.approvalStatus = req.body.approvalStatus;
    }
    if (typeof req.body.verified === 'boolean') updates.verified = req.body.verified;
    if (typeof req.body.featured === 'boolean') updates.featured = req.body.featured;

    const updated = await db
      .update(businesses)
      .set(updates)
      .where(eq(businesses.id, id))
      .returning();
    if (updated.length === 0) return res.status(404).json({ error: 'Business not found.' });
    res.json(updated[0]);
  } catch (error) {
    console.error('Failed to moderate business:', error);
    res.status(500).json({ error: 'Unable to update business moderation.' });
  }
});

app.patch('/api/admin/reviews/:id', requireAuth, requireRole('admin'), async (req, res) => {
  try {
    const id = Number(req.params.id);
    const moderationStatus = String(req.body.moderationStatus || '');
    if (
      moderationStatus !== 'approved' &&
      moderationStatus !== 'flagged' &&
      moderationStatus !== 'removed'
    ) {
      return res.status(400).json({ error: 'Invalid moderation status.' });
    }

    const updated = await db
      .update(reviews)
      .set({ moderationStatus })
      .where(eq(reviews.id, id))
      .returning();
    if (updated.length === 0) return res.status(404).json({ error: 'Review not found.' });

    await recalculateBusinessRating(updated[0].businessId);
    res.json(updated[0]);
  } catch (error) {
    console.error('Failed to moderate review:', error);
    res.status(500).json({ error: 'Unable to moderate review.' });
  }
});

app.patch('/api/admin/users/:id', requireAuth, requireRole('admin'), async (req, res) => {
  try {
    const id = Number(req.params.id);
    const role = String(req.body.role || '');
    if (role !== 'tourist' && role !== 'business_owner' && role !== 'admin') {
      return res.status(400).json({ error: 'Invalid user role.' });
    }
    const updated = await db.update(users).set({ role }).where(eq(users.id, id)).returning();
    if (updated.length === 0) return res.status(404).json({ error: 'User not found.' });
    res.json(updated[0]);
  } catch (error) {
    console.error('Failed to update user role:', error);
    res.status(500).json({ error: 'Unable to update user role.' });
  }
});

app.post('/api/admin/destinations', requireAuth, requireRole('admin'), async (req, res) => {
  try {
    const nameEn = String(req.body.nameEn || '').trim();
    const nameKn = String(req.body.nameKn || nameEn).trim();
    const region = String(req.body.region || 'Shivamogga').trim();
    const taglineEn = String(req.body.taglineEn || '').trim();
    const taglineKn = String(req.body.taglineKn || taglineEn).trim();
    const descriptionEn = String(req.body.descriptionEn || taglineEn).trim();
    const descriptionKn = String(req.body.descriptionKn || descriptionEn).trim();
    const bestTimeEn = String(req.body.bestTimeEn || 'October to March').trim();
    const bestTimeKn = String(req.body.bestTimeKn || 'ಅಕ್ಟೋಬರ್ ನಿಂದ ಮಾರ್ಚ್').trim();
    const lat = Number(req.body.lat || 13.9299);
    const lng = Number(req.body.lng || 75.5681);

    if (nameEn.length < 2 || taglineEn.length < 4) {
      return res.status(400).json({ error: 'Destination name and tagline are required.' });
    }

    const slug = `${nameEn.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString().slice(-4)}`;
    const inserted = await db
      .insert(destinations)
      .values({
        slug,
        nameEn,
        nameKn,
        region,
        taglineEn,
        taglineKn,
        descriptionEn,
        descriptionKn,
        highlightsEn: JSON.stringify([taglineEn]),
        highlightsKn: JSON.stringify([taglineKn]),
        bestTimeEn,
        bestTimeKn,
        lat,
        lng,
        imageUrl: '',
        artworkTheme: 'waterfall',
        featured: Boolean(req.body.featured),
      })
      .returning();

    res.status(201).json(inserted[0]);
  } catch (error) {
    console.error('Failed to create destination:', error);
    res.status(500).json({ error: 'Unable to create destination.' });
  }
});

app.patch('/api/admin/destinations/:id', requireAuth, requireRole('admin'), async (req, res) => {
  try {
    const id = Number(req.params.id);
    const updates: Record<string, unknown> = {};
    if (typeof req.body.featured === 'boolean') updates.featured = req.body.featured;
    if (typeof req.body.bestTimeEn === 'string' && req.body.bestTimeEn.trim()) {
      updates.bestTimeEn = req.body.bestTimeEn.trim();
    }
    if (typeof req.body.taglineEn === 'string' && req.body.taglineEn.trim()) {
      updates.taglineEn = req.body.taglineEn.trim();
    }
    const updated = await db
      .update(destinations)
      .set(updates)
      .where(eq(destinations.id, id))
      .returning();
    if (updated.length === 0) return res.status(404).json({ error: 'Destination not found.' });
    res.json(updated[0]);
  } catch (error) {
    console.error('Failed to update destination:', error);
    res.status(500).json({ error: 'Unable to update destination.' });
  }
});

app.post('/api/admin/categories', requireAuth, requireRole('admin'), async (req, res) => {
  try {
    const nameEn = String(req.body.nameEn || '').trim();
    const nameKn = String(req.body.nameKn || nameEn).trim();
    const descriptionEn = String(req.body.descriptionEn || nameEn).trim();
    const descriptionKn = String(req.body.descriptionKn || nameKn).trim();
    if (nameEn.length < 2) {
      return res.status(400).json({ error: 'Category name is required.' });
    }
    const slug = `${nameEn.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString().slice(-3)}`;
    const inserted = await db
      .insert(categories)
      .values({
        slug,
        nameEn,
        nameKn,
        descriptionEn,
        descriptionKn,
        iconKey: 'Compass',
      })
      .returning();
    res.status(201).json(inserted[0]);
  } catch (error) {
    console.error('Failed to create category:', error);
    res.status(500).json({ error: 'Unable to create category.' });
  }
});

// Smart Trip Planner (route-optimized itinerary + matched local businesses)
app.post('/api/trip-planner', async (req, res) => {
  try {
    await ensureSeeded();
    const rawIds: unknown[] = Array.isArray(req.body.destinationIds) ? req.body.destinationIds : [];
    const destinationIds = rawIds
      .map((x) => Number(x))
      .filter((x) => Number.isInteger(x) && x > 0);
    const days = Math.max(1, Math.min(5, Number(req.body.days || 2)));
    const pace = String(req.body.pace || 'balanced');
    const budgetTier = String(req.body.budgetTier || 'standard');

    if (destinationIds.length === 0) {
      return res.status(400).json({ error: 'Select at least one Shivamogga destination.' });
    }

    const selectedDests = await db
      .select()
      .from(destinations)
      .where(inArray(destinations.id, destinationIds));

    if (selectedDests.length === 0) {
      return res.status(404).json({ error: 'Selected destinations not found.' });
    }

    // Nearest-neighbor geographic ordering starting from Shivamogga City (13.9299, 75.5681)
    const remaining = [...selectedDests];
    const ordered: typeof selectedDests = [];
    let curLat = 13.9299;
    let curLng = 75.5681;

    while (remaining.length > 0) {
      let bestIdx = 0;
      let bestDist = Infinity;
      for (let i = 0; i < remaining.length; i++) {
        const d = haversineKm(curLat, curLng, remaining[i].lat, remaining[i].lng);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = i;
        }
      }
      const next = remaining.splice(bestIdx, 1)[0];
      ordered.push(next);
      curLat = next.lat;
      curLng = next.lng;
    }

    const approvedBusinesses = await db
      .select()
      .from(businesses)
      .where(eq(businesses.approvalStatus, 'approved'));
    const allCats = await db.select().from(categories);
    const catMap: Record<number, (typeof allCats)[number]> = {};
    for (const c of allCats) catMap[c.id] = c;

    const maxBudget = budgetTier === 'budget' ? 1500 : budgetTier === 'standard' ? 2800 : 10000;

    // Distribute ordered stops across days
    const stopsPerDay = Math.max(1, Math.ceil(ordered.length / days));
    const itineraryDays = [];
    let totalEstimatedInr = 0;

    for (let dayIdx = 0; dayIdx < days; dayIdx++) {
      const dayStops = ordered.slice(dayIdx * stopsPerDay, (dayIdx + 1) * stopsPerDay);
      if (dayStops.length === 0 && dayIdx > 0) break;

      const stopsWithLocal = dayStops.map((stop, stopOrder) => {
        const nearby = approvedBusinesses
          .map((b) => ({
            ...b,
            category: catMap[b.categoryId] || null,
            distanceKm: Math.round(haversineKm(stop.lat, stop.lng, b.lat, b.lng) * 10) / 10,
          }))
          .filter((b) => (b.destinationId === stop.id || b.distanceKm <= 45) && b.pricePerUnitInr <= maxBudget)
          .sort((a, b) => a.distanceKm - b.distanceKm)
          .slice(0, 3);

        const slotTime =
          stopOrder === 0 ? '07:30 AM – 11:30 AM' : stopOrder === 1 ? '01:00 PM – 04:30 PM' : '04:45 PM – 06:30 PM';

        return {
          destination: stop,
          timeWindow: slotTime,
          suggestedBusinesses: nearby,
        };
      });

      const stayCandidate = approvedBusinesses.find(
        (b) =>
          catMap[b.categoryId]?.slug === 'homestays-lodges' &&
          b.pricePerUnitInr <= maxBudget &&
          (dayStops.some((s) => s.id === b.destinationId) || true)
      );
      const dayStayCost = stayCandidate ? stayCandidate.pricePerUnitInr : 2000;
      const dayFoodAndTransport = budgetTier === 'budget' ? 900 : budgetTier === 'standard' ? 1800 : 3200;
      totalEstimatedInr += dayStayCost + dayFoodAndTransport;

      itineraryDays.push({
        dayNumber: dayIdx + 1,
        titleEn:
          dayStops.length > 0
            ? `Day ${dayIdx + 1}: ${dayStops.map((s) => s.nameEn).join(' → ')}`
            : `Day ${dayIdx + 1}: Relaxed Malnad Village & Local Crafts`,
        titleKn:
          dayStops.length > 0
            ? `ದಿನ ${dayIdx + 1}: ${dayStops.map((s) => s.nameKn).join(' → ')}`
            : `ದಿನ ${dayIdx + 1}: ಮಲೆನಾಡು ಗ್ರಾಮೀಣ ಪ್ರವಾಸ ಮತ್ತು ಕರಕುಶಲ`,
        paceNote:
          pace === 'relaxed'
            ? 'Unrushed timing with longer Malnad meal & coffee breaks.'
            : pace === 'adventurous'
              ? 'Early 6:00 AM starts for peak sunrise & trek conditions.'
              : 'Balanced sightseeing with afternoon rest.',
        stops: stopsWithLocal,
        recommendedStay: stayCandidate || null,
      });
    }

    const waypointsParam = ordered.map((d) => `${d.lat},${d.lng}`).join('/');
    const googleMapsRouteUrl = `https://www.google.com/maps/dir/13.9299,75.5681/${waypointsParam}`;

    res.json({
      days: itineraryDays,
      orderedDestinations: ordered,
      totalEstimatedInr,
      googleMapsRouteUrl,
    });
  } catch (error) {
    console.error('Failed to generate trip itinerary:', error);
    res.status(500).json({ error: 'Unable to generate itinerary right now.' });
  }
});

// Vite / Static serving
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Explore Shivamogga server listening on port ${PORT}`);
  });
}

startServer();
