import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { t } from '../i18n/translations.ts';
import { Language } from '../types.ts';

interface NavbarProps {
  lang: Language;
  setLang: (l: Language) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ lang, setLang }) => {
  const { dbUser, signInWithGoogle } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { href: '#destinations', label: t(lang, 'navDestinations') },
    { href: '#businesses', label: t(lang, 'navBusinesses') },
    { href: '#map-planner', label: t(lang, 'navPlanner') },
    { href: '#responsible', label: t(lang, 'navResponsible') },
    { href: '#dashboard', label: t(lang, 'navDashboard') },
  ];

  const handlePrimaryClick = () => {
    if (dbUser) {
      document.getElementById('dashboard')?.scrollIntoView({ behavior: 'smooth' });
    } else {
      void signInWithGoogle();
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FAF9F6]/90 backdrop-blur-md border-b border-stone-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <a
          href="#top"
          className="font-display text-lg sm:text-xl font-semibold tracking-tight text-[#14281D] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#156142]"
        >
          {t(lang, 'brand')}
        </a>

        {/* Zone 2: 5 concise single-line nav links */}
        <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-[#44544A]">
          {navItems.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="hover:text-[#0F4C35] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 py-1"
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handlePrimaryClick}
            className="hidden sm:inline-flex items-center justify-center min-h-[40px] px-4 py-2 text-sm font-semibold text-white bg-[#156142] hover:bg-[#0F4C35] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#156142]"
          >
            {dbUser ? dbUser.name.split(' ')[0] : t(lang, 'signIn')}
          </button>

          <button
            type="button"
            aria-label="Toggle navigation menu"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="lg:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg border border-stone-300 text-[#14281D] hover:bg-stone-100 cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="lg:hidden bg-[#FAF9F6] border-t border-stone-200 px-4 py-4 space-y-2">
          {navItems.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className="flex items-center min-h-[44px] px-3 rounded-lg text-base font-medium text-[#14281D] hover:bg-stone-100"
            >
              {item.label}
            </a>
          ))}
          <div className="pt-2 border-t border-stone-200 flex items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 bg-stone-100 rounded-lg">
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-3 min-h-[38px] text-xs font-semibold rounded-md cursor-pointer ${
                  lang === 'en' ? 'bg-white text-[#14281D] shadow-xs' : 'text-stone-600'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setLang('kn')}
                className={`px-3 min-h-[38px] text-xs font-semibold rounded-md cursor-pointer ${
                  lang === 'kn' ? 'bg-white text-[#14281D] shadow-xs' : 'text-stone-600'
                }`}
              >
                ಕನ್ನಡ
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                handlePrimaryClick();
              }}
              className="min-h-[44px] px-4 py-2 text-sm font-semibold text-white bg-[#156142] rounded-lg"
            >
              {dbUser ? dbUser.name.split(' ')[0] : t(lang, 'signIn')}
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
