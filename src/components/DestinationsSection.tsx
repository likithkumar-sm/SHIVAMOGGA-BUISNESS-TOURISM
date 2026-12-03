import React, { useEffect, useState } from 'react';
import { Calendar, Heart, MapPin, Navigation, Sparkles, X } from 'lucide-react';
import { motion } from 'motion/react';
import { useAuth } from '../context/AuthContext.tsx';
import { t } from '../i18n/translations.ts';
import { Business, Destination, FavouriteItem, Language } from '../types.ts';
import { VisualSlot } from './VisualSlot.tsx';

interface DestinationsSectionProps {
  lang: Language;
  destinations: Destination[];
  favourites: FavouriteItem[];
  onToggleFavouriteDestination: (destinationId: number) => void;
  onSelectBusiness: (biz: Business) => void;
}

export const DestinationsSection: React.FC<DestinationsSectionProps> = ({
  lang,
  destinations,
  favourites,
  onToggleFavouriteDestination,
  onSelectBusiness,
}) => {
  const { dbUser, signInWithGoogle } = useAuth();
  const [filterMode, setFilterMode] = useState<'all' | 'featured'>('all');
  const [activeSlug, setActiveSlug] = useState<string | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailData, setDetailData] = useState<{
    destination: Destination;
    nearbyBusinesses: Business[];
  } | null>(null);

  const visibleDestinations =
    filterMode === 'featured' ? destinations.filter((d) => d.featured) : destinations;

  const savedDestIds = new Set(
    favourites.filter((f) => f.destinationId !== null).map((f) => f.destinationId!)
  );

  useEffect(() => {
    if (!activeSlug) {
      setDetailData(null);
      return;
    }
    let cancelled = false;
    setDetailLoading(true);
    fetch(`/api/destinations/${encodeURIComponent(activeSlug)}`)
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('Failed'))))
      .then((data) => {
        if (!cancelled) setDetailData(data);
      })
      .catch(() => {
        if (!cancelled) setDetailData(null);
      })
      .finally(() => {
        if (!cancelled) setDetailLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeSlug]);

  const parseHighlights = (raw: string): string[] => {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  };

  const handleFavClick = (id: number) => {
    if (!dbUser) {
      void signInWithGoogle();
      return;
    }
    onToggleFavouriteDestination(id);
  };

  return (
    <section id="destinations" className="py-16 sm:py-20 bg-[#FAF9F6] border-b border-stone-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wide text-[#156142] mb-2">
              {lang === 'kn' ? 'ಶಿವಮೊಗ್ಗ ಜಿಲ್ಲೆಯ ಪ್ರವಾಸಿ ತಾಣಗಳು' : 'Shivamogga District Guide'}
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#14281D] tracking-tight">
              {t(lang, 'destinationsHeading')}
            </h2>
            <p className="mt-3 text-base text-[#4E5951] leading-relaxed">
              {t(lang, 'destinationsSub')}
            </p>
          </div>

          <div className="inline-flex items-center gap-1 p-1 bg-stone-200/70 rounded-lg self-start">
            <button
              type="button"
              onClick={() => setFilterMode('all')}
              className={`px-4 min-h-[38px] text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                filterMode === 'all'
                  ? 'bg-white text-[#14281D] shadow-xs'
                  : 'text-[#4E5951] hover:text-[#14281D]'
              }`}
            >
              {lang === 'kn' ? 'ಎಲ್ಲಾ 10 ತಾಣಗಳು' : 'All 10 Places'}
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('featured')}
              className={`px-4 min-h-[38px] text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                filterMode === 'featured'
                  ? 'bg-white text-[#14281D] shadow-xs'
                  : 'text-[#4E5951] hover:text-[#14281D]'
              }`}
            >
              {t(lang, 'featuredLabel')}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {visibleDestinations.map((dest, idx) => {
            const isSaved = savedDestIds.has(dest.id);
            const title = lang === 'kn' ? dest.nameKn : dest.nameEn;
            const tagline = lang === 'kn' ? dest.taglineKn : dest.taglineEn;

            return (
              <motion.article
                key={dest.id}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.25, delay: Math.min(idx * 0.03, 0.2) }}
                className="group bg-white rounded-xl border border-stone-200 overflow-hidden flex flex-col hover:border-[#156142]/45 transition-colors"
              >
                <div className="relative aspect-[4/3] overflow-hidden bg-stone-100">
                  <VisualSlot
                    imageUrl={dest.imageUrl}
                    alt={`${dest.nameEn} in ${dest.region}, Shivamogga`}
                    theme={dest.artworkTheme}
                    title={title}
                    subtitle={dest.region}
                    className="w-full h-full group-hover:scale-[1.03] transition-transform duration-300"
                  />
                  <button
                    type="button"
                    onClick={() => handleFavClick(dest.id)}
                    aria-label={isSaved ? `Remove ${dest.nameEn} from favourites` : `Save ${dest.nameEn}`}
                    className="absolute top-3 right-3 w-10 h-10 rounded-full bg-white/90 hover:bg-white flex items-center justify-center text-[#14281D] shadow-xs cursor-pointer transition-colors"
                  >
                    <Heart
                      className={`w-4 h-4 ${
                        isSaved ? 'fill-[#B6862C] text-[#B6862C]' : 'text-[#14281D]'
                      }`}
                    />
                  </button>
                </div>

                <div className="p-5 flex-1 flex flex-col">
                  {/* Unboxed quiet metadata line */}
                  <div className="flex items-center gap-2 text-xs text-[#4E5951] mb-1.5">
                    <span>{dest.region}</span>
                    {dest.featured && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#156142] font-semibold">
                          {t(lang, 'featuredLabel')}
                        </span>
                      </>
                    )}
                  </div>

                  <h3 className="font-display text-xl font-semibold text-[#14281D] leading-snug">
                    {title}
                  </h3>
                  <p className="mt-2 text-sm text-[#4E5951] leading-relaxed line-clamp-2 flex-1">
                    {tagline}
                  </p>

                  <div className="mt-5 pt-4 border-t border-stone-100 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => setActiveSlug(dest.slug)}
                      className="min-h-[40px] px-4 py-2 rounded-lg bg-[#156142] hover:bg-[#0F4C35] text-white text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
                    >
                      {t(lang, 'explorePlace')}
                    </button>
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${dest.lat},${dest.lng}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-2 text-xs font-medium text-[#156142] hover:underline underline-offset-4 whitespace-nowrap"
                    >
                      <Navigation className="w-3.5 h-3.5" />
                      <span>Maps</span>
                    </a>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>

      {/* Destination Detail Modal */}
      {activeSlug && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-2xl border border-stone-200 max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="sticky top-0 z-10 bg-white/95 backdrop-blur-sm px-6 py-4 border-b border-stone-200 flex items-center justify-between gap-4">
              <div>
                <p className="text-xs text-[#4E5951]">
                  {detailData?.destination.region || 'Shivamogga'}
                </p>
                <h3 className="font-display text-xl font-semibold text-[#14281D]">
                  {detailData
                    ? lang === 'kn'
                      ? detailData.destination.nameKn
                      : detailData.destination.nameEn
                    : 'Loading destination...'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveSlug(null)}
                aria-label="Close destination details"
                className="w-10 h-10 rounded-lg border border-stone-200 flex items-center justify-center hover:bg-stone-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {detailLoading && (
              <div className="p-8 space-y-4">
                <div className="h-56 bg-stone-100 rounded-xl animate-pulse" />
                <div className="h-4 bg-stone-100 rounded w-3/4 animate-pulse" />
                <div className="h-4 bg-stone-100 rounded w-1/2 animate-pulse" />
              </div>
            )}

            {!detailLoading && detailData && (
              <div className="p-6 space-y-6">
                <div className="aspect-[16/9] rounded-xl overflow-hidden bg-stone-100">
                  <VisualSlot
                    imageUrl={detailData.destination.imageUrl}
                    alt={detailData.destination.nameEn}
                    theme={detailData.destination.artworkTheme}
                    title={
                      lang === 'kn'
                        ? detailData.destination.nameKn
                        : detailData.destination.nameEn
                    }
                    subtitle={detailData.destination.region}
                    className="w-full h-full"
                  />
                </div>

                <p className="text-base text-[#2E3B33] leading-relaxed">
                  {lang === 'kn'
                    ? detailData.destination.descriptionKn
                    : detailData.destination.descriptionEn}
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                  <div className="p-4 rounded-xl bg-[#FAF9F6] border border-stone-200">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#156142] mb-2">
                      <Calendar className="w-4 h-4" />
                      <span>{t(lang, 'bestTime')}</span>
                    </div>
                    <p className="text-sm text-[#14281D]">
                      {lang === 'kn'
                        ? detailData.destination.bestTimeKn
                        : detailData.destination.bestTimeEn}
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-[#FAF9F6] border border-stone-200 flex flex-col justify-between">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#156142] mb-2">
                      <MapPin className="w-4 h-4" />
                      <span>Coordinates</span>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-mono tabular-nums text-xs text-[#4E5951]">
                        {detailData.destination.lat.toFixed(4)},{' '}
                        {detailData.destination.lng.toFixed(4)}
                      </span>
                      <a
                        href={`https://www.google.com/maps/dir/?api=1&destination=${detailData.destination.lat},${detailData.destination.lng}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#156142] hover:underline"
                      >
                        <Navigation className="w-3.5 h-3.5" />
                        <span>{t(lang, 'openInMaps')}</span>
                      </a>
                    </div>
                  </div>
                </div>

                <div>
                  <h4 className="text-sm font-semibold text-[#14281D] mb-2 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#B6862C]" />
                    <span>{lang === 'kn' ? 'ಪ್ರಮುಖ ಆಕರ್ಷಣೆಗಳು' : 'Highlights'}</span>
                  </h4>
                  <ul className="space-y-1.5 text-sm text-[#4E5951] list-disc pl-5">
                    {parseHighlights(
                      lang === 'kn'
                        ? detailData.destination.highlightsKn
                        : detailData.destination.highlightsEn
                    ).map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>

                <div className="pt-4 border-t border-stone-200">
                  <h4 className="font-display text-lg font-semibold text-[#14281D] mb-3">
                    {t(lang, 'nearbyLocal')}
                  </h4>
                  {detailData.nearbyBusinesses.length === 0 ? (
                    <p className="text-sm text-[#4E5951]">
                      No nearby listings found yet. Register a local business in this area from
                      the Business Owner dashboard.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {detailData.nearbyBusinesses.slice(0, 6).map((biz) => (
                        <div
                          key={biz.id}
                          className="p-3.5 rounded-xl border border-stone-200 bg-[#FAF9F6] flex flex-col justify-between gap-2"
                        >
                          <div>
                            <div className="text-xs text-[#4E5951]">
                              {lang === 'kn' ? biz.category?.nameKn : biz.category?.nameEn}
                              {typeof biz.distanceKm === 'number' && (
                                <> · {biz.distanceKm} km away</>
                              )}
                            </div>
                            <p className="font-semibold text-sm text-[#14281D] mt-0.5">
                              {lang === 'kn' ? biz.nameKn : biz.nameEn}
                            </p>
                            <p className="text-xs text-[#156142] font-mono tabular-nums mt-0.5">
                              {biz.priceLabel}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setActiveSlug(null);
                              onSelectBusiness(biz);
                            }}
                            className="self-start text-xs font-semibold text-[#156142] hover:underline cursor-pointer"
                          >
                            {t(lang, 'viewDetails')} →
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
