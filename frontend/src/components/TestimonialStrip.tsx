'use client';

import React from 'react';
import { Star, CheckCircle2, Sparkles } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export interface TestimonialItem {
  id: string;
  name: string;
  city: string;
  cityHi?: string;
  country: string;
  countryHi?: string;
  rating: number;
  review: string;
  reviewHi: string;
  service: string;
  serviceHi: string;
}

const DEFAULT_STRIP_ITEMS: TestimonialItem[] = [
  {
    id: 'strip-1',
    name: 'Rajesh & Meenakshi Iyer',
    city: 'Dubai',
    cityHi: 'दुबई',
    country: 'UAE',
    countryHi: 'यूएई',
    rating: 5,
    review: 'Dr. Pandit Vishal Dubey’s Kundli Milan was extraordinarily deep. Accurate dasha analysis and simple, auspicious remedies.',
    reviewHi: 'डॉ. पंडित विशाल दुबे जी का कुंडली मिलान अत्यंत सटीक और गहरा रहा। सरल व शास्त्रोक्त उपायों से अद्भुत लाभ मिला।',
    service: 'Kundli Milan & Marriage Guidance',
    serviceHi: 'कुंडली मिलान व विवाह मार्गदर्शन',
  },
  {
    id: 'strip-2',
    name: 'Siddharth Varma',
    city: 'Sydney',
    cityHi: 'सिडनी',
    country: 'Australia',
    countryHi: 'ऑस्ट्रेलिया',
    rating: 5,
    review: 'Madhuri Ji’s intuitive tarot session provided unprecedented clarity during a pivotal career crossroads. Truly reassuring.',
    reviewHi: 'करियर के अहम मोड़ पर माधुरी जी का इंट्यूटिव टैरो परामर्श अप्रत्याशित स्पष्टता लेकर आया। आत्मबल में अपार वृद्धि हुई।',
    service: 'Tarot Consultation with Madhuri Ji',
    serviceHi: 'माधुरी जी संग टैरो परामर्श',
  },
  {
    id: 'strip-3',
    name: 'Pooja Agarwal',
    city: 'Mumbai',
    cityHi: 'मुंबई',
    country: 'India',
    countryHi: 'भारत',
    rating: 5,
    review: 'Maha Mrityunjaya and Navgrah Shanti Havan conducted through AstroVD followed complete Vedic protocols. Pure spiritual peace.',
    reviewHi: 'AstroVD के माध्यम से महामृत्युंजय एवं नवग्रह शांति हवन संपूर्ण वैदिक विधि-विधान से संपन्न हुआ। घर में अपार शांति का अनुभव।',
    service: 'Vedic Yagya & Pooja Rituals',
    serviceHi: 'वैदिक यज्ञ एवं पूजा अनुष्ठान',
  },
  {
    id: 'strip-4',
    name: 'Vikram Malhotra',
    city: 'London',
    cityHi: 'लंदन',
    country: 'UK',
    countryHi: 'यूके',
    rating: 5,
    review: 'The Tiger Eye Bracelet and Yellow Sapphire arrived with genuine lab certification. The vibrational shift in business has been remarkable.',
    reviewHi: 'टाइगर आई ब्रेसलेट और पीला पुखराज सरकारी लैब प्रमाण-पत्र सहित प्राप्त हुआ। व्यापार में एकाग्रता और सकारात्मक ऊर्जा का संचार हुआ।',
    service: 'Energized Gemstones & Astro Store',
    serviceHi: 'प्राण-प्रतिष्ठित रत्न व आध्यात्मिक स्टोर',
  },
  {
    id: 'strip-5',
    name: 'Ananya Deshmukh',
    city: 'Pune',
    cityHi: 'पुणे',
    country: 'India',
    countryHi: 'भारत',
    rating: 5,
    review: 'Accurate career timing predictions using D-10 Dasamsa chart. Panditji’s gemstone remedy brought long-pending promotion within 45 days.',
    reviewHi: 'दशमांश कुंडली विश्लेषण अत्यंत सटीक रहा। पंडित जी के बताए रत्न उपाय से 45 दिनों के भीतर पदोन्नति प्राप्त हुई।',
    service: 'Career & Financial Astrology',
    serviceHi: 'करियर व आर्थिक ज्योतिष',
  },
  {
    id: 'strip-6',
    name: 'Gaurav & Ritu Singhal',
    city: 'Toronto',
    cityHi: 'टोरंटो',
    country: 'Canada',
    countryHi: 'कनाडा',
    rating: 5,
    review: 'Non-demolition Vastu consultation for our residence in Canada. Energy balance and sleep quality improved tremendously.',
    reviewHi: 'कनाडा स्थित हमारे निवास हेतु बिना तोड़-फोड़ का वास्तु समाधान। घर में सकारात्मक ऊर्जा और मानसिक शांति का संचार हुआ।',
    service: 'Vastu Shastra Consultation',
    serviceHi: 'वैदिक वास्तु शास्त्र परामर्श',
  },
];

interface TestimonialStripProps {
  items?: TestimonialItem[];
}

export const TestimonialStrip: React.FC<TestimonialStripProps> = ({ items = DEFAULT_STRIP_ITEMS }) => {
  const { language, t } = useLanguage();

  // Duplicate items array to ensure seamless infinite looping
  const marqueeItems = [...items, ...items];

  return (
    <div className="w-full overflow-x-auto no-scrollbar lg:overflow-hidden py-3 relative group">
      {/* Subtle edge fade overlays for infinite illusion */}
      <div className="absolute left-0 top-0 bottom-0 w-12 sm:w-24 bg-gradient-to-r from-[#FAF7F2] to-transparent z-10 pointer-events-none" />
      <div className="absolute right-0 top-0 bottom-0 w-12 sm:w-24 bg-gradient-to-l from-[#FAF7F2] to-transparent z-10 pointer-events-none" />

      {/* Marquee Track */}
      <div className="animate-marquee-slow flex items-stretch gap-4 sm:gap-6">
        {marqueeItems.map((item, index) => {
          const review = language === 'hi' ? item.reviewHi : item.review;
          const service = language === 'hi' ? item.serviceHi : item.service;

          return (
            <div
              key={`${item.id}-${index}`}
              className="w-[290px] sm:w-[350px] shrink-0 rounded-2xl bg-white/95 border border-stone-200/80 p-4 sm:p-5 shadow-sm hover:shadow-lg hover:border-stone-300 hover:-translate-y-0.5 transition-all duration-300 flex flex-col justify-between space-y-3 cursor-default"
            >
              {/* Header: 5 Stars */}
              <div className="flex items-center gap-0.5 text-amber-500">
                {[...Array(item.rating)].map((_, i) => (
                  <Star key={i} className="w-3.5 h-3.5 fill-current" />
                ))}
              </div>

              {/* Review Quote */}
              <p className="text-xs sm:text-[13px] text-stone-700 italic leading-relaxed line-clamp-3">
                &ldquo;{review}&rdquo;
              </p>

              {/* Author & Consecrated Service Tag */}
              <div className="pt-2 border-t border-[#E9BD83]/30 flex items-center justify-between text-left">
                <div className="min-w-0 pr-2">
                  <div className="font-serif font-bold text-xs sm:text-sm text-[#2A1810] flex items-center gap-1 truncate">
                    <span>{item.name}</span>
                    <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
                  </div>
                </div>

                <div className="shrink-0 text-right">
                  <span className="text-[9.5px] font-semibold text-[#8B263E] bg-[#FFF5E9] px-2 py-0.5 rounded-full border border-amber-200 line-clamp-1 max-w-[130px] inline-block truncate" title={service}>
                    {service}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
