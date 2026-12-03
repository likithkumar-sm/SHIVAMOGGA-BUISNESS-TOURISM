import { relations } from 'drizzle-orm';
import {
  boolean,
  doublePrecision,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  name: text('name').notNull().default('Traveler'),
  role: text('role').notNull().default('tourist'), // 'tourist' | 'business_owner' | 'admin'
  preferredLanguage: text('preferred_language').notNull().default('en'), // 'en' | 'kn'
  phone: text('phone'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const categories = pgTable('categories', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  nameEn: text('name_en').notNull(),
  nameKn: text('name_kn').notNull(),
  descriptionEn: text('description_en').notNull(),
  descriptionKn: text('description_kn').notNull(),
  iconKey: text('icon_key').notNull(),
});

export const destinations = pgTable('destinations', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  nameEn: text('name_en').notNull(),
  nameKn: text('name_kn').notNull(),
  region: text('region').notNull(),
  taglineEn: text('tagline_en').notNull(),
  taglineKn: text('tagline_kn').notNull(),
  descriptionEn: text('description_en').notNull(),
  descriptionKn: text('description_kn').notNull(),
  highlightsEn: text('highlights_en').notNull(),
  highlightsKn: text('highlights_kn').notNull(),
  bestTimeEn: text('best_time_en').notNull(),
  bestTimeKn: text('best_time_kn').notNull(),
  lat: doublePrecision('lat').notNull(),
  lng: doublePrecision('lng').notNull(),
  imageUrl: text('image_url').notNull().default(''),
  artworkTheme: text('artwork_theme').notNull().default('waterfall'),
  featured: boolean('featured').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow(),
});

export const businesses = pgTable('businesses', {
  id: serial('id').primaryKey(),
  ownerUserId: integer('owner_user_id').references(() => users.id),
  categoryId: integer('category_id')
    .references(() => categories.id)
    .notNull(),
  destinationId: integer('destination_id').references(() => destinations.id),
  nameEn: text('name_en').notNull(),
  nameKn: text('name_kn').notNull(),
  locationArea: text('location_area').notNull(),
  descriptionEn: text('description_en').notNull(),
  descriptionKn: text('description_kn').notNull(),
  priceLabel: text('price_label').notNull(),
  pricePerUnitInr: integer('price_per_unit_inr').notNull(),
  contactPhone: text('contact_phone').notNull(),
  whatsappNumber: text('whatsapp_number').notNull(),
  availabilityStatus: text('availability_status').notNull().default('Available'),
  availabilityNote: text('availability_note').notNull().default('Direct enquiry required'),
  imageUrl: text('image_url').notNull().default(''),
  artworkTheme: text('artwork_theme').notNull().default('homestay'),
  lat: doublePrecision('lat').notNull(),
  lng: doublePrecision('lng').notNull(),
  verified: boolean('verified').notNull().default(false),
  approvalStatus: text('approval_status').notNull().default('pending'), // 'pending' | 'approved' | 'rejected'
  featured: boolean('featured').notNull().default(false),
  isSampleData: boolean('is_sample_data').notNull().default(false),
  ratingAvg: doublePrecision('rating_avg').notNull().default(0),
  reviewCount: integer('review_count').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow(),
});

export const services = pgTable('services', {
  id: serial('id').primaryKey(),
  businessId: integer('business_id')
    .references(() => businesses.id, { onDelete: 'cascade' })
    .notNull(),
  titleEn: text('title_en').notNull(),
  titleKn: text('title_kn').notNull(),
  descriptionEn: text('description_en').notNull(),
  priceInr: integer('price_inr').notNull(),
  unitLabel: text('unit_label').notNull(),
  available: boolean('available').notNull().default(true),
});

export const bookings = pgTable('bookings', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id)
    .notNull(),
  businessId: integer('business_id')
    .references(() => businesses.id, { onDelete: 'cascade' })
    .notNull(),
  serviceId: integer('service_id').references(() => services.id),
  guestName: text('guest_name').notNull(),
  guestPhone: text('guest_phone').notNull(),
  visitDate: text('visit_date').notNull(),
  guestsCount: integer('guests_count').notNull().default(2),
  totalEstimatedInr: integer('total_estimated_inr').notNull().default(0),
  notes: text('notes').notNull().default(''),
  status: text('status').notNull().default('pending'), // 'pending' | 'accepted' | 'rejected' | 'cancelled'
  ownerReply: text('owner_reply').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow(),
});

export const enquiries = pgTable('enquiries', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id),
  businessId: integer('business_id')
    .references(() => businesses.id, { onDelete: 'cascade' })
    .notNull(),
  senderName: text('sender_name').notNull(),
  senderPhone: text('sender_phone').notNull(),
  message: text('message').notNull(),
  preferredDate: text('preferred_date').notNull().default(''),
  status: text('status').notNull().default('open'), // 'open' | 'replied' | 'closed'
  ownerReply: text('owner_reply').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow(),
});

export const reviews = pgTable('reviews', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id)
    .notNull(),
  businessId: integer('business_id')
    .references(() => businesses.id, { onDelete: 'cascade' })
    .notNull(),
  authorName: text('author_name').notNull(),
  rating: integer('rating').notNull(),
  comment: text('comment').notNull(),
  isSampleData: boolean('is_sample_data').notNull().default(false),
  moderationStatus: text('moderation_status').notNull().default('approved'), // 'approved' | 'flagged' | 'removed'
  createdAt: timestamp('created_at').defaultNow(),
});

export const favourites = pgTable('favourites', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id)
    .notNull(),
  destinationId: integer('destination_id').references(() => destinations.id, {
    onDelete: 'cascade',
  }),
  businessId: integer('business_id').references(() => businesses.id, {
    onDelete: 'cascade',
  }),
  createdAt: timestamp('created_at').defaultNow(),
});

export const usersRelations = relations(users, ({ many }) => ({
  businesses: many(businesses),
  bookings: many(bookings),
  enquiries: many(enquiries),
  reviews: many(reviews),
  favourites: many(favourites),
}));

export const categoriesRelations = relations(categories, ({ many }) => ({
  businesses: many(businesses),
}));

export const destinationsRelations = relations(destinations, ({ many }) => ({
  businesses: many(businesses),
  favourites: many(favourites),
}));

export const businessesRelations = relations(businesses, ({ one, many }) => ({
  owner: one(users, {
    fields: [businesses.ownerUserId],
    references: [users.id],
  }),
  category: one(categories, {
    fields: [businesses.categoryId],
    references: [categories.id],
  }),
  destination: one(destinations, {
    fields: [businesses.destinationId],
    references: [destinations.id],
  }),
  services: many(services),
  bookings: many(bookings),
  enquiries: many(enquiries),
  reviews: many(reviews),
  favourites: many(favourites),
}));

export const servicesRelations = relations(services, ({ one }) => ({
  business: one(businesses, {
    fields: [services.businessId],
    references: [businesses.id],
  }),
}));

export const bookingsRelations = relations(bookings, ({ one }) => ({
  user: one(users, {
    fields: [bookings.userId],
    references: [users.id],
  }),
  business: one(businesses, {
    fields: [bookings.businessId],
    references: [businesses.id],
  }),
  service: one(services, {
    fields: [bookings.serviceId],
    references: [services.id],
  }),
}));

export const enquiriesRelations = relations(enquiries, ({ one }) => ({
  user: one(users, {
    fields: [enquiries.userId],
    references: [users.id],
  }),
  business: one(businesses, {
    fields: [enquiries.businessId],
    references: [businesses.id],
  }),
}));

export const reviewsRelations = relations(reviews, ({ one }) => ({
  user: one(users, {
    fields: [reviews.userId],
    references: [users.id],
  }),
  business: one(businesses, {
    fields: [reviews.businessId],
    references: [businesses.id],
  }),
}));

export const favouritesRelations = relations(favourites, ({ one }) => ({
  user: one(users, {
    fields: [favourites.userId],
    references: [users.id],
  }),
  destination: one(destinations, {
    fields: [favourites.destinationId],
    references: [destinations.id],
  }),
  business: one(businesses, {
    fields: [favourites.businessId],
    references: [businesses.id],
  }),
}));
