import React from 'react';
import { t } from '../i18n/translations.ts';
import { Language } from '../types.ts';

interface FooterProps {
  lang: Language;
  setLang: (l: Language) => void;
}

export const Footer: React.FC<FooterProps> = ({ lang, setLang }) => {
  return (
    <footer className="bg-[#0B2017] text-white/80 border-t border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 md:grid-cols-12 gap-8">
        <div className="md:col-span-5 space-y-2.5">
          <p className="font-display text-xl font-semibold text-white">{t(lang, 'brand')}</p>
          <p className="text-xs text-[#E8C882]">{t(lang, 'tagline')}</p>
          <p className="text-xs text-white/70 leading-relaxed max-w-sm">
            Smart Local Tourism Business Portal · Shivamogga, Karnataka, India. Connecting
            travelers directly with Malnad homestays, local guides, transport, and rural artisans.
          </p>
        </div>

        <div className="md:col-span-3 space-y-2 text-xs">
          <p className="font-semibold text-white">Explore</p>
          <ul className="space-y-1.5">
            <li>
              <a href="#destinations" className="hover:text-white">
                {t(lang, 'navDestinations')}
              </a>
            </li>
            <li>
              <a href="#businesses" className="hover:text-white">
                {t(lang, 'navBusinesses')}
              </a>
            </li>
            <li>
              <a href="#map-planner" className="hover:text-white">
                {t(lang, 'navPlanner')}
              </a>
            </li>
            <li>
              <a href="#responsible" className="hover:text-white">
                {t(lang, 'navResponsible')}
              </a>
            </li>
          </ul>
        </div>

        <div className="md:col-span-4 space-y-3 text-xs">
          <p className="font-semibold text-white">Community Contact & Language</p>
          <p className="text-white/70">
            Shivamogga District Tourism Desk · contact@exploreshivamogga.demo
          </p>
          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => setLang('en')}
              className={`px-3 min-h-[34px] rounded-md text-xs font-semibold cursor-pointer ${
                lang === 'en' ? 'bg-white text-[#14281D]' : 'bg-white/10 text-white'
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => setLang('kn')}
              className={`px-3 min-h-[34px] rounded-md text-xs font-semibold cursor-pointer ${
                lang === 'kn' ? 'bg-white text-[#14281D]' : 'bg-white/10 text-white'
              }`}
            >
              ಕನ್ನಡ
            </button>
          </div>
        </div>
      </div>

      <div className="border-t border-white/10 py-4 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2 text-[11px] text-white/60">
        <span>© {new Date().getFullYear()} Explore Shivamogga · Smart Local Tourism Portal</span>
        <span>Demo directory listings are clearly labelled Sample Demo Data</span>
      </div>
    </footer>
  );
};
