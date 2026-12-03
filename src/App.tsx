import React, { useCallback, useEffect, useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext.tsx';
import { Navbar } from './components/Navbar.tsx';
import { HeroSection } from './components/HeroSection.tsx';
import { DestinationsSection } from './components/DestinationsSection.tsx';
import { BusinessDirectory } from './components/BusinessDirectory.tsx';
import { InteractiveMap } from './components/InteractiveMapSection.tsx';
import { TripPlanner } from './components/TripPlanner.tsx';
import { CultureAndWhySection } from './components/CultureAndWhySection.tsx';
import { ResponsibleTourismSection } from './components/ResponsibleTourismSection.tsx';
import { DashboardsSection } from './components/DashboardsSection.tsx';
import { Footer } from './components/Footer.tsx';
import { t } from './i18n/translations.ts';
import { Business, Category, Destination, FavouriteItem, Language } from './types.ts';

function PortalShell() {
  const { dbUser, apiFetch, signInWithGoogle } = useAuth();
  const [lang, setLang] = useState<Language>('en');
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [favourites, setFavourites] = useState<FavouriteItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [directoryFilter, setDirectoryFilter] = useState({
    q: '',
    category: '',
    maxBudget: 0,
  });
  const [selectedBusiness, setSelectedBusiness] = useState<Business | null>(null);
  const [requestedDashboardTab, setRequestedDashboardTab] = useState<
    'tourist' | 'owner' | 'admin' | null
  >(null);

  useEffect(() => {
    const onQuotaExceeded = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  const loadCatalog = useCallback(async () => {
    setLoadError(null);
    try {
      const [destRes, catRes, bizRes] = await Promise.all([
        fetch('/api/destinations'),
        fetch('/api/categories'),
        fetch('/api/businesses'),
      ]);
      if (!destRes.ok || !catRes.ok || !bizRes.ok) {
        throw new Error('Failed to load Shivamogga portal data.');
      }
      const [destData, catData, bizData] = await Promise.all([
        destRes.json(),
        catRes.json(),
        bizRes.json(),
      ]);
      setDestinations(destData);
      setCategories(catData);
      setBusinesses(bizData);
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : 'Unable to connect to the tourism database.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const loadFavourites = useCallback(async () => {
    if (!dbUser) {
      setFavourites([]);
      return;
    }
    try {
      const favs = await apiFetch<FavouriteItem[]>('/api/favourites');
      setFavourites(favs);
    } catch {
      setFavourites([]);
    }
  }, [dbUser, apiFetch]);

  useEffect(() => {
    void loadCatalog();
  }, [loadCatalog]);

  useEffect(() => {
    void loadFavourites();
  }, [loadFavourites]);

  const handleToggleFavDestination = async (destinationId: number) => {
    await apiFetch('/api/favourites/toggle', {
      method: 'POST',
      body: JSON.stringify({ destinationId }),
    });
    await loadFavourites();
  };

  const handleToggleFavBusiness = async (businessId: number) => {
    await apiFetch('/api/favourites/toggle', {
      method: 'POST',
      body: JSON.stringify({ businessId }),
    });
    await loadFavourites();
  };

  const handleHeroSearch = (params: { q: string; category: string; maxBudget: number }) => {
    setDirectoryFilter(params);
    document.getElementById('businesses')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleRegisterBusinessClick = () => {
    setRequestedDashboardTab('owner');
    if (!dbUser) {
      void signInWithGoogle();
    }
    document.getElementById('dashboard')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-[#14281D]">
      {mapsQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      <Navbar lang={lang} setLang={setLang} />

      <main className="flex-1">
        <HeroSection
          lang={lang}
          setLang={setLang}
          categories={categories}
          onSearchSubmit={handleHeroSearch}
          onRegisterBusinessClick={handleRegisterBusinessClick}
        />

        {loadError && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
            <div className="p-4 rounded-xl bg-red-50 border border-red-200 flex items-center justify-between gap-4 text-sm text-red-800">
              <span>{loadError}</span>
              <button
                type="button"
                onClick={() => void loadCatalog()}
                className="px-3 py-1.5 rounded-lg bg-red-700 text-white text-xs font-semibold cursor-pointer"
              >
                Retry
              </button>
            </div>
          </div>
        )}

        {loading ? (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="h-80 rounded-xl bg-stone-200/70 animate-pulse" />
            ))}
          </div>
        ) : (
          <>
            <DestinationsSection
              lang={lang}
              destinations={destinations}
              favourites={favourites}
              onToggleFavouriteDestination={handleToggleFavDestination}
              onSelectBusiness={setSelectedBusiness}
            />

            <BusinessDirectory
              lang={lang}
              categories={categories}
              businesses={businesses}
              favourites={favourites}
              externalFilter={directoryFilter}
              selectedBusinessFromParent={selectedBusiness}
              onClearExternalSelected={() => setSelectedBusiness(null)}
              onToggleFavouriteBusiness={handleToggleFavBusiness}
              onDataRefresh={() => void loadCatalog()}
            />

            {/* Interactive Map + Smart Trip Planner */}
            <section
              id="map-planner"
              className="py-16 sm:py-20 bg-[#F3F1EC] border-b border-stone-200"
            >
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="max-w-3xl mb-10">
                  <p className="text-xs font-semibold tracking-wide text-[#156142] mb-2">
                    {lang === 'kn' ? 'ಪ್ರವಾಸ ಮಾರ್ಗ ಮತ್ತು ನಕ್ಷೆ' : 'Geospatial Discovery'}
                  </p>
                  <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#14281D] tracking-tight">
                    {t(lang, 'mapPlannerHeading')}
                  </h2>
                  <p className="mt-3 text-base text-[#4E5951] leading-relaxed">
                    {t(lang, 'mapPlannerSub')}
                  </p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                  <div className="lg:col-span-6">
                    <InteractiveMap
                      lang={lang}
                      destinations={destinations}
                      businesses={businesses}
                      onSelectBusiness={setSelectedBusiness}
                    />
                  </div>
                  <div className="lg:col-span-6">
                    <TripPlanner
                      lang={lang}
                      destinations={destinations}
                      onSelectBusiness={setSelectedBusiness}
                    />
                  </div>
                </div>
              </div>
            </section>

            <CultureAndWhySection
              lang={lang}
              onExploreCategory={(slug) => {
                setDirectoryFilter({ q: '', category: slug, maxBudget: 0 });
                document.getElementById('businesses')?.scrollIntoView({ behavior: 'smooth' });
              }}
            />

            <ResponsibleTourismSection lang={lang} />

            <DashboardsSection
              lang={lang}
              setLang={setLang}
              destinations={destinations}
              categories={categories}
              businesses={businesses}
              favourites={favourites}
              requestedTab={requestedDashboardTab}
              onDataRefresh={() => void loadCatalog()}
            />
          </>
        )}
      </main>

      <Footer lang={lang} setLang={setLang} />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <PortalShell />
    </AuthProvider>
  );
}
