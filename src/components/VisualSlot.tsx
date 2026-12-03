import React, { useState } from 'react';
import { Compass, Landmark, Mountain, Trees, Waves } from 'lucide-react';

interface VisualSlotProps {
  imageUrl?: string | null;
  alt: string;
  theme?: string;
  title?: string;
  subtitle?: string;
  className?: string;
}

const themePalettes: Record<
  string,
  { bg: string; accent: string; ridge1: string; ridge2: string }
> = {
  waterfall: {
    bg: 'from-[#0E2E22] via-[#174D38] to-[#236B4D]',
    accent: '#D8B467',
    ridge1: '#0B231A',
    ridge2: '#133D2C',
  },
  rainforest: {
    bg: 'from-[#0C271C] via-[#1B5139] to-[#2C7250]',
    accent: '#E3C37A',
    ridge1: '#0A1E15',
    ridge2: '#15422E',
  },
  dam: {
    bg: 'from-[#112A32] via-[#1C4A52] to-[#2C6C69]',
    accent: '#DFC07C',
    ridge1: '#0D2127',
    ridge2: '#183C42',
  },
  peak: {
    bg: 'from-[#182C22] via-[#284E3B] to-[#4A7659]',
    accent: '#E6C27A',
    ridge1: '#102018',
    ridge2: '#203E2E',
  },
  temple: {
    bg: 'from-[#2A2018] via-[#473424] to-[#6B4F35]',
    accent: '#E7C882',
    ridge1: '#1E1610',
    ridge2: '#37281B',
  },
  sanctuary: {
    bg: 'from-[#11281B] via-[#214B33] to-[#3B6D48]',
    accent: '#D8B768',
    ridge1: '#0C1E14',
    ridge2: '#1A3B28',
  },
  river: {
    bg: 'from-[#0F2A2C] via-[#1B4A4A] to-[#2D6E68]',
    accent: '#E0BE74',
    ridge1: '#0B2022',
    ridge2: '#163D3D',
  },
  craft: {
    bg: 'from-[#281E17] via-[#483526] to-[#6A4E38]',
    accent: '#E5C47D',
    ridge1: '#1B140F',
    ridge2: '#36271C',
  },
  cuisine: {
    bg: 'from-[#1B2B1C] via-[#314E30] to-[#4F7249]',
    accent: '#E8C67D',
    ridge1: '#131F14',
    ridge2: '#253D24',
  },
  homestay: {
    bg: 'from-[#172C21] via-[#294E39] to-[#427051]',
    accent: '#E6C47B',
    ridge1: '#102017',
    ridge2: '#203E2D',
  },
};

export const VisualSlot: React.FC<VisualSlotProps> = ({
  imageUrl,
  alt,
  theme = 'waterfall',
  title,
  subtitle,
  className = 'w-full h-full',
}) => {
  const [failed, setFailed] = useState(false);

  if (imageUrl && !failed) {
    return (
      <img
        src={imageUrl}
        alt={alt}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setFailed(true)}
        className={`object-cover ${className}`}
      />
    );
  }

  const palette = themePalettes[theme] || themePalettes.waterfall;
  const Icon =
    theme === 'temple' || theme === 'craft'
      ? Landmark
      : theme === 'river' || theme === 'dam'
        ? Waves
        : theme === 'peak'
          ? Mountain
          : theme === 'sanctuary' || theme === 'rainforest'
            ? Trees
            : Compass;

  return (
    <div
      role="img"
      aria-label={alt}
      className={`relative overflow-hidden bg-gradient-to-br ${palette.bg} flex flex-col justify-between p-5 text-white select-none ${className}`}
    >
      <svg
        viewBox="0 0 400 260"
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full opacity-45 pointer-events-none"
        aria-hidden="true"
      >
        <circle cx="320" cy="56" r="34" fill={palette.accent} opacity="0.22" />
        <path
          d="M0 175 Q90 125 180 165 T360 140 L400 155 L400 260 L0 260 Z"
          fill={palette.ridge2}
        />
        <path
          d="M0 205 Q110 160 220 195 T400 180 L400 260 L0 260 Z"
          fill={palette.ridge1}
        />
      </svg>

      <div className="relative z-10 flex items-center justify-between">
        <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-white/20 bg-white/10">
          <Icon className="w-4 h-4 text-[#E6C67E]" />
        </span>
        {subtitle && (
          <span className="text-xs tracking-wide text-white/80 font-medium">{subtitle}</span>
        )}
      </div>

      <div className="relative z-10 mt-auto pt-8">
        <p className="font-display text-lg leading-snug text-white font-semibold line-clamp-2">
          {title || alt}
        </p>
      </div>
    </div>
  );
};
