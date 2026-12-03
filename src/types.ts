export type Language = 'en' | 'kn';

export interface DbUser {
  id: number;
  uid: string;
  email: string;
  name: string;
  role: 'tourist' | 'business_owner' | 'admin' | string;
  preferredLanguage: string;
  phone: string | null;
}

export interface Category {
  id: number;
  slug: string;
  nameEn: string;
  nameKn: string;
  descriptionEn: string;
  descriptionKn: string;
  iconKey: string;
}

export interface Destination {
  id: number;
  slug: string;
  nameEn: string;
  nameKn: string;
  region: string;
  taglineEn: string;
  taglineKn: string;
  descriptionEn: string;
  descriptionKn: string;
  highlightsEn: string;
  highlightsKn: string;
  bestTimeEn: string;
  bestTimeKn: string;
  lat: number;
  lng: number;
  imageUrl: string;
  artworkTheme: string;
  featured: boolean;
}

export interface ServiceItem {
  id: number;
  businessId: number;
  titleEn: string;
  titleKn: string;
  descriptionEn: string;
  priceInr: number;
  unitLabel: string;
  available: boolean;
}

export interface ReviewItem {
  id: number;
  userId: number;
  businessId: number;
  authorName: string;
  rating: number;
  comment: string;
  isSampleData: boolean;
  moderationStatus: string;
  createdAt: string;
}

export interface Business {
  id: number;
  ownerUserId: number | null;
  categoryId: number;
  destinationId: number | null;
  nameEn: string;
  nameKn: string;
  locationArea: string;
  descriptionEn: string;
  descriptionKn: string;
  priceLabel: string;
  pricePerUnitInr: number;
  contactPhone: string;
  whatsappNumber: string;
  availabilityStatus: string;
  availabilityNote: string;
  imageUrl: string;
  artworkTheme: string;
  lat: number;
  lng: number;
  verified: boolean;
  approvalStatus: string;
  featured: boolean;
  isSampleData: boolean;
  ratingAvg: number;
  reviewCount: number;
  category?: Category | null;
  destination?: Destination | null;
  services?: ServiceItem[];
  reviews?: ReviewItem[];
  distanceKm?: number;
}

export interface BookingItem {
  id: number;
  userId: number;
  businessId: number;
  serviceId: number | null;
  guestName: string;
  guestPhone: string;
  visitDate: string;
  guestsCount: number;
  totalEstimatedInr: number;
  notes: string;
  status: string;
  ownerReply: string;
  createdAt: string;
  business?: Business | null;
}

export interface EnquiryItem {
  id: number;
  userId: number | null;
  businessId: number;
  senderName: string;
  senderPhone: string;
  message: string;
  preferredDate: string;
  status: string;
  ownerReply: string;
  createdAt: string;
  business?: Business | null;
}

export interface FavouriteItem {
  id: number;
  userId: number;
  destinationId: number | null;
  businessId: number | null;
}

export interface ItineraryResponse {
  days: {
    dayNumber: number;
    titleEn: string;
    titleKn: string;
    paceNote: string;
    stops: {
      destination: Destination;
      timeWindow: string;
      suggestedBusinesses: Business[];
    }[];
    recommendedStay: Business | null;
  }[];
  orderedDestinations: Destination[];
  totalEstimatedInr: number;
  googleMapsRouteUrl: string;
}
