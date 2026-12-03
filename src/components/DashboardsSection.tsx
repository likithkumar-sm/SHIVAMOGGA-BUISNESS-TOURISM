import React, { useCallback, useEffect, useState } from 'react';
import {
  Check,
  ImagePlus,
  LogOut,
  Plus,
  Shield,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { t } from '../i18n/translations.ts';
import {
  BookingItem,
  Business,
  Category,
  DbUser,
  Destination,
  EnquiryItem,
  FavouriteItem,
  Language,
  ReviewItem,
  ServiceItem,
} from '../types.ts';

interface DashboardsSectionProps {
  lang: Language;
  setLang: (l: Language) => void;
  destinations: Destination[];
  categories: Category[];
  businesses: Business[];
  favourites: FavouriteItem[];
  requestedTab?: 'tourist' | 'owner' | 'admin' | null;
  onDataRefresh: () => void;
}

interface OwnerPayload {
  businesses: Business[];
  services: ServiceItem[];
  bookings: BookingItem[];
  enquiries: EnquiryItem[];
}

interface AdminPayload {
  stats: {
    usersCount: number;
    businessesCount: number;
    pendingApprovals: number;
    bookingsCount: number;
    enquiriesCount: number;
    reviewsCount: number;
  };
  users: DbUser[];
  businesses: Business[];
  bookings: BookingItem[];
  enquiries: EnquiryItem[];
  reviews: ReviewItem[];
  destinations: Destination[];
  categories: Category[];
}

async function resizeImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxW = 960;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('Canvas unavailable'));
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.onerror = () => reject(new Error('Invalid image file'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

export const DashboardsSection: React.FC<DashboardsSectionProps> = ({
  lang,
  setLang,
  destinations,
  categories,
  businesses,
  favourites,
  requestedTab,
  onDataRefresh,
}) => {
  const { dbUser, signInWithGoogle, logout, refreshProfile, apiFetch, authError } = useAuth();
  const [activeTab, setActiveTab] = useState<'tourist' | 'owner' | 'admin'>('tourist');
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  // Tourist state
  const [myBookings, setMyBookings] = useState<BookingItem[]>([]);
  const [myEnquiries, setMyEnquiries] = useState<EnquiryItem[]>([]);

  // Owner state
  const [ownerData, setOwnerData] = useState<OwnerPayload | null>(null);
  const [newBizForm, setNewBizForm] = useState({
    nameEn: '',
    nameKn: '',
    categoryId: '',
    destinationId: '',
    locationArea: '',
    descriptionEn: '',
    pricePerUnitInr: 1500,
    priceLabel: '₹1,500 / night',
    contactPhone: '',
    whatsappNumber: '',
    availabilityStatus: 'Available',
    availabilityNote: 'Open for direct enquiries',
    imageUrl: '',
    initialServiceTitle: '',
    initialServicePrice: 1500,
    initialServiceUnit: 'per night',
  });
  const [serviceForm, setServiceForm] = useState<{
    businessId: number | null;
    titleEn: string;
    priceInr: number;
    unitLabel: string;
  }>({ businessId: null, titleEn: '', priceInr: 500, unitLabel: 'per person' });

  // Admin state
  const [adminData, setAdminData] = useState<AdminPayload | null>(null);
  const [newDestForm, setNewDestForm] = useState({
    nameEn: '',
    nameKn: '',
    region: '',
    taglineEn: '',
    bestTimeEn: 'October to March',
    lat: 13.9299,
    lng: 75.5681,
  });
  const [newCatForm, setNewCatForm] = useState({ nameEn: '', nameKn: '', descriptionEn: '' });

  useEffect(() => {
    if (requestedTab) setActiveTab(requestedTab);
  }, [requestedTab]);

  useEffect(() => {
    if (categories.length > 0 && !newBizForm.categoryId) {
      setNewBizForm((f) => ({ ...f, categoryId: String(categories[0].id) }));
    }
  }, [categories, newBizForm.categoryId]);

  const loadRoleData = useCallback(async () => {
    if (!dbUser) return;
    try {
      const [bks, enqs] = await Promise.all([
        apiFetch<BookingItem[]>('/api/bookings/mine'),
        apiFetch<EnquiryItem[]>('/api/enquiries/mine'),
      ]);
      setMyBookings(bks);
      setMyEnquiries(enqs);

      if (dbUser.role === 'business_owner' || dbUser.role === 'admin' || activeTab === 'owner') {
        const own = await apiFetch<OwnerPayload>('/api/owner/businesses');
        setOwnerData(own);
      }

      if (dbUser.role === 'admin') {
        const adm = await apiFetch<AdminPayload>('/api/admin/overview');
        setAdminData(adm);
      }
    } catch (err) {
      console.error('Failed loading dashboard data:', err);
    }
  }, [dbUser, activeTab, apiFetch]);

  useEffect(() => {
    void loadRoleData();
  }, [loadRoleData]);

  const handlePhotoUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    businessIdToPatch?: number
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await resizeImageToDataUrl(file);
      if (businessIdToPatch) {
        await apiFetch(`/api/businesses/${businessIdToPatch}`, {
          method: 'PATCH',
          body: JSON.stringify({ imageUrl: dataUrl }),
        });
        setStatusBanner('Business photograph updated.');
        await loadRoleData();
        onDataRefresh();
      } else {
        setNewBizForm((f) => ({ ...f, imageUrl: dataUrl }));
      }
    } catch (err) {
      setStatusBanner(err instanceof Error ? err.message : 'Unable to process image.');
    }
  };

  const handleRegisterBusiness = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusBanner(null);
    try {
      await apiFetch('/api/businesses', {
        method: 'POST',
        body: JSON.stringify({
          ...newBizForm,
          categoryId: Number(newBizForm.categoryId),
          destinationId: newBizForm.destinationId ? Number(newBizForm.destinationId) : null,
          pricePerUnitInr: Number(newBizForm.pricePerUnitInr),
          initialServicePrice: Number(newBizForm.initialServicePrice),
        }),
      });
      setStatusBanner(
        dbUser?.role === 'admin'
          ? 'Business registered and published live.'
          : 'Business registered! Pending admin verification before public directory listing.'
      );
      setNewBizForm((f) => ({
        ...f,
        nameEn: '',
        nameKn: '',
        locationArea: '',
        descriptionEn: '',
        contactPhone: '',
        whatsappNumber: '',
        imageUrl: '',
        initialServiceTitle: '',
      }));
      await refreshProfile();
      await loadRoleData();
      onDataRefresh();
    } catch (err) {
      setStatusBanner(err instanceof Error ? err.message : 'Unable to register business.');
    }
  };

  const handleRoleSwitch = async (role: 'tourist' | 'business_owner') => {
    try {
      await apiFetch('/api/me', {
        method: 'PATCH',
        body: JSON.stringify({ role, preferredLanguage: lang }),
      });
      await refreshProfile();
      setStatusBanner(`Account role updated to ${role === 'business_owner' ? 'Business Owner' : 'Tourist'}.`);
    } catch (err) {
      setStatusBanner(err instanceof Error ? err.message : 'Could not update role.');
    }
  };

  const savedDests = destinations.filter((d) =>
    favourites.some((f) => f.destinationId === d.id)
  );
  const savedBusinesses = businesses.filter((b) =>
    favourites.some((f) => f.businessId === b.id)
  );

  return (
    <section id="dashboard" className="py-16 sm:py-20 bg-[#FAF9F6]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-semibold tracking-wide text-[#156142] mb-2">
              {lang === 'kn' ? 'ಬಳಕೆದಾರರು, ಉದ್ಯಮ ಮಾಲೀಕರು ಮತ್ತು ನಿರ್ವಾಹಕರು' : 'Role-Based Portal'}
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#14281D] tracking-tight">
              {t(lang, 'dashboardHeading')}
            </h2>
          </div>

          {dbUser && (
            <div className="flex flex-wrap items-center gap-3">
              <div className="text-right">
                <p className="text-sm font-semibold text-[#14281D]">{dbUser.name}</p>
                <p className="text-xs text-[#4E5951]">
                  {dbUser.email} · <span className="capitalize">{dbUser.role.replace('_', ' ')}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => void logout()}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-lg border border-stone-300 bg-white hover:bg-stone-50 text-xs font-semibold text-[#14281D] cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{t(lang, 'signOut')}</span>
              </button>
            </div>
          )}
        </div>

        {!dbUser ? (
          <div className="p-8 sm:p-10 rounded-2xl bg-white border border-stone-200 max-w-2xl">
            <h3 className="font-display text-2xl font-semibold text-[#14281D]">
              {t(lang, 'signInPromptTitle')}
            </h3>
            <p className="mt-2 text-sm text-[#4E5951] leading-relaxed">
              {t(lang, 'signInPromptDesc')}
            </p>
            {authError && <p className="mt-3 text-xs text-red-700 font-medium">{authError}</p>}
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              className="mt-6 min-h-[46px] px-6 py-3 rounded-lg bg-[#156142] hover:bg-[#0F4C35] text-white text-sm font-semibold cursor-pointer"
            >
              Continue with Google Sign-In
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Role Tabs + Language Sync */}
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="inline-flex items-center gap-1 p-1 bg-white border border-stone-200 rounded-xl">
                <button
                  type="button"
                  onClick={() => setActiveTab('tourist')}
                  className={`px-4 min-h-[40px] text-xs font-semibold rounded-lg cursor-pointer ${
                    activeTab === 'tourist'
                      ? 'bg-[#156142] text-white'
                      : 'text-[#4E5951] hover:text-[#14281D]'
                  }`}
                >
                  {t(lang, 'touristTab')}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('owner')}
                  className={`px-4 min-h-[40px] text-xs font-semibold rounded-lg cursor-pointer ${
                    activeTab === 'owner'
                      ? 'bg-[#156142] text-white'
                      : 'text-[#4E5951] hover:text-[#14281D]'
                  }`}
                >
                  {t(lang, 'ownerTab')}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('admin')}
                  className={`px-4 min-h-[40px] text-xs font-semibold rounded-lg cursor-pointer ${
                    activeTab === 'admin'
                      ? 'bg-[#156142] text-white'
                      : 'text-[#4E5951] hover:text-[#14281D]'
                  }`}
                >
                  {t(lang, 'adminTab')}
                </button>
              </div>

              {dbUser.role !== 'admin' && (
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-[#4E5951]">Active Account Type:</span>
                  <button
                    type="button"
                    onClick={() =>
                      handleRoleSwitch(
                        dbUser.role === 'business_owner' ? 'tourist' : 'business_owner'
                      )
                    }
                    className="min-h-[36px] px-3 py-1.5 rounded-lg border border-stone-300 bg-white font-semibold text-[#156142] hover:bg-stone-50 cursor-pointer"
                  >
                    Switch to{' '}
                    {dbUser.role === 'business_owner' ? 'Tourist' : 'Business Owner'}
                  </button>
                </div>
              )}
            </div>

            {statusBanner && (
              <div className="p-3.5 rounded-xl bg-[#156142]/10 border border-[#156142]/25 text-xs sm:text-sm font-medium text-[#0F4C35]">
                {statusBanner}
              </div>
            )}

            {/* A. TOURIST DASHBOARD */}
            {activeTab === 'tourist' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Saved Places */}
                <div className="lg:col-span-5 bg-white rounded-2xl border border-stone-200 p-6 space-y-4">
                  <h3 className="font-display text-xl font-semibold text-[#14281D]">
                    {lang === 'kn' ? 'ಉಳಿಸಿದ ನೆಚ್ಚಿನ ಸ್ಥಳಗಳು' : 'Saved Favourites'}
                  </h3>
                  {savedDests.length === 0 && savedBusinesses.length === 0 ? (
                    <p className="text-sm text-[#4E5951]">
                      Tap the heart icon on any Shivamogga destination or local business to save it
                      for your trip.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {savedDests.map((d) => (
                        <div
                          key={`sd-${d.id}`}
                          className="p-3 rounded-xl bg-[#FAF9F6] border border-stone-200 flex items-center justify-between"
                        >
                          <div>
                            <p className="text-xs text-[#156142] font-semibold">Destination</p>
                            <p className="text-sm font-semibold text-[#14281D]">
                              {lang === 'kn' ? d.nameKn : d.nameEn}
                            </p>
                          </div>
                          <span className="text-xs text-[#4E5951]">{d.region}</span>
                        </div>
                      ))}
                      {savedBusinesses.map((b) => (
                        <div
                          key={`sb-${b.id}`}
                          className="p-3 rounded-xl bg-[#FAF9F6] border border-stone-200 flex items-center justify-between"
                        >
                          <div>
                            <p className="text-xs text-[#B6862C] font-semibold">Local Business</p>
                            <p className="text-sm font-semibold text-[#14281D]">
                              {lang === 'kn' ? b.nameKn : b.nameEn}
                            </p>
                          </div>
                          <span className="text-xs font-mono tabular-nums text-[#156142]">
                            {b.priceLabel}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="pt-4 border-t border-stone-200">
                    <p className="text-xs font-semibold text-[#14281D] mb-2">
                      Language Preference
                    </p>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setLang('en')}
                        className={`px-3 min-h-[36px] text-xs font-semibold rounded-lg border cursor-pointer ${
                          lang === 'en'
                            ? 'bg-[#156142] text-white border-[#156142]'
                            : 'bg-[#FAF9F6] border-stone-200'
                        }`}
                      >
                        English
                      </button>
                      <button
                        type="button"
                        onClick={() => setLang('kn')}
                        className={`px-3 min-h-[36px] text-xs font-semibold rounded-lg border cursor-pointer ${
                          lang === 'kn'
                            ? 'bg-[#156142] text-white border-[#156142]'
                            : 'bg-[#FAF9F6] border-stone-200'
                        }`}
                      >
                        ಕನ್ನಡ
                      </button>
                    </div>
                  </div>
                </div>

                {/* Bookings & Enquiries */}
                <div className="lg:col-span-7 space-y-6">
                  <div className="bg-white rounded-2xl border border-stone-200 p-6">
                    <h3 className="font-display text-xl font-semibold text-[#14281D] mb-4">
                      {lang === 'kn' ? 'ನನ್ನ ಬುಕಿಂಗ್ ವಿನಂತಿಗಳು' : 'My Booking Requests'}
                    </h3>
                    {myBookings.length === 0 ? (
                      <p className="text-sm text-[#4E5951]">
                        No booking requests submitted yet. Open any local business card to request a
                        stay, cab, or guide.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {myBookings.map((bk) => (
                          <div
                            key={bk.id}
                            className="p-4 rounded-xl bg-[#FAF9F6] border border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                          >
                            <div>
                              <p className="text-xs text-[#4E5951]">
                                Date: <span className="font-mono tabular-nums">{bk.visitDate}</span> ·{' '}
                                {bk.guestsCount} Guests · Status:{' '}
                                <span className="font-semibold capitalize text-[#156142]">
                                  {bk.status}
                                </span>
                              </p>
                              <p className="text-sm font-semibold text-[#14281D] mt-0.5">
                                {bk.business?.nameEn || `Business #${bk.businessId}`}
                              </p>
                              {bk.ownerReply && (
                                <p className="text-xs text-[#156142] mt-1">
                                  Host reply: {bk.ownerReply}
                                </p>
                              )}
                            </div>
                            {bk.status === 'pending' && (
                              <button
                                type="button"
                                onClick={async () => {
                                  await apiFetch(`/api/bookings/${bk.id}/cancel`, {
                                    method: 'PATCH',
                                  });
                                  await loadRoleData();
                                }}
                                className="self-start min-h-[36px] px-3 py-1.5 rounded-lg border border-stone-300 bg-white text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
                              >
                                Cancel
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="bg-white rounded-2xl border border-stone-200 p-6">
                    <h3 className="font-display text-xl font-semibold text-[#14281D] mb-4">
                      {lang === 'kn' ? 'ಕಳುಹಿಸಿದ ವಿಚಾರಣೆಗಳು' : 'Sent Enquiries'}
                    </h3>
                    {myEnquiries.length === 0 ? (
                      <p className="text-sm text-[#4E5951]">No enquiries sent yet.</p>
                    ) : (
                      <div className="space-y-3">
                        {myEnquiries.map((enq) => (
                          <div
                            key={enq.id}
                            className="p-4 rounded-xl bg-[#FAF9F6] border border-stone-200"
                          >
                            <div className="flex items-center justify-between text-xs text-[#4E5951]">
                              <span className="font-semibold text-[#14281D]">
                                {enq.business?.nameEn || `Business #${enq.businessId}`}
                              </span>
                              <span className="capitalize font-semibold text-[#156142]">
                                {enq.status}
                              </span>
                            </div>
                            <p className="text-sm text-[#2E3B33] mt-1">{enq.message}</p>
                            {enq.ownerReply && (
                              <p className="text-xs text-[#0F4C35] mt-1.5 font-medium">
                                Reply: {enq.ownerReply}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* B. BUSINESS OWNER DASHBOARD */}
            {activeTab === 'owner' && (
              <div className="space-y-8">
                {/* Analytics strip */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <div className="p-4 rounded-xl bg-white border border-stone-200">
                    <p className="text-xs text-[#4E5951]">My Listings</p>
                    <p className="font-mono tabular-nums text-2xl font-semibold text-[#14281D] mt-1">
                      {ownerData?.businesses.length ?? 0}
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-white border border-stone-200">
                    <p className="text-xs text-[#4E5951]">Booking Requests</p>
                    <p className="font-mono tabular-nums text-2xl font-semibold text-[#156142] mt-1">
                      {ownerData?.bookings.length ?? 0}
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-white border border-stone-200">
                    <p className="text-xs text-[#4E5951]">Customer Enquiries</p>
                    <p className="font-mono tabular-nums text-2xl font-semibold text-[#14281D] mt-1">
                      {ownerData?.enquiries.length ?? 0}
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-white border border-stone-200">
                    <p className="text-xs text-[#4E5951]">Total Services</p>
                    <p className="font-mono tabular-nums text-2xl font-semibold text-[#B6862C] mt-1">
                      {ownerData?.services.length ?? 0}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  {/* Register Business Form */}
                  <form
                    onSubmit={handleRegisterBusiness}
                    className="lg:col-span-5 bg-white rounded-2xl border border-stone-200 p-6 space-y-3.5"
                  >
                    <h3 className="font-display text-xl font-semibold text-[#14281D]">
                      {lang === 'kn' ? 'ಹೊಸ ಸ್ಥಳೀಯ ಉದ್ಯಮ ನೋಂದಣಿ' : 'Register a Local Business'}
                    </h3>
                    <p className="text-xs text-[#4E5951]">
                      Simple form for homestays, eateries, local guides, cab drivers, and artisans.
                    </p>

                    <input
                      type="text"
                      required
                      value={newBizForm.nameEn}
                      onChange={(e) => setNewBizForm((f) => ({ ...f, nameEn: e.target.value }))}
                      placeholder="Business Name (English) *"
                      className="w-full min-h-[44px] px-3 rounded-lg border border-stone-300 text-sm"
                    />
                    <input
                      type="text"
                      value={newBizForm.nameKn}
                      onChange={(e) => setNewBizForm((f) => ({ ...f, nameKn: e.target.value }))}
                      placeholder="ಉದ್ಯಮದ ಹೆಸರು (ಕನ್ನಡದಲ್ಲಿ - ಐಚ್ಛಿಕ)"
                      className="w-full min-h-[44px] px-3 rounded-lg border border-stone-300 text-sm"
                    />

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <select
                        value={newBizForm.categoryId}
                        onChange={(e) =>
                          setNewBizForm((f) => ({ ...f, categoryId: e.target.value }))
                        }
                        className="w-full min-h-[44px] px-3 rounded-lg border border-stone-300 text-sm"
                      >
                        {categories.map((c) => (
                          <option key={c.id} value={c.id}>
                            {lang === 'kn' ? c.nameKn : c.nameEn}
                          </option>
                        ))}
                      </select>

                      <select
                        value={newBizForm.destinationId}
                        onChange={(e) =>
                          setNewBizForm((f) => ({ ...f, destinationId: e.target.value }))
                        }
                        className="w-full min-h-[44px] px-3 rounded-lg border border-stone-300 text-sm"
                      >
                        <option value="">Nearest Destination (Optional)</option>
                        {destinations.map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.nameEn}
                          </option>
                        ))}
                      </select>
                    </div>

                    <input
                      type="text"
                      required
                      value={newBizForm.locationArea}
                      onChange={(e) =>
                        setNewBizForm((f) => ({ ...f, locationArea: e.target.value }))
                      }
                      placeholder="Village / Town / Area (e.g., Thirthahalli, Sagara) *"
                      className="w-full min-h-[44px] px-3 rounded-lg border border-stone-300 text-sm"
                    />

                    <div className="grid grid-cols-2 gap-3">
                      <input
                        type="number"
                        required
                        min={0}
                        value={newBizForm.pricePerUnitInr}
                        onChange={(e) =>
                          setNewBizForm((f) => ({
                            ...f,
                            pricePerUnitInr: Number(e.target.value),
                            priceLabel: `₹${Number(e.target.value)}`,
                          }))
                        }
                        placeholder="Starting Price (INR) *"
                        className="w-full min-h-[44px] px-3 rounded-lg border border-stone-300 text-sm tabular-nums"
                      />
                      <input
                        type="text"
                        required
                        value={newBizForm.priceLabel}
                        onChange={(e) =>
                          setNewBizForm((f) => ({ ...f, priceLabel: e.target.value }))
                        }
                        placeholder="Price Label (e.g., ₹1,800 / night)"
                        className="w-full min-h-[44px] px-3 rounded-lg border border-stone-300 text-sm"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <input
                        type="tel"
                        required
                        value={newBizForm.contactPhone}
                        onChange={(e) =>
                          setNewBizForm((f) => ({ ...f, contactPhone: e.target.value }))
                        }
                        placeholder="Contact Phone *"
                        className="w-full min-h-[44px] px-3 rounded-lg border border-stone-300 text-sm"
                      />
                      <input
                        type="tel"
                        value={newBizForm.whatsappNumber}
                        onChange={(e) =>
                          setNewBizForm((f) => ({ ...f, whatsappNumber: e.target.value }))
                        }
                        placeholder="WhatsApp (with 91)"
                        className="w-full min-h-[44px] px-3 rounded-lg border border-stone-300 text-sm"
                      />
                    </div>

                    <textarea
                      required
                      rows={3}
                      value={newBizForm.descriptionEn}
                      onChange={(e) =>
                        setNewBizForm((f) => ({ ...f, descriptionEn: e.target.value }))
                      }
                      placeholder="Describe your homestay, food menu, guide experience, or vehicle service..."
                      className="w-full p-3 rounded-lg border border-stone-300 text-sm"
                    />

                    {/* Photo upload from device */}
                    <div className="p-3 rounded-lg border border-dashed border-stone-300 bg-[#FAF9F6]">
                      <label className="flex items-center gap-2 text-xs font-semibold text-[#156142] cursor-pointer">
                        <ImagePlus className="w-4 h-4" />
                        <span>
                          {newBizForm.imageUrl
                            ? 'Photo Ready (Click to Replace)'
                            : 'Upload Business Photograph'}
                        </span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={(e) => void handlePhotoUpload(e)}
                          className="hidden"
                        />
                      </label>
                    </div>

                    <button
                      type="submit"
                      className="w-full min-h-[46px] rounded-lg bg-[#156142] hover:bg-[#0F4C35] text-white text-sm font-semibold cursor-pointer"
                    >
                      Submit Business Listing
                    </button>
                  </form>

                  {/* Manage Own Businesses, Services, Bookings & Enquiries */}
                  <div className="lg:col-span-7 space-y-6">
                    <div className="bg-white rounded-2xl border border-stone-200 p-6 space-y-4">
                      <h3 className="font-display text-xl font-semibold text-[#14281D]">
                        My Business Profiles & Availability
                      </h3>
                      {(!ownerData || ownerData.businesses.length === 0) ? (
                        <p className="text-sm text-[#4E5951]">
                          You have not registered a business yet. Fill out the form on the left to
                          publish your listing.
                        </p>
                      ) : (
                        <div className="space-y-4">
                          {ownerData.businesses.map((biz) => {
                            const bizSvcs = ownerData.services.filter(
                              (s) => s.businessId === biz.id
                            );
                            return (
                              <div
                                key={biz.id}
                                className="p-4 rounded-xl bg-[#FAF9F6] border border-stone-200 space-y-3"
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div>
                                    <p className="text-xs text-[#4E5951]">
                                      Approval:{' '}
                                      <span className="font-semibold capitalize text-[#156142]">
                                        {biz.approvalStatus}
                                      </span>{' '}
                                      · {biz.locationArea}
                                    </p>
                                    <p className="font-semibold text-base text-[#14281D]">
                                      {biz.nameEn}
                                    </p>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <select
                                      value={biz.availabilityStatus}
                                      onChange={async (e) => {
                                        await apiFetch(`/api/businesses/${biz.id}`, {
                                          method: 'PATCH',
                                          body: JSON.stringify({
                                            availabilityStatus: e.target.value,
                                          }),
                                        });
                                        await loadRoleData();
                                        onDataRefresh();
                                      }}
                                      className="min-h-[36px] px-2.5 rounded-lg border border-stone-300 bg-white text-xs font-semibold"
                                    >
                                      <option value="Available">Available</option>
                                      <option value="Limited">Limited</option>
                                      <option value="Closed">Closed</option>
                                    </select>
                                    <label className="min-h-[36px] px-2.5 rounded-lg border border-stone-300 bg-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer">
                                      <ImagePlus className="w-3.5 h-3.5" />
                                      <span>Photo</span>
                                      <input
                                        type="file"
                                        accept="image/jpeg,image/png,image/webp"
                                        onChange={(e) => void handlePhotoUpload(e, biz.id)}
                                        className="hidden"
                                      />
                                    </label>
                                  </div>
                                </div>

                                {/* Services list */}
                                <div className="pt-2 border-t border-stone-200 space-y-2">
                                  <p className="text-xs font-semibold text-[#14281D]">
                                    Services & Pricing
                                  </p>
                                  {bizSvcs.map((svc) => (
                                    <div
                                      key={svc.id}
                                      className="flex items-center justify-between text-xs bg-white px-3 py-2 rounded-lg border border-stone-200"
                                    >
                                      <span>
                                        {svc.titleEn} —{' '}
                                        <span className="font-mono tabular-nums font-semibold">
                                          ₹{svc.priceInr}
                                        </span>{' '}
                                        ({svc.unitLabel})
                                      </span>
                                      <button
                                        type="button"
                                        onClick={async () => {
                                          await apiFetch(`/api/services/${svc.id}`, {
                                            method: 'DELETE',
                                          });
                                          await loadRoleData();
                                        }}
                                        aria-label="Remove service"
                                        className="text-red-700 hover:text-red-900 cursor-pointer"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  ))}

                                  {serviceForm.businessId === biz.id ? (
                                    <div className="flex flex-wrap gap-2 pt-1">
                                      <input
                                        type="text"
                                        value={serviceForm.titleEn}
                                        onChange={(e) =>
                                          setServiceForm((s) => ({ ...s, titleEn: e.target.value }))
                                        }
                                        placeholder="Service title"
                                        className="flex-1 min-w-[140px] min-h-[36px] px-2.5 rounded-lg border border-stone-300 bg-white text-xs"
                                      />
                                      <input
                                        type="number"
                                        value={serviceForm.priceInr}
                                        onChange={(e) =>
                                          setServiceForm((s) => ({
                                            ...s,
                                            priceInr: Number(e.target.value),
                                          }))
                                        }
                                        placeholder="₹ Price"
                                        className="w-24 min-h-[36px] px-2.5 rounded-lg border border-stone-300 bg-white text-xs"
                                      />
                                      <button
                                        type="button"
                                        onClick={async () => {
                                          await apiFetch(`/api/businesses/${biz.id}/services`, {
                                            method: 'POST',
                                            body: JSON.stringify(serviceForm),
                                          });
                                          setServiceForm({
                                            businessId: null,
                                            titleEn: '',
                                            priceInr: 500,
                                            unitLabel: 'per person',
                                          });
                                          await loadRoleData();
                                        }}
                                        className="min-h-[36px] px-3 rounded-lg bg-[#156142] text-white text-xs font-semibold cursor-pointer"
                                      >
                                        Save
                                      </button>
                                    </div>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setServiceForm({
                                          businessId: biz.id,
                                          titleEn: '',
                                          priceInr: 500,
                                          unitLabel: 'per booking',
                                        })
                                      }
                                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#156142] hover:underline cursor-pointer"
                                    >
                                      <Plus className="w-3.5 h-3.5" />
                                      <span>Add Service & Price</span>
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Incoming Booking Requests & Enquiries */}
                    <div className="bg-white rounded-2xl border border-stone-200 p-6 space-y-4">
                      <h3 className="font-display text-xl font-semibold text-[#14281D]">
                        Incoming Booking Requests & Enquiries
                      </h3>
                      {(ownerData?.bookings || []).map((bk) => (
                        <div
                          key={bk.id}
                          className="p-3.5 rounded-xl bg-[#FAF9F6] border border-stone-200 flex flex-wrap items-center justify-between gap-3"
                        >
                          <div className="text-xs">
                            <p className="font-semibold text-sm text-[#14281D]">
                              {bk.guestName} ({bk.guestPhone})
                            </p>
                            <p className="text-[#4E5951]">
                              Visit: {bk.visitDate} · {bk.guestsCount} Guests · Status:{' '}
                              <span className="font-semibold capitalize">{bk.status}</span>
                            </p>
                          </div>
                          {bk.status === 'pending' && (
                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={async () => {
                                  await apiFetch(`/api/owner/bookings/${bk.id}`, {
                                    method: 'PATCH',
                                    body: JSON.stringify({
                                      status: 'accepted',
                                      ownerReply: 'Confirmed by host. Looking forward to welcoming you.',
                                    }),
                                  });
                                  await loadRoleData();
                                }}
                                className="inline-flex items-center gap-1 min-h-[36px] px-3 rounded-lg bg-[#156142] text-white text-xs font-semibold cursor-pointer"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>Accept</span>
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  await apiFetch(`/api/owner/bookings/${bk.id}`, {
                                    method: 'PATCH',
                                    body: JSON.stringify({
                                      status: 'rejected',
                                      ownerReply: 'Dates unavailable. Please enquire for alternate dates.',
                                    }),
                                  });
                                  await loadRoleData();
                                }}
                                className="inline-flex items-center gap-1 min-h-[36px] px-3 rounded-lg border border-stone-300 bg-white text-red-700 text-xs font-semibold cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                                <span>Reject</span>
                              </button>
                            </div>
                          )}
                        </div>
                      ))}

                      {(ownerData?.enquiries || []).map((enq) => (
                        <div
                          key={enq.id}
                          className="p-3.5 rounded-xl bg-[#FAF9F6] border border-stone-200 space-y-2"
                        >
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold text-[#14281D]">
                              Enquiry: {enq.senderName} ({enq.senderPhone})
                            </span>
                            <span className="capitalize font-semibold text-[#156142]">
                              {enq.status}
                            </span>
                          </div>
                          <p className="text-xs text-[#4E5951]">{enq.message}</p>
                          {enq.status === 'open' && (
                            <button
                              type="button"
                              onClick={async () => {
                                await apiFetch(`/api/owner/enquiries/${enq.id}`, {
                                  method: 'PATCH',
                                  body: JSON.stringify({
                                    status: 'replied',
                                    ownerReply: 'Thank you for your enquiry. Please call or WhatsApp us to finalize.',
                                  }),
                                });
                                await loadRoleData();
                              }}
                              className="min-h-[34px] px-3 rounded-lg bg-[#156142] text-white text-xs font-semibold cursor-pointer"
                            >
                              Mark Replied
                            </button>
                          )}
                        </div>
                      ))}

                      {(ownerData?.bookings.length ?? 0) === 0 &&
                        (ownerData?.enquiries.length ?? 0) === 0 && (
                          <p className="text-sm text-[#4E5951]">
                            No incoming bookings or enquiries for your listings yet.
                          </p>
                        )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* C. ADMIN DASHBOARD */}
            {activeTab === 'admin' && (
              <>
                {dbUser.role !== 'admin' ? (
                  <div className="p-8 rounded-2xl bg-white border border-stone-200 flex items-start gap-4">
                    <Shield className="w-6 h-6 text-[#156142] shrink-0 mt-0.5" />
                    <div>
                      <h3 className="font-display text-xl font-semibold text-[#14281D]">
                        Administrator Access Required
                      </h3>
                      <p className="mt-1 text-sm text-[#4E5951]">
                        Your signed-in account ({dbUser.email}) currently has{' '}
                        <span className="font-semibold">{dbUser.role}</span> permissions. Admin
                        moderation routes are protected server-side and restricted to authorized
                        administrators.
                      </p>
                    </div>
                  </div>
                ) : adminData ? (
                  <div className="space-y-8">
                    {/* Stats */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
                      {[
                        { label: 'Users', val: adminData.stats.usersCount },
                        { label: 'Businesses', val: adminData.stats.businessesCount },
                        { label: 'Pending Review', val: adminData.stats.pendingApprovals },
                        { label: 'Bookings', val: adminData.stats.bookingsCount },
                        { label: 'Enquiries', val: adminData.stats.enquiriesCount },
                        { label: 'Reviews', val: adminData.stats.reviewsCount },
                      ].map((s) => (
                        <div key={s.label} className="p-4 rounded-xl bg-white border border-stone-200">
                          <p className="text-xs text-[#4E5951]">{s.label}</p>
                          <p className="font-mono tabular-nums text-2xl font-semibold text-[#14281D] mt-1">
                            {s.val}
                          </p>
                        </div>
                      ))}
                    </div>

                    {/* Business Approvals & Featuring */}
                    <div className="bg-white rounded-2xl border border-stone-200 p-6">
                      <h3 className="font-display text-xl font-semibold text-[#14281D] mb-4">
                        Verify, Approve & Feature Businesses
                      </h3>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="border-b border-stone-200 text-[#4E5951]">
                            <tr>
                              <th className="py-2.5 pr-4">Business</th>
                              <th className="py-2.5 pr-4">Location</th>
                              <th className="py-2.5 pr-4">Status</th>
                              <th className="py-2.5 pr-4">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-stone-100">
                            {adminData.businesses.map((b) => (
                              <tr key={b.id}>
                                <td className="py-3 pr-4 font-semibold text-[#14281D]">
                                  {b.nameEn}
                                  {b.isSampleData && (
                                    <span className="ml-2 font-normal text-[#8B641E]">
                                      (Sample)
                                    </span>
                                  )}
                                </td>
                                <td className="py-3 pr-4 text-[#4E5951]">{b.locationArea}</td>
                                <td className="py-3 pr-4 capitalize font-medium text-[#156142]">
                                  {b.approvalStatus} · {b.verified ? 'Verified' : 'Unverified'}
                                </td>
                                <td className="py-3 pr-4 flex flex-wrap gap-2">
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      await apiFetch(`/api/admin/businesses/${b.id}`, {
                                        method: 'PATCH',
                                        body: JSON.stringify({
                                          approvalStatus: 'approved',
                                          verified: true,
                                        }),
                                      });
                                      await loadRoleData();
                                      onDataRefresh();
                                    }}
                                    className="px-2.5 py-1 rounded bg-[#156142] text-white font-semibold cursor-pointer"
                                  >
                                    Approve
                                  </button>
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      await apiFetch(`/api/admin/businesses/${b.id}`, {
                                        method: 'PATCH',
                                        body: JSON.stringify({
                                          approvalStatus: 'rejected',
                                        }),
                                      });
                                      await loadRoleData();
                                      onDataRefresh();
                                    }}
                                    className="px-2.5 py-1 rounded border border-stone-300 text-red-700 font-semibold cursor-pointer"
                                  >
                                    Reject
                                  </button>
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      await apiFetch(`/api/admin/businesses/${b.id}`, {
                                        method: 'PATCH',
                                        body: JSON.stringify({ featured: !b.featured }),
                                      });
                                      await loadRoleData();
                                      onDataRefresh();
                                    }}
                                    className="px-2.5 py-1 rounded border border-stone-300 text-[#14281D] font-semibold cursor-pointer"
                                  >
                                    {b.featured ? 'Unfeature' : 'Feature'}
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Review Moderation & User Roles */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <div className="bg-white rounded-2xl border border-stone-200 p-6 space-y-3">
                        <h3 className="font-display text-lg font-semibold text-[#14281D]">
                          Moderate Reviews
                        </h3>
                        <div className="space-y-2.5 max-h-72 overflow-y-auto">
                          {adminData.reviews.map((rev) => (
                            <div
                              key={rev.id}
                              className="p-3 rounded-xl bg-[#FAF9F6] border border-stone-200 text-xs space-y-1.5"
                            >
                              <div className="flex justify-between font-semibold">
                                <span>
                                  {rev.authorName} ({rev.rating}★)
                                </span>
                                <span className="capitalize text-[#156142]">
                                  {rev.moderationStatus}
                                </span>
                              </div>
                              <p className="text-[#4E5951]">{rev.comment}</p>
                              <div className="flex gap-2 pt-1">
                                {(['approved', 'flagged', 'removed'] as const).map((st) => (
                                  <button
                                    key={st}
                                    type="button"
                                    onClick={async () => {
                                      await apiFetch(`/api/admin/reviews/${rev.id}`, {
                                        method: 'PATCH',
                                        body: JSON.stringify({ moderationStatus: st }),
                                      });
                                      await loadRoleData();
                                      onDataRefresh();
                                    }}
                                    className="px-2.5 py-1 rounded border border-stone-300 bg-white capitalize font-medium cursor-pointer"
                                  >
                                    {st}
                                  </button>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="bg-white rounded-2xl border border-stone-200 p-6 space-y-3">
                        <h3 className="font-display text-lg font-semibold text-[#14281D]">
                          Manage Users
                        </h3>
                        <div className="space-y-2 max-h-72 overflow-y-auto">
                          {adminData.users.map((u) => (
                            <div
                              key={u.id}
                              className="p-3 rounded-xl bg-[#FAF9F6] border border-stone-200 flex items-center justify-between gap-2 text-xs"
                            >
                              <div>
                                <p className="font-semibold text-[#14281D]">{u.name}</p>
                                <p className="text-[#4E5951]">{u.email}</p>
                              </div>
                              <select
                                value={u.role}
                                onChange={async (e) => {
                                  await apiFetch(`/api/admin/users/${u.id}`, {
                                    method: 'PATCH',
                                    body: JSON.stringify({ role: e.target.value }),
                                  });
                                  await loadRoleData();
                                }}
                                className="min-h-[34px] px-2 rounded border border-stone-300 bg-white font-semibold"
                              >
                                <option value="tourist">Tourist</option>
                                <option value="business_owner">Business Owner</option>
                                <option value="admin">Admin</option>
                              </select>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Add Destination & Category */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <form
                        onSubmit={async (e) => {
                          e.preventDefault();
                          await apiFetch('/api/admin/destinations', {
                            method: 'POST',
                            body: JSON.stringify(newDestForm),
                          });
                          setNewDestForm({
                            nameEn: '',
                            nameKn: '',
                            region: '',
                            taglineEn: '',
                            bestTimeEn: 'October to March',
                            lat: 13.9299,
                            lng: 75.5681,
                          });
                          await loadRoleData();
                          onDataRefresh();
                        }}
                        className="bg-white rounded-2xl border border-stone-200 p-6 space-y-3"
                      >
                        <h3 className="font-display text-lg font-semibold text-[#14281D]">
                          Add Tourist Destination
                        </h3>
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="text"
                            required
                            value={newDestForm.nameEn}
                            onChange={(e) =>
                              setNewDestForm((f) => ({ ...f, nameEn: e.target.value }))
                            }
                            placeholder="Destination Name (EN)"
                            className="min-h-[40px] px-3 rounded-lg border border-stone-300 text-xs"
                          />
                          <input
                            type="text"
                            value={newDestForm.nameKn}
                            onChange={(e) =>
                              setNewDestForm((f) => ({ ...f, nameKn: e.target.value }))
                            }
                            placeholder="ತಾಣದ ಹೆಸರು (KN)"
                            className="min-h-[40px] px-3 rounded-lg border border-stone-300 text-xs"
                          />
                        </div>
                        <input
                          type="text"
                          required
                          value={newDestForm.region}
                          onChange={(e) =>
                            setNewDestForm((f) => ({ ...f, region: e.target.value }))
                          }
                          placeholder="Taluk / Region"
                          className="w-full min-h-[40px] px-3 rounded-lg border border-stone-300 text-xs"
                        />
                        <input
                          type="text"
                          required
                          value={newDestForm.taglineEn}
                          onChange={(e) =>
                            setNewDestForm((f) => ({ ...f, taglineEn: e.target.value }))
                          }
                          placeholder="Short highlight description"
                          className="w-full min-h-[40px] px-3 rounded-lg border border-stone-300 text-xs"
                        />
                        <button
                          type="submit"
                          className="min-h-[40px] px-4 rounded-lg bg-[#156142] text-white text-xs font-semibold cursor-pointer"
                        >
                          Add Destination
                        </button>
                      </form>

                      <form
                        onSubmit={async (e) => {
                          e.preventDefault();
                          await apiFetch('/api/admin/categories', {
                            method: 'POST',
                            body: JSON.stringify(newCatForm),
                          });
                          setNewCatForm({ nameEn: '', nameKn: '', descriptionEn: '' });
                          await loadRoleData();
                          onDataRefresh();
                        }}
                        className="bg-white rounded-2xl border border-stone-200 p-6 space-y-3"
                      >
                        <h3 className="font-display text-lg font-semibold text-[#14281D]">
                          Add Business Category
                        </h3>
                        <input
                          type="text"
                          required
                          value={newCatForm.nameEn}
                          onChange={(e) =>
                            setNewCatForm((f) => ({ ...f, nameEn: e.target.value }))
                          }
                          placeholder="Category Name (EN)"
                          className="w-full min-h-[40px] px-3 rounded-lg border border-stone-300 text-xs"
                        />
                        <input
                          type="text"
                          value={newCatForm.nameKn}
                          onChange={(e) =>
                            setNewCatForm((f) => ({ ...f, nameKn: e.target.value }))
                          }
                          placeholder="ವಿಭಾಗದ ಹೆಸರು (KN)"
                          className="w-full min-h-[40px] px-3 rounded-lg border border-stone-300 text-xs"
                        />
                        <input
                          type="text"
                          required
                          value={newCatForm.descriptionEn}
                          onChange={(e) =>
                            setNewCatForm((f) => ({ ...f, descriptionEn: e.target.value }))
                          }
                          placeholder="Short description"
                          className="w-full min-h-[40px] px-3 rounded-lg border border-stone-300 text-xs"
                        />
                        <button
                          type="submit"
                          className="min-h-[40px] px-4 rounded-lg bg-[#156142] text-white text-xs font-semibold cursor-pointer"
                        >
                          Add Category
                        </button>
                      </form>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-[#4E5951]">Loading admin overview...</p>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </section>
  );
};
