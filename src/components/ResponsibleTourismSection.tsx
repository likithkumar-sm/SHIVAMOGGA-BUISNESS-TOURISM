import React from 'react';
import { Leaf, ShieldCheck, Sprout, Users } from 'lucide-react';
import { t } from '../i18n/translations.ts';
import { Language } from '../types.ts';

interface ResponsibleTourismSectionProps {
  lang: Language;
}

export const ResponsibleTourismSection: React.FC<ResponsibleTourismSectionProps> = ({ lang }) => {
  const sdgs = [
    {
      code: 'SDG 8',
      title: 'Decent Work & Economic Growth',
      detail:
        'Keeps tourism earnings directly with rural homestays, local jeep drivers, guides, and women-led spice collectives.',
    },
    {
      code: 'SDG 9',
      title: 'Industry, Innovation & Infrastructure',
      detail:
        'Equips small Malnad tourism micro-enterprises with mobile-first digital visibility, pricing clarity, and direct booking tools.',
    },
    {
      code: 'SDG 10',
      title: 'Reduced Inequalities',
      detail:
        'Bilingual Kannada & English access removes technical and commission barriers for village artisans and first-time hosts.',
    },
    {
      code: 'SDG 11',
      title: 'Sustainable Cities & Communities',
      detail:
        'Preserves living Malnad heritage — Keladi & Ikkeri architecture, Hase Chittara folk painting, and Sagara craft traditions.',
    },
    {
      code: 'SDG 12',
      title: 'Responsible Consumption & Production',
      detail:
        'Encourages zero-plastic Western Ghats trekking, seasonal homestay food sourcing, and respectful wildlife viewing.',
    },
  ];

  const guidelines = [
    {
      icon: Leaf,
      title: lang === 'kn' ? 'ಪರಿಸರ ಸ್ನೇಹಿ ಹೋಂಸ್ಟೇಗಳು' : 'Eco-Friendly Homestays',
      text: 'Prefer family-run estate stays using solar heating, rainwater harvesting, and locally grown seasonal produce.',
    },
    {
      icon: Sprout,
      title: lang === 'kn' ? 'ವನ್ಯಜೀವಿ ಮತ್ತು ಅರಣ್ಯ ಸಂರಕ್ಷಣೆ' : 'Nature Conservation',
      text: 'Carry back all non-biodegradable waste from Kodachadri, Agumbe, and Bhadra; keep quiet near elephant camps.',
    },
    {
      icon: Users,
      title: lang === 'kn' ? 'ಸಮುದಾಯ ಉದ್ಯೋಗಾವಕಾಶ' : 'Community Livelihoods',
      text: 'Hire local certified guides and licensed 4x4 hill drivers so tourism supports families living around the Ghats.',
    },
    {
      icon: ShieldCheck,
      title: lang === 'kn' ? 'ಸಂಸ್ಕೃತಿಗೆ ಗೌರವ' : 'Respect Heritage & Culture',
      text: 'Ask permission before photographing village artisans, observe temple etiquette at Keladi & Ikkeri, and buy fair-price crafts.',
    },
  ];

  return (
    <section
      id="responsible"
      className="py-16 sm:py-20 bg-[#0E2A1E] text-white border-b border-[#1D4835]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mb-12">
          <p className="text-xs font-semibold tracking-wide text-[#E8C882] mb-2">
            {lang === 'kn' ? 'ಜವಾಬ್ದಾರಿಯುತ ಪ್ರವಾಸೋದ್ಯಮ ಮತ್ತು ಸುಸ್ಥಿರತೆ' : 'Sustainability & Impact'}
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-white">
            {t(lang, 'responsibleHeading')}
          </h2>
          <p className="mt-3 text-base text-white/85 leading-relaxed">
            {t(lang, 'responsibleSub')}
          </p>
        </div>

        {/* 4 Responsible Travel Practice Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-12">
          {guidelines.map((g) => {
            const Icon = g.icon;
            return (
              <div
                key={g.title}
                className="p-5 rounded-xl bg-white/8 border border-white/15 flex flex-col justify-between gap-3"
              >
                <Icon className="w-5 h-5 text-[#E8C882]" />
                <div>
                  <h3 className="text-base font-semibold text-white">{g.title}</h3>
                  <p className="mt-1.5 text-xs sm:text-sm text-white/80 leading-relaxed">
                    {g.text}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* UN SDG Alignment Strip */}
        <div className="pt-8 border-t border-white/15">
          <h3 className="font-display text-xl font-semibold text-white mb-5">
            {lang === 'kn'
              ? 'ವಿಶ್ವಸಂಸ್ಥೆಯ ಸುಸ್ಥಿರ ಅಭಿವೃದ್ಧಿ ಗುರಿಗಳಿಗೆ (SDGs) ನಮ್ಮ ಕೊಡುಗೆ'
              : 'Alignment with UN Sustainable Development Goals'}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {sdgs.map((sdg) => (
              <div
                key={sdg.code}
                className="p-4 rounded-xl bg-[#133828] border border-white/15 space-y-1.5"
              >
                <p className="font-mono tabular-nums text-xs font-semibold text-[#E8C882]">
                  {sdg.code}
                </p>
                <p className="text-sm font-semibold text-white leading-snug">{sdg.title}</p>
                <p className="text-xs text-white/75 leading-relaxed">{sdg.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
