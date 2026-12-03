import React, { useCallback, useState } from 'react';
import {
  AdvancedMarker,
  APIProvider,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
} from '@vis.gl/react-google-maps';
import { MapPin, Navigation } from 'lucide-react';
import { Business, Destination, Language } from '../types.ts';

interface InteractiveMapProps {
  lang: Language;
  destinations: Destination[];
  businesses: Business[];
  onSelectBusiness: (biz: Business) => void;
}

interface PinItem {
  key: string;
  kind: 'destination' | 'business';
  title: string;
  subtitle: string;
  lat: number;
  lng: number;
  business?: Business;
}

const MarkerWithWindow: React.FC<{
  item: PinItem;
  isOpen: boolean;
  onOpen: () => void;
  onClose: () => void;
  onSelectBusiness: (biz: Business) => void;
}> = ({ item, isOpen, onOpen, onClose, onSelectBusiness }) => {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const isDest = item.kind === 'destination';

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={{ lat: item.lat, lng: item.lng }}
        onClick={onOpen}
        title={item.title}
      >
        <Pin
          background={isDest ? '#B6862C' : '#156142'}
          borderColor={isDest ? '#7D5A18' : '#0B3A26'}
          glyphColor="#FFFFFF"
          scale={isDest ? 1.15 : 0.95}
        />
      </AdvancedMarker>
      {isOpen && marker && (
        <InfoWindow anchor={marker} maxWidth={260} onCloseClick={onClose}>
          <div className="p-1 text-[#14281D] space-y-1.5">
            <p className="text-[11px] font-semibold text-[#156142]">
              {isDest ? 'Tourist Destination' : 'Local Business'}
            </p>
            <p className="text-sm font-semibold leading-snug">{item.title}</p>
            <p className="text-xs text-stone-600">{item.subtitle}</p>
            <div className="pt-1 flex items-center gap-3">
              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${item.lat},${item.lng}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-semibold text-[#156142] underline"
              >
                Directions
              </a>
              {item.business && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onSelectBusiness(item.business!);
                  }}
                  className="text-xs font-semibold text-[#14281D] underline cursor-pointer"
                >
                  View Listing
                </button>
              )}
            </div>
          </div>
        </InfoWindow>
      )}
    </>
  );
};

export const InteractiveMap: React.FC<InteractiveMapProps> = ({
  lang,
  destinations,
  businesses,
  onSelectBusiness,
}) => {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;
  const [layer, setLayer] = useState<'all' | 'destinations' | 'businesses'>('all');
  const [activeKey, setActiveKey] = useState<string | null>(null);

  const items: PinItem[] = [];
  if (layer === 'all' || layer === 'destinations') {
    for (const d of destinations) {
      items.push({
        key: `dest-${d.id}`,
        kind: 'destination',
        title: lang === 'kn' ? d.nameKn : d.nameEn,
        subtitle: d.region,
        lat: d.lat,
        lng: d.lng,
      });
    }
  }
  if (layer === 'all' || layer === 'businesses') {
    for (const b of businesses) {
      items.push({
        key: `biz-${b.id}`,
        kind: 'business',
        title: lang === 'kn' ? b.nameKn : b.nameEn,
        subtitle: `${b.locationArea} · ${b.priceLabel}`,
        lat: b.lat,
        lng: b.lng,
        business: b,
      });
    }
  }

  const handleClose = useCallback(() => setActiveKey(null), []);

  return (
    <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden flex flex-col">
      <div className="p-4 border-b border-stone-200 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-lg font-semibold text-[#14281D]">
            {lang === 'kn' ? 'ಶಿವಮೊಗ್ಗ ಸಂವಾದಾತ್ಮಕ ನಕ್ಷೆ' : 'Shivamogga Interactive Map'}
          </h3>
          <p className="text-xs text-[#4E5951]">
            Gold pins: Destinations · Emerald pins: Approved Local Businesses
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-[#FAF9F6] border border-stone-200 rounded-lg">
          {(['all', 'destinations', 'businesses'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => {
                setLayer(mode);
                setActiveKey(null);
              }}
              className={`px-3 min-h-[34px] text-xs font-semibold rounded-md capitalize cursor-pointer ${
                layer === mode ? 'bg-[#156142] text-white' : 'text-[#4E5951]'
              }`}
            >
              {mode}
            </button>
          ))}
        </div>
      </div>

      {apiKey ? (
        <div className="w-full h-[460px]">
          <APIProvider apiKey={apiKey} language={lang} region="IN">
            <GoogleMap
              mapId="DEMO_MAP_ID"
              defaultCenter={{ lat: 13.89, lng: 75.24 }}
              defaultZoom={9}
              gestureHandling="greedy"
              internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
              style={{ width: '100%', height: '100%' }}
            >
              {items.map((item) => (
                <MarkerWithWindow
                  key={item.key}
                  item={item}
                  isOpen={activeKey === item.key}
                  onOpen={() => setActiveKey(item.key)}
                  onClose={handleClose}
                  onSelectBusiness={onSelectBusiness}
                />
              ))}
            </GoogleMap>
          </APIProvider>
        </div>
      ) : (
        <div className="p-6 h-[460px] overflow-y-auto bg-[#FAF9F6] space-y-2">
          <p className="text-xs text-[#4E5951] mb-3">
            Direct Google Maps navigation coordinates for Shivamogga locations:
          </p>
          {items.map((item) => (
            <div
              key={item.key}
              className="p-3 rounded-lg bg-white border border-stone-200 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-2.5">
                <MapPin
                  className={`w-4 h-4 shrink-0 ${
                    item.kind === 'destination' ? 'text-[#B6862C]' : 'text-[#156142]'
                  }`}
                />
                <div>
                  <p className="text-sm font-semibold text-[#14281D]">{item.title}</p>
                  <p className="text-xs text-[#4E5951]">{item.subtitle}</p>
                </div>
              </div>
              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${item.lat},${item.lng}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#156142] hover:underline whitespace-nowrap"
              >
                <Navigation className="w-3.5 h-3.5" />
                <span>Navigate</span>
              </a>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
