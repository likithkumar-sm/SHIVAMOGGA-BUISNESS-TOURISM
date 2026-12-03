import React, { useState } from 'react';
import { Calendar, Navigation, Route } from 'lucide-react';
import { t } from '../i18n/translations.ts';
import { Business, Destination, ItineraryResponse, Language } from '../types.ts';

interface TripPlannerProps {
  lang: Language;
  destinations: Destination[];
  onSelectBusiness: (biz: Business) => void;
}

export const TripPlanner: React.FC<TripPlannerProps> = ({
  lang,
  destinations,
  onSelectBusiness,
}) => {
  const [selectedIds, setSelectedIds] = useState<number[]>(() =>
    destinations.slice(0, 3).map((d) => d.id)
  );
  const [days, setDays] = useState(2);
  const [pace, setPace] = useState<'relaxed' | 'balanced' | 'adventurous'>('balanced');
  const [budgetTier, setBudgetTier] = useState<'budget' | 'standard' | 'comfort'>('standard');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [itinerary, setItinerary] = useState<ItineraryResponse | null>(null);

  const toggleDest = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    const idsToSend =
      selectedIds.length > 0 ? selectedIds : destinations.slice(0, 3).map((d) => d.id);
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/trip-planner', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          destinationIds: idsToSend,
          days,
          pace,
          budgetTier,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not build itinerary.');
      setItinerary(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate itinerary.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-stone-200 p-6 flex flex-col justify-between">
      <div>
        <div className="flex items-center gap-2 text-xs font-semibold text-[#156142] mb-1">
          <Route className="w-4 h-4" />
          <span>{lang === 'kn' ? 'ಸ್ಮಾರ್ಟ್ ಪ್ರವಾಸ ಯೋಜಕ' : 'Route-Ordered Trip Builder'}</span>
        </div>
        <h3 className="font-display text-xl font-semibold text-[#14281D]">
          {lang === 'kn'
            ? 'ನಿಮ್ಮ ಶಿವಮೊಗ್ಗ ದಿನವಾರು ಪ್ರವಾಸವನ್ನು ರಚಿಸಿ'
            : 'Build Your Shivamogga Itinerary'}
        </h3>

        <form onSubmit={handleGenerate} className="mt-5 space-y-4">
          <div>
            <p className="text-xs font-semibold text-[#14281D] mb-2">
              {t(lang, 'plannerSelectPlaces')}
            </p>
            <div className="flex flex-wrap gap-2">
              {destinations.map((d) => {
                const active = selectedIds.includes(d.id);
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => toggleDest(d.id)}
                    className={`px-3 min-h-[36px] text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#156142] border-[#156142] text-white'
                        : 'bg-[#FAF9F6] border-stone-200 text-[#4E5951] hover:border-[#156142]/40'
                    }`}
                  >
                    {lang === 'kn' ? d.nameKn : d.nameEn}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#4E5951] mb-1">
                {t(lang, 'plannerDays')}
              </label>
              <select
                value={days}
                onChange={(e) => setDays(Number(e.target.value))}
                className="w-full min-h-[42px] px-3 rounded-lg bg-[#FAF9F6] border border-stone-200 text-sm"
              >
                {[1, 2, 3, 4, 5].map((n) => (
                  <option key={n} value={n}>
                    {n} {n === 1 ? 'Day' : 'Days'}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4E5951] mb-1">
                {t(lang, 'plannerPace')}
              </label>
              <select
                value={pace}
                onChange={(e) =>
                  setPace(e.target.value as 'relaxed' | 'balanced' | 'adventurous')
                }
                className="w-full min-h-[42px] px-3 rounded-lg bg-[#FAF9F6] border border-stone-200 text-sm"
              >
                <option value="relaxed">Relaxed</option>
                <option value="balanced">Balanced</option>
                <option value="adventurous">Adventurous</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4E5951] mb-1">
                {t(lang, 'plannerBudget')}
              </label>
              <select
                value={budgetTier}
                onChange={(e) =>
                  setBudgetTier(e.target.value as 'budget' | 'standard' | 'comfort')
                }
                className="w-full min-h-[42px] px-3 rounded-lg bg-[#FAF9F6] border border-stone-200 text-sm"
              >
                <option value="budget">Budget (&lt; ₹1,500/stay)</option>
                <option value="standard">Standard (&lt; ₹2,800/stay)</option>
                <option value="comfort">Comfort (All stays)</option>
              </select>
            </div>
          </div>

          {error && <p className="text-xs text-red-700 font-medium">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full min-h-[44px] px-5 py-2.5 rounded-lg bg-[#156142] hover:bg-[#0F4C35] disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            {loading ? 'Generating Route...' : t(lang, 'generateItinerary')}
          </button>
        </form>
      </div>

      {itinerary && (
        <div className="mt-6 pt-5 border-t border-stone-200 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs text-[#4E5951]">Estimated Stay + Local Travel</p>
              <p className="font-mono tabular-nums text-lg font-semibold text-[#156142]">
                ~₹{itinerary.totalEstimatedInr.toLocaleString('en-IN')}
              </p>
            </div>
            <a
              href={itinerary.googleMapsRouteUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-2 rounded-lg border border-[#156142]/30 bg-[#156142]/10 text-xs font-semibold text-[#0F4C35] hover:bg-[#156142]/15"
            >
              <Navigation className="w-3.5 h-3.5" />
              <span>Open Full Route in Maps</span>
            </a>
          </div>

          <div className="space-y-3 max-h-[320px] overflow-y-auto pr-1">
            {itinerary.days.map((day) => (
              <div
                key={day.dayNumber}
                className="p-4 rounded-xl bg-[#FAF9F6] border border-stone-200 space-y-2.5"
              >
                <div className="flex items-center gap-2 text-sm font-semibold text-[#14281D]">
                  <Calendar className="w-4 h-4 text-[#156142] shrink-0" />
                  <span>{lang === 'kn' ? day.titleKn : day.titleEn}</span>
                </div>
                <p className="text-xs text-[#4E5951]">{day.paceNote}</p>

                {day.stops.map((stop) => (
                  <div
                    key={stop.destination.id}
                    className="pl-3 border-t border-stone-200/80 pt-2 space-y-1.5"
                  >
                    <p className="text-xs font-semibold text-[#14281D]">
                      <span className="font-mono tabular-nums text-[#156142] mr-2">
                        {stop.timeWindow}
                      </span>
                      {lang === 'kn' ? stop.destination.nameKn : stop.destination.nameEn}
                    </p>
                    {stop.suggestedBusinesses.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {stop.suggestedBusinesses.map((biz) => (
                          <button
                            key={biz.id}
                            type="button"
                            onClick={() => onSelectBusiness(biz)}
                            className="text-xs text-[#0F4C35] underline underline-offset-2 hover:text-[#156142] cursor-pointer"
                          >
                            {lang === 'kn' ? biz.nameKn : biz.nameEn} ({biz.priceLabel})
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
