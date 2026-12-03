import React, { useState } from 'react';
import { ArrowRight, Globe, Search } from 'lucide-react';
import { Category, Language } from '../types.ts';
import { t } from '../i18n/translations.ts';

interface HeroSectionProps {
  lang: Language;
  setLang: (l: Language) => void;
  categories: Category[];
  onSearchSubmit: (params: { q: string; category: string; maxBudget: number }) => void;
  onRegisterBusinessClick: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  lang,
  setLang,
  categories,
  onSearchSubmit,
  onRegisterBusinessClick,
}) => {
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [maxBudget, setMaxBudget] = useState(0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearchSubmit({ q: query, category: selectedCategory, maxBudget });
  };

  return (
    <section id="top" className="relative bg-[#0E2A1E] text-white">
      <div className="relative min-h-[600px] lg:min-h-[680px] flex items-center">
        <img
          src="/src/assets/images/hero_jog_falls_1796286839665.jpg"
          alt="Jog Falls cascading through lush Western Ghats cliffs in Shivamogga"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#0A1F16]/90 via-[#0E2A1E]/55 to-[#0E2A1E]/40"
          aria-hidden="true"
        />

        <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
          {/* Language & Regional Marker Bar inside Hero (never in Top Bar) */}
          <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
            <p className="text-xs sm:text-sm font-medium text-[#E8C882] tracking-wide">
              Shivamogga, Karnataka · {t(lang, 'tagline')}
            </p>
            <div
              className="inline-flex items-center gap-1 p-1 rounded-lg bg-black/35 backdrop-blur-md border border-white/15"
              role="group"
              aria-label="Language switcher"
            >
              <Globe className="w-3.5 h-3.5 text-[#E8C882] ml-2 mr-1" />
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-3 min-h-[34px] text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  lang === 'en'
                    ? 'bg-white text-[#14281D]'
                    : 'text-white/85 hover:text-white'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setLang('kn')}
                className={`px-3 min-h-[34px] text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  lang === 'kn'
                    ? 'bg-white text-[#14281D]'
                    : 'text-white/85 hover:text-white'
                }`}
              >
                ಕನ್ನಡ
              </button>
            </div>
          </div>

          <div className="max-w-3xl">
            <h1 className="font-display text-4xl sm:text-5xl lg:text-[58px] font-semibold leading-[1.08] tracking-tight text-white">
              {t(lang, 'heroTitle')}
            </h1>
            <p className="mt-5 text-base sm:text-lg text-white/90 leading-relaxed max-w-2xl">
              {t(lang, 'heroSubtitle')}
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <a
                href="#destinations"
                className="inline-flex items-center gap-2 min-h-[46px] px-6 py-3 rounded-lg bg-[#156142] hover:bg-[#1A7751] text-white text-sm font-semibold transition-colors whitespace-nowrap"
              >
                <span>{t(lang, 'exploreDestinations')}</span>
                <ArrowRight className="w-4 h-4" />
              </a>
              <button
                type="button"
                onClick={onRegisterBusinessClick}
                className="inline-flex items-center justify-center min-h-[46px] px-6 py-3 rounded-lg bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/30 text-white text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
              >
                {t(lang, 'registerBusiness')}
              </button>
            </div>
          </div>

          {/* Smart Destination & Business Search Bar */}
          <form
            onSubmit={handleSubmit}
            className="mt-10 bg-white text-[#14281D] rounded-xl p-3 sm:p-4 shadow-xl border border-stone-200/90 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3"
          >
            <div className="lg:col-span-5 flex items-center gap-2.5 px-3 min-h-[44px] rounded-lg bg-[#FAF9F6] border border-stone-200">
              <Search className="w-4 h-4 text-[#4E5951] shrink-0" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t(lang, 'searchLocationPlaceholder')}
                aria-label="Search destination or local business"
                className="w-full bg-transparent text-sm text-[#14281D] placeholder:text-stone-500 focus:outline-none"
              />
            </div>

            <div className="lg:col-span-3">
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                aria-label="Filter by category"
                className="w-full min-h-[44px] px-3 rounded-lg bg-[#FAF9F6] border border-stone-200 text-sm text-[#14281D] focus:outline-none focus:border-[#156142]"
              >
                <option value="">{t(lang, 'allCategories')}</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.slug}>
                    {lang === 'kn' ? c.nameKn : c.nameEn}
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-2">
              <select
                value={maxBudget}
                onChange={(e) => setMaxBudget(Number(e.target.value))}
                aria-label="Filter by budget"
                className="w-full min-h-[44px] px-3 rounded-lg bg-[#FAF9F6] border border-stone-200 text-sm text-[#14281D] focus:outline-none focus:border-[#156142]"
              >
                <option value={0}>{t(lang, 'anyBudget')}</option>
                <option value={500}>{t(lang, 'budgetUnder500')}</option>
                <option value={1500}>{t(lang, 'budgetUnder1500')}</option>
                <option value={2500}>{t(lang, 'budgetUnder2500')}</option>
              </select>
            </div>

            <div className="lg:col-span-2">
              <button
                type="submit"
                className="w-full min-h-[44px] px-5 py-2.5 rounded-lg bg-[#156142] hover:bg-[#0F4C35] text-white text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
              >
                {t(lang, 'searchNow')}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Full-width 4-column summary strip directly below Hero */}
      <div className="bg-[#123324] border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 grid grid-cols-2 lg:grid-cols-4 gap-6">
          <div>
            <p className="font-mono tabular-nums text-2xl font-semibold text-[#E8C882]">10</p>
            <p className="text-xs sm:text-sm text-white/80 mt-0.5">
              {lang === 'kn'
                ? 'ಶಿವಮೊಗ್ಗದ ಪ್ರಮುಖ ಪ್ರವಾಸಿ ತಾಣಗಳು'
                : 'Signature Shivamogga Destinations'}
            </p>
          </div>
          <div>
            <p className="font-mono tabular-nums text-2xl font-semibold text-[#E8C882]">0%</p>
            <p className="text-xs sm:text-sm text-white/80 mt-0.5">
              {lang === 'kn'
                ? 'ಮಧ್ಯವರ್ತಿ ಕಮಿಷನ್ ರಹಿತ ನೇರ ಸಂಪರ್ಕ'
                : 'Intermediary Booking Commission'}
            </p>
          </div>
          <div>
            <p className="font-mono tabular-nums text-2xl font-semibold text-[#E8C882]">6</p>
            <p className="text-xs sm:text-sm text-white/80 mt-0.5">
              {lang === 'kn'
                ? 'ಸ್ಥಳೀಯ ಉದ್ಯಮ ಸೇವಾ ವಿಭಾಗಗಳು'
                : 'Local Tourism Business Categories'}
            </p>
          </div>
          <div>
            <p className="font-mono tabular-nums text-2xl font-semibold text-[#E8C882]">EN / KN</p>
            <p className="text-xs sm:text-sm text-white/80 mt-0.5">
              {lang === 'kn'
                ? 'ಕನ್ನಡ ಮತ್ತು ಇಂಗ್ಲಿಷ್ ದ್ವಿಭಾಷಾ ವೇದಿಕೆ'
                : 'Bilingual Access for Local Hosts'}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
