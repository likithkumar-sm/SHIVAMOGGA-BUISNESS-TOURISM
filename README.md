# Explore Shivamogga — Smart Local Tourism Business Portal

**Discover Local. Support Local. Experience More.**

A full-stack, bilingual (**English & Kannada**) local tourism business portal for **Shivamogga, Karnataka**, connecting travelers directly with small local homestays, family kitchens, heritage guides, transport providers, artisan cooperatives, and trekking operators — without intermediary commissions.

## Key Features

- **10 Signature Shivamogga Destinations**: Jog Falls, Agumbe, Sakrebailu Elephant Camp, Gajanur Dam, Kodachadri, Keladi, Ikkeri, Kundadri Hills, Tunga River, and Bhadra Wildlife Sanctuary with highlights, verified best times to visit, Google Maps navigation, and nearby local services.
- **Local Business Directory (6 Categories)**: Homestays & Lodges, Local Restaurants & Food Stalls, Tour Guides, Taxi & Transport Services, Handicrafts & Souvenir Shops, and Trekking & Adventure Activities.
- **Direct Contact & Zero-Commission Bookings**: Direct Call (`tel:`), WhatsApp (`wa.me`), Enquiry forms, and Booking Requests (no online payment gateway — payments settled directly with local hosts).
- **Interactive Google Maps & Smart Trip Planner**: Live map powered by `@vis.gl/react-google-maps` (`AdvancedMarkerElement`, `Pin`, `InfoWindow`) plus a route-ordered day-by-day itinerary generator with matched local businesses.
- **Role-Based Dashboards (RBAC)**:
  - **Tourist**: Save favourites, send booking/enquiry requests, track status, and submit reviews.
  - **Business Owner**: Register listings, upload business photos, manage services & pricing, toggle availability, respond to bookings/enquiries, and view analytics.
  - **Admin**: Verify & approve listings, feature businesses, moderate reviews, manage users, and add destinations or categories.
- **Bilingual Accessibility (English & ಕನ್ನಡ)**: Mobile-first controls with large touch targets and instant language switching.
- **Responsible Tourism & SDG Alignment**: Highlights eco-friendly stays, conservation guidelines, community livelihoods, and UN SDGs 8, 9, 10, 11, and 12.

## Technology Stack

- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Framer Motion (`motion`), Lucide React
- **Maps**: Google Maps Platform via `@vis.gl/react-google-maps`
- **Backend**: Node.js + Express (`server.ts`)
- **Database & ORM**: PostgreSQL (Cloud SQL) with Drizzle ORM (`drizzle-orm/node-postgres`)
- **Authentication**: Firebase Authentication (Google Sign-In) verified server-side via `firebase-admin`

## Database Schema

Defined in `src/db/schema.ts` across 9 relational tables:
- `users`
- `categories`
- `destinations`
- `businesses`
- `services`
- `bookings`
- `enquiries`
- `reviews`
- `favourites`

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure environment variables based on `.env.example` (do not commit `.env` files).
3. Push the Drizzle schema to PostgreSQL:
   ```bash
   npx drizzle-kit push --config=src/db/drizzle.config.ts
   ```
4. Start the full-stack server on port 3000:
   ```bash
   npm run dev
   ```
5. Build for production:
   ```bash
   npm run build
   npm start
   ```

## Sample Data Note

Initial demonstration listings and illustrative reviews are seeded cleanly with `isSampleData: true`, clearly marked **Sample Demo Data** in the UI, and use fictional placeholder phone numbers (`+91 90000 001xx`). User-registered businesses, reviews, enquiries, and bookings are stored live in PostgreSQL.

## Pushing to GitHub (`smart-local-tourism-shivamogga`)

```bash
git init
git add .
git commit -m "Initial commit: Smart Local Tourism Portal"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/smart-local-tourism-shivamogga.git
git push -u origin main
```
