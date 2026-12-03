import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Heart,
  MessageCircle,
  Phone,
  Search,
  Star,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { t } from '../i18n/translations.ts';
import { Business, Category, FavouriteItem, Language } from '../types.ts';
import { VisualSlot } from './VisualSlot.tsx';

interface BusinessDirectoryProps {
  lang: Language;
  categories: Category[];
  businesses: Business[];
  favourites: FavouriteItem[];
  externalFilter: { q: string; category: string; maxBudget: number };
  selectedBusinessFromParent: Business | null;
  onClearExternalSelected: () => void;
  onToggleFavouriteBusiness: (businessId: number) => void;
  onDataRefresh: () => void;
}

export const BusinessDirectory: React.FC<BusinessDirectoryProps> = ({
  lang,
  categories,
  businesses,
  favourites,
  externalFilter,
  selectedBusinessFromParent,
  onClearExternalSelected,
  onToggleFavouriteBusiness,
  onDataRefresh,
}) => {
  const { dbUser, signInWithGoogle, apiFetch } = useAuth();
  const [searchText, setSearchText] = useState(externalFilter.q);
  const [activeCategory, setActiveCategory] = useState(externalFilter.category);
  const [locationFilter, setLocationFilter] = useState('');
  const [minRating, setMinRating] = useState(0);
  const [maxBudget, setMaxBudget] = useState(externalFilter.maxBudget);

  const [detailBusiness, setDetailBusiness] = useState<Business | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [enquiryTarget, setEnquiryTarget] = useState<Business | null>(null);
  const [enquiryForm, setEnquiryForm] = useState({
    senderName: '',
    senderPhone: '',
    preferredDate: '',
    message: '',
  });
  const [enquiryMsg, setEnquiryMsg] = useState<string | null>(null);

  const [bookingTarget, setBookingTarget] = useState<Business | null>(null);
  const [bookingForm, setBookingForm] = useState({
    guestName: '',
    guestPhone: '',
    visitDate: '',
    guestsCount: 2,
    serviceId: '',
    notes: '',
  });
  const [bookingMsg, setBookingMsg] = useState<string | null>(null);

  const [reviewForm, setReviewForm] = useState({ rating: 5, comment: '' });
  const [reviewMsg, setReviewMsg] = useState<string | null>(null);

  useEffect(() => {
    setSearchText(externalFilter.q);
    setActiveCategory(externalFilter.category);
    setMaxBudget(externalFilter.maxBudget);
  }, [externalFilter]);

  useEffect(() => {
    if (selectedBusinessFromParent) {
      openBusinessDetails(selectedBusinessFromParent.id);
      onClearExternalSelected();
    }
  }, [selectedBusinessFromParent]);

  useEffect(() => {
    if (dbUser) {
      setEnquiryForm((f) => ({
        ...f,
        senderName: f.senderName || dbUser.name,
        senderPhone: f.senderPhone || dbUser.phone || '',
      }));
      setBookingForm((f) => ({
        ...f,
        guestName: f.guestName || dbUser.name,
        guestPhone: f.guestPhone || dbUser.phone || '',
      }));
    }
  }, [dbUser]);

  const openBusinessDetails = async (id: number) => {
    setDetailLoading(true);
    setReviewMsg(null);
    try {
      const res = await fetch(`/api/businesses/${id}`);
      if (res.ok) {
        const data = (await res.json()) as Business;
        setDetailBusiness(data);
      }
    } finally {
      setDetailLoading(false);
    }
  };

  const savedBizIds = new Set(
    favourites.filter((f) => f.businessId !== null).map((f) => f.businessId!)
  );

  const uniqueLocations = Array.from(new Set(businesses.map((b) => b.locationArea)));

  const filtered = businesses.filter((b) => {
    if (activeCategory && b.category?.slug !== activeCategory) return false;
    if (locationFilter && b.locationArea !== locationFilter) return false;
    if (minRating > 0 && b.ratingAvg < minRating) return false;
    if (maxBudget > 0 && b.pricePerUnitInr > maxBudget) return false;
    if (searchText.trim()) {
      const q = searchText.trim().toLowerCase();
      const hit =
        b.nameEn.toLowerCase().includes(q) ||
        b.nameKn.toLowerCase().includes(q) ||
        b.locationArea.toLowerCase().includes(q) ||
        b.descriptionEn.toLowerCase().includes(q);
      if (!hit) return false;
    }
    return true;
  });

  const handleEnquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!enquiryTarget) return;
    setEnquiryMsg(null);
    try {
      await apiFetch('/api/enquiries', {
        method: 'POST',
        body: JSON.stringify({
          businessId: enquiryTarget.id,
          ...enquiryForm,
        }),
      });
      setEnquiryMsg('Enquiry sent directly to the business owner.');
      setEnquiryForm((f) => ({ ...f, message: '', preferredDate: '' }));
      onDataRefresh();
    } catch (err) {
      setEnquiryMsg(err instanceof Error ? err.message : 'Unable to send enquiry.');
    }
  };

  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingTarget) return;
    if (!dbUser) {
      void signInWithGoogle();
      return;
    }
    setBookingMsg(null);
    try {
      await apiFetch('/api/bookings', {
        method: 'POST',
        body: JSON.stringify({
          businessId: bookingTarget.id,
          serviceId: bookingForm.serviceId ? Number(bookingForm.serviceId) : null,
          guestName: bookingForm.guestName,
          guestPhone: bookingForm.guestPhone,
          visitDate: bookingForm.visitDate,
          guestsCount: Number(bookingForm.guestsCount),
          notes: bookingForm.notes,
        }),
      });
      setBookingMsg('Booking request submitted! Track status in your Tourist Dashboard.');
      setBookingForm((f) => ({ ...f, notes: '', visitDate: '' }));
      onDataRefresh();
    } catch (err) {
      setBookingMsg(err instanceof Error ? err.message : 'Unable to submit booking.');
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detailBusiness) return;
    if (!dbUser) {
      void signInWithGoogle();
      return;
    }
    setReviewMsg(null);
    try {
      await apiFetch('/api/reviews', {
        method: 'POST',
        body: JSON.stringify({
          businessId: detailBusiness.id,
          rating: reviewForm.rating,
          comment: reviewForm.comment,
        }),
      });
      setReviewForm({ rating: 5, comment: '' });
      setReviewMsg('Thank you! Your review has been published.');
      await openBusinessDetails(detailBusiness.id);
      onDataRefresh();
    } catch (err) {
      setReviewMsg(err instanceof Error ? err.message : 'Unable to post review.');
    }
  };

  return (
    <section id="businesses" className="py-16 sm:py-20 bg-white border-b border-stone-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mb-8">
          <p className="text-xs font-semibold tracking-wide text-[#156142] mb-2">
            {lang === 'kn' ? 'ನೇರ ಸ್ಥಳೀಯ ವ್ಯಾಪಾರ ಸಂಪರ್ಕ' : 'Direct Local Partnerships'}
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#14281D] tracking-tight">
            {t(lang, 'businessesHeading')}
          </h2>
          <p className="mt-3 text-base text-[#4E5951] leading-relaxed">
            {t(lang, 'businessesSub')}
          </p>
          <p className="mt-2 text-xs text-stone-500">{t(lang, 'sampleDataNotice')}</p>
        </div>

        {/* Category Segmented Filter Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-[#FAF9F6] border border-stone-200 rounded-xl mb-5">
          <button
            type="button"
            onClick={() => setActiveCategory('')}
            className={`px-3.5 min-h-[38px] text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              activeCategory === ''
                ? 'bg-[#156142] text-white'
                : 'text-[#4E5951] hover:text-[#14281D] hover:bg-stone-100'
            }`}
          >
            {t(lang, 'filterAll')}
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveCategory(cat.slug)}
              className={`px-3.5 min-h-[38px] text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                activeCategory === cat.slug
                  ? 'bg-[#156142] text-white'
                  : 'text-[#4E5951] hover:text-[#14281D] hover:bg-stone-100'
              }`}
            >
              {lang === 'kn' ? cat.nameKn : cat.nameEn}
            </button>
          ))}
        </div>

        {/* Secondary Search & Filter Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-8">
          <div className="flex items-center gap-2 px-3 min-h-[44px] rounded-lg bg-[#FAF9F6] border border-stone-200">
            <Search className="w-4 h-4 text-stone-500 shrink-0" />
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder={t(lang, 'searchLocationPlaceholder')}
              aria-label="Filter businesses by name or description"
              className="w-full bg-transparent text-sm text-[#14281D] focus:outline-none"
            />
          </div>

          <select
            value={locationFilter}
            onChange={(e) => setLocationFilter(e.target.value)}
            aria-label="Filter by location area"
            className="min-h-[44px] px-3 rounded-lg bg-[#FAF9F6] border border-stone-200 text-sm text-[#14281D]"
          >
            <option value="">All Locations</option>
            {uniqueLocations.map((loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
            ))}
          </select>

          <select
            value={minRating}
            onChange={(e) => setMinRating(Number(e.target.value))}
            aria-label="Filter by minimum rating"
            className="min-h-[44px] px-3 rounded-lg bg-[#FAF9F6] border border-stone-200 text-sm text-[#14281D]"
          >
            <option value={0}>{t(lang, 'minRating')}: Any</option>
            <option value={4}>4.0+ Stars</option>
            <option value={4.5}>4.5+ Stars</option>
          </select>

          <select
            value={maxBudget}
            onChange={(e) => setMaxBudget(Number(e.target.value))}
            aria-label="Filter by max budget"
            className="min-h-[44px] px-3 rounded-lg bg-[#FAF9F6] border border-stone-200 text-sm text-[#14281D]"
          >
            <option value={0}>{t(lang, 'anyBudget')}</option>
            <option value={500}>{t(lang, 'budgetUnder500')}</option>
            <option value={1500}>{t(lang, 'budgetUnder1500')}</option>
            <option value={2500}>{t(lang, 'budgetUnder2500')}</option>
          </select>
        </div>

        {/* Directory Grid */}
        {filtered.length === 0 ? (
          <div className="p-10 rounded-xl border border-stone-200 bg-[#FAF9F6] text-center">
            <p className="text-base font-medium text-[#14281D]">
              No matching local businesses found.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchText('');
                setActiveCategory('');
                setLocationFilter('');
                setMinRating(0);
                setMaxBudget(0);
              }}
              className="mt-4 min-h-[40px] px-4 py-2 rounded-lg bg-[#156142] text-white text-xs font-semibold cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((biz) => {
              const isSaved = savedBizIds.has(biz.id);
              const name = lang === 'kn' ? biz.nameKn : biz.nameEn;
              const desc = lang === 'kn' ? biz.descriptionKn : biz.descriptionEn;
              const catName = lang === 'kn' ? biz.category?.nameKn : biz.category?.nameEn;

              return (
                <article
                  key={biz.id}
                  className="bg-[#FAF9F6] rounded-xl border border-stone-200 overflow-hidden flex flex-col hover:border-[#156142]/45 transition-colors"
                >
                  <div className="relative aspect-[4/3] overflow-hidden bg-stone-100">
                    <VisualSlot
                      imageUrl={biz.imageUrl}
                      alt={name}
                      theme={biz.artworkTheme}
                      title={name}
                      subtitle={biz.locationArea}
                      className="w-full h-full"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!dbUser) {
                          void signInWithGoogle();
                        } else {
                          onToggleFavouriteBusiness(biz.id);
                        }
                      }}
                      aria-label={isSaved ? 'Remove from saved businesses' : 'Save business'}
                      className="absolute top-3 right-3 w-10 h-10 rounded-full bg-white/90 hover:bg-white flex items-center justify-center shadow-xs cursor-pointer"
                    >
                      <Heart
                        className={`w-4 h-4 ${
                          isSaved ? 'fill-[#B6862C] text-[#B6862C]' : 'text-[#14281D]'
                        }`}
                      />
                    </button>
                  </div>

                  <div className="p-5 flex-1 flex flex-col">
                    {/* Clean unboxed metadata row */}
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#4E5951]">
                      <span>{catName || 'Local Service'}</span>
                      <span aria-hidden="true">·</span>
                      <span>{biz.locationArea}</span>
                      {biz.isSampleData && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#8B641E] font-medium">Sample Demo Data</span>
                        </>
                      )}
                    </div>

                    <h3 className="mt-1.5 font-display text-lg font-semibold text-[#14281D] leading-snug">
                      {name}
                    </h3>

                    <div className="mt-2 flex items-center gap-3 text-xs text-[#4E5951]">
                      <span className="inline-flex items-center gap-1 font-medium text-[#14281D]">
                        <Star className="w-3.5 h-3.5 fill-[#B6862C] text-[#B6862C]" />
                        <span className="tabular-nums">{biz.ratingAvg.toFixed(1)}</span>
                        <span className="text-stone-500 tabular-nums">({biz.reviewCount})</span>
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums font-medium text-[#156142]">
                        {biz.priceLabel}
                      </span>
                      {biz.verified && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 text-[#156142] font-medium">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Verified</span>
                          </span>
                        </>
                      )}
                    </div>

                    <p className="mt-2.5 text-sm text-[#4E5951] leading-relaxed line-clamp-2 flex-1">
                      {desc}
                    </p>

                    <p className="mt-2.5 text-xs text-stone-600">
                      <span className="font-semibold text-[#14281D]">
                        {biz.availabilityStatus}:
                      </span>{' '}
                      {biz.availabilityNote}
                    </p>

                    <div className="mt-4 pt-4 border-t border-stone-200/80 space-y-2">
                      <div className="grid grid-cols-2 gap-2">
                        <a
                          href={`tel:${biz.contactPhone.replace(/\s+/g, '')}`}
                          className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3 py-2 rounded-lg border border-stone-300 bg-white hover:bg-stone-50 text-xs font-semibold text-[#14281D] whitespace-nowrap"
                        >
                          <Phone className="w-3.5 h-3.5 text-[#156142]" />
                          <span>{t(lang, 'callNow')}</span>
                        </a>
                        <a
                          href={`https://wa.me/${biz.whatsappNumber}?text=${encodeURIComponent(
                            `Namaste! I found ${biz.nameEn} on Explore Shivamogga and would like to enquire.`
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3 py-2 rounded-lg border border-[#156142]/30 bg-[#156142]/10 hover:bg-[#156142]/15 text-xs font-semibold text-[#0F4C35] whitespace-nowrap"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>{t(lang, 'whatsapp')}</span>
                        </a>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => openBusinessDetails(biz.id)}
                          className="min-h-[42px] px-3 py-2 rounded-lg border border-stone-300 bg-white hover:bg-stone-50 text-xs font-semibold text-[#14281D] whitespace-nowrap cursor-pointer"
                        >
                          {t(lang, 'viewDetails')}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEnquiryMsg(null);
                            setEnquiryTarget(biz);
                          }}
                          className="min-h-[42px] px-3 py-2 rounded-lg bg-[#156142] hover:bg-[#0F4C35] text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
                        >
                          {t(lang, 'sendEnquiry')}
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Business Detail + Reviews + Booking Modal */}
      {(detailBusiness || detailLoading) && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-2xl border border-stone-200 max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="sticky top-0 z-10 bg-white/95 backdrop-blur-sm px-6 py-4 border-b border-stone-200 flex items-center justify-between gap-4">
              <div>
                <p className="text-xs text-[#4E5951]">
                  {detailBusiness?.locationArea}
                  {detailBusiness?.isSampleData ? ' · Sample Demo Listing' : ''}
                </p>
                <h3 className="font-display text-xl font-semibold text-[#14281D]">
                  {detailBusiness
                    ? lang === 'kn'
                      ? detailBusiness.nameKn
                      : detailBusiness.nameEn
                    : 'Loading...'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDetailBusiness(null)}
                aria-label="Close business modal"
                className="w-10 h-10 rounded-lg border border-stone-200 flex items-center justify-center hover:bg-stone-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {detailBusiness && (
              <div className="p-6 space-y-6">
                <div className="aspect-[16/9] rounded-xl overflow-hidden bg-stone-100">
                  <VisualSlot
                    imageUrl={detailBusiness.imageUrl}
                    alt={detailBusiness.nameEn}
                    theme={detailBusiness.artworkTheme}
                    title={detailBusiness.nameEn}
                    subtitle={detailBusiness.locationArea}
                    className="w-full h-full"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="text-sm text-[#4E5951]">
                    <span className="font-semibold text-[#14281D]">
                      {detailBusiness.contactPhone}
                    </span>{' '}
                    · {detailBusiness.availabilityStatus} · {detailBusiness.priceLabel}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setBookingMsg(null);
                        setBookingTarget(detailBusiness);
                      }}
                      className="min-h-[42px] px-4 py-2 rounded-lg bg-[#156142] hover:bg-[#0F4C35] text-white text-xs font-semibold cursor-pointer"
                    >
                      {t(lang, 'requestBooking')}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEnquiryMsg(null);
                        setEnquiryTarget(detailBusiness);
                      }}
                      className="min-h-[42px] px-4 py-2 rounded-lg border border-stone-300 text-[#14281D] text-xs font-semibold hover:bg-stone-50 cursor-pointer"
                    >
                      {t(lang, 'sendEnquiry')}
                    </button>
                  </div>
                </div>

                <p className="text-base text-[#2E3B33] leading-relaxed">
                  {lang === 'kn' ? detailBusiness.descriptionKn : detailBusiness.descriptionEn}
                </p>

                {/* Services & Rates */}
                {detailBusiness.services && detailBusiness.services.length > 0 && (
                  <div className="pt-4 border-t border-stone-200">
                    <h4 className="font-display text-lg font-semibold text-[#14281D] mb-3">
                      {lang === 'kn' ? 'ಸೇವೆಗಳು ಮತ್ತು ದರಗಳು' : 'Services & Transparent Pricing'}
                    </h4>
                    <div className="divide-y divide-stone-200 border border-stone-200 rounded-xl overflow-hidden">
                      {detailBusiness.services.map((svc) => (
                        <div
                          key={svc.id}
                          className="p-4 bg-[#FAF9F6] flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                        >
                          <div>
                            <p className="text-sm font-semibold text-[#14281D]">
                              {lang === 'kn' ? svc.titleKn : svc.titleEn}
                            </p>
                            <p className="text-xs text-[#4E5951] mt-0.5">{svc.descriptionEn}</p>
                          </div>
                          <div className="text-right shrink-0">
                            <span className="font-mono tabular-nums text-sm font-semibold text-[#156142]">
                              ₹{svc.priceInr}
                            </span>
                            <span className="text-xs text-[#4E5951] ml-1">{svc.unitLabel}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Reviews Section */}
                <div className="pt-4 border-t border-stone-200">
                  <h4 className="font-display text-lg font-semibold text-[#14281D] mb-3">
                    {lang === 'kn' ? 'ಪ್ರವಾಸಿಗರ ವಿಮರ್ಶೆಗಳು' : 'Ratings & Reviews'}
                  </h4>
                  <div className="space-y-3 mb-5">
                    {(detailBusiness.reviews || []).length === 0 ? (
                      <p className="text-sm text-[#4E5951]">No reviews yet. Be the first to review!</p>
                    ) : (
                      (detailBusiness.reviews || []).map((rev) => (
                        <div
                          key={rev.id}
                          className="p-4 rounded-xl border border-stone-200 bg-[#FAF9F6]"
                        >
                          <div className="flex items-center justify-between gap-2 text-xs text-[#4E5951]">
                            <span className="font-semibold text-[#14281D]">{rev.authorName}</span>
                            <span>
                              {'★'.repeat(rev.rating)}
                              {rev.isSampleData ? ' · Sample Demo Review' : ''}
                            </span>
                          </div>
                          <p className="mt-1.5 text-sm text-[#2E3B33]">{rev.comment}</p>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Submit Review Form */}
                  <form
                    onSubmit={handleReviewSubmit}
                    className="p-4 rounded-xl border border-stone-200 bg-white space-y-3"
                  >
                    <p className="text-sm font-semibold text-[#14281D]">
                      {dbUser
                        ? 'Submit Your Genuine Review'
                        : 'Sign in with Google to leave a review'}
                    </p>
                    <div className="flex items-center gap-3">
                      <label className="text-xs font-medium text-[#4E5951]">Rating:</label>
                      <select
                        value={reviewForm.rating}
                        onChange={(e) =>
                          setReviewForm((f) => ({ ...f, rating: Number(e.target.value) }))
                        }
                        className="min-h-[38px] px-3 rounded-lg border border-stone-300 text-sm"
                      >
                        {[5, 4, 3, 2, 1].map((n) => (
                          <option key={n} value={n}>
                            {n} Stars
                          </option>
                        ))}
                      </select>
                    </div>
                    <textarea
                      required
                      rows={2}
                      value={reviewForm.comment}
                      onChange={(e) => setReviewForm((f) => ({ ...f, comment: e.target.value }))}
                      placeholder="Share your honest experience with this local business..."
                      className="w-full p-3 rounded-lg border border-stone-300 text-sm"
                    />
                    {reviewMsg && <p className="text-xs font-medium text-[#156142]">{reviewMsg}</p>}
                    <button
                      type="submit"
                      className="min-h-[42px] px-4 py-2 rounded-lg bg-[#156142] text-white text-xs font-semibold cursor-pointer"
                    >
                      {dbUser ? 'Publish Review' : 'Sign In & Review'}
                    </button>
                  </form>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Send Enquiry Modal */}
      {enquiryTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-2xl border border-stone-200 max-w-md w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="text-xs text-[#4E5951]">{t(lang, 'sendEnquiry')}</p>
                <h3 className="font-display text-lg font-semibold text-[#14281D]">
                  {enquiryTarget.nameEn}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEnquiryTarget(null)}
                className="w-9 h-9 rounded-lg border border-stone-200 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleEnquirySubmit} className="space-y-3">
              <input
                type="text"
                required
                value={enquiryForm.senderName}
                onChange={(e) => setEnquiryForm((f) => ({ ...f, senderName: e.target.value }))}
                placeholder="Your Name"
                className="w-full min-h-[44px] px-3 rounded-lg border border-stone-300 text-sm"
              />
              <input
                type="tel"
                required
                value={enquiryForm.senderPhone}
                onChange={(e) => setEnquiryForm((f) => ({ ...f, senderPhone: e.target.value }))}
                placeholder="Phone / WhatsApp Number"
                className="w-full min-h-[44px] px-3 rounded-lg border border-stone-300 text-sm"
              />
              <input
                type="date"
                value={enquiryForm.preferredDate}
                onChange={(e) => setEnquiryForm((f) => ({ ...f, preferredDate: e.target.value }))}
                className="w-full min-h-[44px] px-3 rounded-lg border border-stone-300 text-sm"
              />
              <textarea
                required
                rows={3}
                value={enquiryForm.message}
                onChange={(e) => setEnquiryForm((f) => ({ ...f, message: e.target.value }))}
                placeholder="Ask about availability, transport pickup, meal preferences, or group rates..."
                className="w-full p-3 rounded-lg border border-stone-300 text-sm"
              />
              {enquiryMsg && <p className="text-xs font-medium text-[#156142]">{enquiryMsg}</p>}
              <button
                type="submit"
                className="w-full min-h-[44px] rounded-lg bg-[#156142] hover:bg-[#0F4C35] text-white text-sm font-semibold cursor-pointer"
              >
                {t(lang, 'sendEnquiry')}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Request Booking Modal (No Online Payment) */}
      {bookingTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-2xl border border-stone-200 max-w-md w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-3">
              <div>
                <p className="text-xs text-[#156142] font-semibold">{t(lang, 'requestBooking')}</p>
                <h3 className="font-display text-lg font-semibold text-[#14281D]">
                  {bookingTarget.nameEn}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setBookingTarget(null)}
                className="w-9 h-9 rounded-lg border border-stone-200 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[#4E5951] mb-4">{t(lang, 'noOnlinePaymentNote')}</p>

            <form onSubmit={handleBookingSubmit} className="space-y-3">
              <input
                type="text"
                required
                value={bookingForm.guestName}
                onChange={(e) => setBookingForm((f) => ({ ...f, guestName: e.target.value }))}
                placeholder="Guest Full Name"
                className="w-full min-h-[44px] px-3 rounded-lg border border-stone-300 text-sm"
              />
              <input
                type="tel"
                required
                value={bookingForm.guestPhone}
                onChange={(e) => setBookingForm((f) => ({ ...f, guestPhone: e.target.value }))}
                placeholder="Contact Number"
                className="w-full min-h-[44px] px-3 rounded-lg border border-stone-300 text-sm"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="date"
                  required
                  value={bookingForm.visitDate}
                  onChange={(e) => setBookingForm((f) => ({ ...f, visitDate: e.target.value }))}
                  className="w-full min-h-[44px] px-3 rounded-lg border border-stone-300 text-sm"
                />
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={bookingForm.guestsCount}
                  onChange={(e) =>
                    setBookingForm((f) => ({ ...f, guestsCount: Number(e.target.value) }))
                  }
                  placeholder="Guests"
                  className="w-full min-h-[44px] px-3 rounded-lg border border-stone-300 text-sm tabular-nums"
                />
              </div>
              {bookingTarget.services && bookingTarget.services.length > 0 && (
                <select
                  value={bookingForm.serviceId}
                  onChange={(e) => setBookingForm((f) => ({ ...f, serviceId: e.target.value }))}
                  className="w-full min-h-[44px] px-3 rounded-lg border border-stone-300 text-sm"
                >
                  <option value="">General Booking ({bookingTarget.priceLabel})</option>
                  {bookingTarget.services.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.titleEn} — ₹{s.priceInr} ({s.unitLabel})
                    </option>
                  ))}
                </select>
              )}
              <textarea
                rows={2}
                value={bookingForm.notes}
                onChange={(e) => setBookingForm((f) => ({ ...f, notes: e.target.value }))}
                placeholder="Special requests or arrival time..."
                className="w-full p-3 rounded-lg border border-stone-300 text-sm"
              />
              {bookingMsg && <p className="text-xs font-medium text-[#156142]">{bookingMsg}</p>}
              <button
                type="submit"
                className="w-full min-h-[44px] rounded-lg bg-[#156142] hover:bg-[#0F4C35] text-white text-sm font-semibold cursor-pointer"
              >
                {dbUser ? 'Submit Booking Request' : 'Sign In with Google to Book'}
              </button>
            </form>
          </div>
        </div>
      )}
    </section>
  );
};
