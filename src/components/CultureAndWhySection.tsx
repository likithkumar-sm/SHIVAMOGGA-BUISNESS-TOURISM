import React from 'react';
import { t } from '../i18n/translations.ts';
import { Language } from '../types.ts';

interface CultureAndWhySectionProps {
  lang: Language;
  onExploreCategory: (slug: string) => void;
}

export const CultureAndWhySection: React.FC<CultureAndWhySectionProps> = ({
  lang,
  onExploreCategory,
}) => {
  const pillars = [
    {
      num: '01.',
      titleEn: 'Direct Zero-Commission Connections',
      titleKn: 'ಮಧ್ಯವರ್ತಿ ಕಮಿಷನ್ ರಹಿತ ನೇರ ಸಂಪರ್ಕ',
      descEn:
        'Tourists speak directly with homestay families, cab drivers, and village guides via phone or WhatsApp without aggregator markups.',
      descKn:
        'ಪ್ರವಾಸಿಗರು ಹೋಂಸ್ಟೇ ಮಾಲೀಕರು, ಚಾಲಕರು ಮತ್ತು ಮಾರ್ಗದರ್ಶಕರೊಂದಿಗೆ ಫೋನ್ ಅಥವಾ ವಾಟ್ಸಾಪ್ ಮೂಲಕ ನೇರವಾಗಿ ಮಾತನಾಡಬಹುದು.',
    },
    {
      num: '02.',
      titleEn: 'Simple Kannada & English Controls',
      titleKn: 'ಕನ್ನಡ ಮತ್ತು ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ ಸರಳ ಬಳಕೆ',
      descEn:
        'Designed for low-end smartphones and rural hosts with large touch buttons, clear pricing in INR, and instant Kannada switching.',
      descKn:
        'ಸಾಮಾನ್ಯ ಸ್ಮಾರ್ಟ್‌ಫೋನ್‌ಗಳಲ್ಲಿಯೂ ಸುಲಭವಾಗಿ ಬಳಸುವ ದೊಡ್ಡ ಬಟನ್‌ಗಳು ಮತ್ತು ಸ್ಪಷ್ಟ ಕನ್ನಡ ಮಾಹಿತಿ.',
    },
    {
      num: '03.',
      titleEn: 'Verified Community Listings',
      titleKn: 'ಪರಿಶೀಲಿಸಿದ ಸ್ಥಳೀಯ ಉದ್ಯಮಗಳು',
      descEn:
        'Every new registration undergoes admin verification before public listing to protect travelers and reward genuine local hospitality.',
      descKn:
        'ಪ್ರತಿ ಹೊಸ ನೋಂದಣಿಯನ್ನು ನಿರ್ವಾಹಕರು ಪರಿಶೀಲಿಸಿದ ನಂತರವೇ ಪ್ರಕಟಿಸಲಾಗುತ್ತದೆ.',
    },
    {
      num: '04.',
      titleEn: 'Route-Aware Discovery',
      titleKn: 'ಪ್ರವಾಸಿ ಮಾರ್ಗ ಆಧಾರಿತ ಹುಡುಕಾಟ',
      descEn:
        'Discover nearby food stalls, 4x4 Kodachadri jeeps, and heritage guides mapped directly around each Shivamogga landmark.',
      descKn:
        'ಪ್ರತಿ ಪ್ರವಾಸಿ ತಾಣದ ಸುತ್ತಮುತ್ತಲಿನ ಊಟ, ಜೀಪ್ ಮತ್ತು ಮಾರ್ಗದರ್ಶಕರನ್ನು ನಕ್ಷೆಯಲ್ಲಿ ಸುಲಭವಾಗಿ ಹುಡುಕಿ.',
    },
  ];

  const testimonials = [
    {
      quote:
        'Sample Story: Booking directly with a Thirthahalli family kitchen and Arecanut homestay gave us authentic Akki Rotti breakfasts and saved us third-party fees.',
      author: 'Ananya Rao',
      role: 'Weekend Traveler from Bengaluru (Sample)',
    },
    {
      quote:
        'Sample Story: Having our Nittur jeep schedule and WhatsApp button in Kannada helped solo trekkers reach Kodachadri base safely without confusion.',
      author: 'Raghavendra Gowda',
      role: 'Local Hill Transport Partner (Sample)',
    },
    {
      quote:
        'Sample Story: Visitors visiting Keladi and Ikkeri now find our Gudigara woodcraft cooperative easily on the Shivamogga map.',
      author: 'Meenakshi Bhat',
      role: 'Sagara Craft Collective Member (Sample)',
    },
  ];

  return (
    <>
      {/* Local Food & Cultural Experiences */}
      <section className="py-16 sm:py-20 bg-[#FAF9F6] border-b border-stone-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-between bg-white rounded-2xl border border-stone-200 p-6 sm:p-8">
              <div>
                <p className="text-xs font-semibold tracking-wide text-[#156142] mb-2">
                  {lang === 'kn' ? 'ಮಲೆನಾಡಿನ ರುಚಿ ಮತ್ತು ಕಲೆ' : 'Taste & Craft of Malnad'}
                </p>
                <h2 className="font-display text-3xl font-semibold text-[#14281D] tracking-tight">
                  {t(lang, 'cultureHeading')}
                </h2>
                <p className="mt-3 text-base text-[#4E5951] leading-relaxed">
                  {lang === 'kn'
                    ? 'ಬಾಳೆ ಎಲೆಯಲ್ಲಿ ಬಡಿಸುವ ನೀರ್ ದೋಸೆ, ಅಕ್ಕಿ ರೊಟ್ಟಿ, ಕಷಾಯ ಮತ್ತು ಸಾಗರದ ಗುಡಿಗಾರ ಕೆತ್ತನೆ ಹಾಗೂ ಹಸೆ ಚಿತ್ತಾರ ಕಲೆಯನ್ನು ನೇರವಾಗಿ ಸ್ಥಳೀಯ ಕುಟುಂಬಗಳಿಂದ ಅನುಭವಿಸಿ.'
                    : 'Savour banana-leaf Malnad meals — crisp Akki Rotti, lace-thin Neer Dosa, bamboo shoot curries, and warm jaggery payasa — alongside centuries-old Gudigara wood carvings and Deewaru Hase Chittara folk art.'}
                </p>

                <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4 pt-6 border-t border-stone-200">
                  <div>
                    <h3 className="text-sm font-semibold text-[#14281D]">
                      {lang === 'kn' ? 'ಸ್ಥಳೀಯ ಆಹಾರ' : 'Malnad Home Kitchens'}
                    </h3>
                    <p className="mt-1 text-xs text-[#4E5951] leading-relaxed">
                      Akki Rotti, Kadubu, Patrode, and estate-grown filter coffee served fresh.
                    </p>
                    <button
                      type="button"
                      onClick={() => onExploreCategory('restaurants-food')}
                      className="mt-2 text-xs font-semibold text-[#156142] hover:underline cursor-pointer"
                    >
                      Explore Local Food →
                    </button>
                  </div>

                  <div>
                    <h3 className="text-sm font-semibold text-[#14281D]">
                      {lang === 'kn' ? 'ಕರಕುಶಲ ಕಲೆ' : 'Artisan Collectives'}
                    </h3>
                    <p className="mt-1 text-xs text-[#4E5951] leading-relaxed">
                      Sagara wooden carvings, natural-pigment Hase Chittara paintings, and spices.
                    </p>
                    <button
                      type="button"
                      onClick={() => onExploreCategory('handicrafts-souvenirs')}
                      className="mt-2 text-xs font-semibold text-[#156142] hover:underline cursor-pointer"
                    >
                      Explore Handicrafts →
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-2xl overflow-hidden border border-stone-200 bg-white min-h-[260px]">
                <img
                  src="/src/assets/images/culture_malnad_cuisine_1796286840320.jpg"
                  alt="Traditional Malnad cuisine served on a banana leaf in Shivamogga"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="rounded-2xl overflow-hidden border border-stone-200 bg-white min-h-[260px]">
                <img
                  src="/src/assets/images/biz_malnad_homestay_1796286840039.jpg"
                  alt="Traditional wooden Malnad homestay surrounded by green plantations"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Why Choose Our Platform + Adjacent Testimonials */}
      <section className="py-16 sm:py-20 bg-white border-b border-stone-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <p className="text-xs font-semibold tracking-wide text-[#156142] mb-2">
              {lang === 'kn' ? 'ವೇದಿಕೆಯ ವಿಶೇಷತೆಗಳು' : 'Built for Rural Resilience'}
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#14281D] tracking-tight">
              {t(lang, 'whyChooseHeading')}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-14">
            {pillars.map((p) => (
              <div
                key={p.num}
                className="p-6 rounded-xl border border-stone-200 bg-[#FAF9F6] flex flex-col justify-between"
              >
                <div>
                  <h3 className="text-base font-semibold text-[#14281D]">
                    <span className="font-mono text-[#156142] mr-2">{p.num}</span>
                    {lang === 'kn' ? p.titleKn : p.titleEn}
                  </h3>
                  <p className="mt-2 text-sm text-[#4E5951] leading-relaxed">
                    {lang === 'kn' ? p.descKn : p.descEn}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="pt-10 border-t border-stone-200">
            <h3 className="font-display text-2xl font-semibold text-[#14281D] mb-6">
              {t(lang, 'testimonialsHeading')}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {testimonials.map((item, idx) => (
                <blockquote
                  key={idx}
                  className="p-6 rounded-xl border border-stone-200 bg-[#FAF9F6] flex flex-col justify-between gap-4"
                >
                  <p className="text-sm text-[#2E3B33] leading-relaxed">“{item.quote}”</p>
                  <footer className="text-xs text-[#4E5951]">
                    <span className="font-semibold text-[#14281D] block">{item.author}</span>
                    <span>{item.role}</span>
                  </footer>
                </blockquote>
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  );
};
