export interface ConsultationDurationOption {
  minutes: number;
  price: number;
  label: string;
  labelHi: string;
  subtitle: string;
  subtitleHi: string;
  popular?: boolean;
}

export interface ConsultationModePricing {
  mode: 'video' | 'call' | 'in-person';
  label: string;
  labelHi: string;
  durations: ConsultationDurationOption[];
}

export type ConsultationPricingConfig = Record<'video' | 'call' | 'in-person', ConsultationDurationOption[]>;

export const DEFAULT_CONSULTATION_PRICING: ConsultationPricingConfig = {
  video: [
    { minutes: 15, price: 399, label: '15 min', labelHi: '15 मिनट', subtitle: 'Quick Guidance', subtitleHi: 'त्वरित मार्गदर्शन' },
    { minutes: 30, price: 599, label: '30 min', labelHi: '30 मिनट', subtitle: 'Detailed Session', subtitleHi: 'विस्तृत परामर्श', popular: true },
    { minutes: 45, price: 799, label: '45 min', labelHi: '45 मिनट', subtitle: 'Deep Dive', subtitleHi: 'गहन विश्लेषण' },
  ],
  call: [
    { minutes: 15, price: 299, label: '15 min', labelHi: '15 मिनट', subtitle: 'Quick Guidance', subtitleHi: 'त्वरित मार्गदर्शन' },
    { minutes: 30, price: 499, label: '30 min', labelHi: '30 मिनट', subtitle: 'Detailed Session', subtitleHi: 'विस्तृत परामर्श', popular: true },
    { minutes: 45, price: 699, label: '45 min', labelHi: '45 मिनट', subtitle: 'Deep Dive', subtitleHi: 'गहन विश्लेषण' },
  ],
  'in-person': [
    { minutes: 30, price: 1100, label: '30 min', labelHi: '30 मिनट', subtitle: 'Personal Darshan', subtitleHi: 'प्रत्यक्ष दर्शन व चर्चा', popular: true },
    { minutes: 45, price: 1500, label: '45 min', labelHi: '45 मिनट', subtitle: 'Kundli & Palmistry', subtitleHi: 'कुण्डली व हस्तरेखा' },
    { minutes: 60, price: 2100, label: '60 min', labelHi: '60 मिनट', subtitle: 'Comprehensive Analysis', subtitleHi: 'सम्पूर्ण पारिवारिक विश्लेषण' },
  ],
};

export interface ServiceCatalogueItem {
  id: string;
  categoryTag: string;
  categoryKey: string;
  title: string;
  pandit: string;
  desc: string;
  price: string;
  priceNumber: number;
  image: string;
  badge?: string;
  isSpecial?: boolean;
  durationMinutes: number;
  languages?: string;
  format?: string;
  priceNote?: string;
  timeExtensionNote?: string;
  shastricSignificance?: string;
  rating?: string;
  reviewCount?: string;
  consultationPricing?: ConsultationPricingConfig;
  consultationModes?: {
    video?: { enabled: boolean; price: number };
    call?: { enabled: boolean; price: number };
    'in-person'?: { enabled: boolean; price: number };
  };
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export const SERVICES_CATALOGUE: ServiceCatalogueItem[] = [
  {
    id: 'free_birth_chart_baby_girl',
    categoryTag: 'SACRED BLESSING',
    categoryKey: 'astrology',
    title: 'FREE BIRTH CHART FOR BABY GIRL BELOW 9YEARS OLD',
    pandit: 'Dr. Pandit Vishal Dubey (Kanya Seva Sankalp)',
    desc: 'In honour of Maa Jagadamba, AstroVD offers 100% free authentic Vedic Janam Kundli analysis and planetary blessings for baby girls under 9 years old.',
    price: '100% FREE',
    priceNumber: 0,
    image: '/services/baby-girl-kundli.jpg',
    badge: 'Divine Free Initiative',
    isSpecial: true,
    durationMinutes: 20,
  },
  {
    id: 'general_consultation',
    categoryTag: 'OPEN CONSULTATION',
    categoryKey: 'astrology',
    title: 'General Consultation (Ask Any Query / Open Guidance)',
    pandit: 'Dr. Pandit Vishal Dubey (Jyotishacharya)',
    desc: 'Direct 1-on-1 personalized guidance with Dr. Pandit Vishal Dubey for any personal, career, spiritual, or karmic queries without pre-selecting a specific Vedic field.',
    price: '₹2,100',
    priceNumber: 2100,
    image: '/services/consultation.jpg',
    badge: 'Open Query',
    durationMinutes: 30,
  },
  {
    id: 'astrological_consultation',
    categoryTag: 'VEDIC ASTROLOGY',
    categoryKey: 'astrology',
    title: 'ASTROLOGICAL CONSULTATION',
    pandit: 'Dr. Pandit Vishal Dubey (PhD, Jyotishacharya)',
    desc: 'Comprehensive 1-on-1 horoscope examination covering career, finance, family, health, and karmic life direction with precise Vedic remedies.',
    price: '₹2,100',
    priceNumber: 2100,
    image: '/services/consultation.jpg',
    badge: 'Most Popular',
    durationMinutes: 30,
  },
  {
    id: 'marriage_match_making',
    categoryTag: 'KUNDLI MILAN',
    categoryKey: 'astrology',
    title: 'MARRIAGE MATCH MAKING',
    pandit: 'Dr. Pandit Vishal Dubey (Gold Medalist)',
    desc: 'In-depth Ashtakoot 36-Guna matching, Manglik dosha evaluation, Nadi dosha mitigation, and longevity & temperamental harmony assessment.',
    price: '₹2,500',
    priceNumber: 2500,
    image: '/services/marriage.jpg',
    durationMinutes: 30,
  },
  {
    id: 'love_relationship_issues',
    categoryTag: 'RELATIONSHIP GUIDANCE',
    categoryKey: 'astrology',
    title: 'LOVE AND RELATIONSHIP ISSUES',
    pandit: 'Dr. Pandit Vishal Dubey & Madhuri Dubey',
    desc: 'Planetary compatibility analysis of 5th and 7th houses, resolving emotional friction, misunderstanding, and attracting marital peace.',
    price: '₹2,100',
    priceNumber: 2100,
    image: '/services/love-relationship.jpg',
    durationMinutes: 30,
  },
  {
    id: 'grah_pravesh_vaastu',
    categoryTag: 'VEDIC YAGYA & POOJA',
    categoryKey: 'pooja',
    title: 'GRAH PRAVESH POOJAN AND VAASTU SHANTI',
    pandit: 'Acharya Sourabh Swami & Karamkand Mandali',
    desc: 'Sacred housewarming Hawan, Navgrah sthapana, and spatial energy sanctification to invite Lakshmi, health, and prosperity into your new home.',
    price: '₹5,100',
    priceNumber: 5100,
    image: '/services/grah-pravesh.jpg',
    durationMinutes: 60,
  },
  {
    id: 'birth_chart_kundli',
    categoryTag: 'VEDIC ASTROLOGY',
    categoryKey: 'astrology',
    title: 'BIRTH CHART (JANAM KUNDALI)',
    pandit: 'Dr. Pandit Vishal Dubey Ji',
    desc: 'Mathematical Vedic computation of Lagna, Rashi, 16 Shodashvarga sub-charts, Vimshottari Mahadasha cycles, and planetary degree strengths.',
    price: '₹1,500',
    priceNumber: 1500,
    image: '/services/kundli.jpg',
    durationMinutes: 30,
  },
  {
    id: 'mangal_dosh_shanti',
    categoryTag: 'DOSH SHANTI',
    categoryKey: 'pooja',
    title: 'MANGAL DOSH SHANTI',
    pandit: 'Acharya Sourabh Swami Ji',
    desc: 'Authentic Mangal Graha Gayatri Japa, coral offering, and specialized Bhauma Yagya to pacify fiery Mars and remove delays in marriage.',
    price: '₹4,100',
    priceNumber: 4100,
    image: '/services/mangal-dosh.jpg',
    durationMinutes: 45,
  },
  {
    id: 'navgrah_shanti_poojan',
    categoryTag: 'VEDIC YAGYA & POOJA',
    categoryKey: 'pooja',
    title: 'NAVGRAH SHANTI POOJAN',
    pandit: 'Vedic Acharyas of AstroVD Yagyashala',
    desc: 'Complete propitiation of all 9 planetary deities (Sun to Ketu) with authentic Shukla Yajurveda Samidha wood, pure cow ghee, and beej mantras.',
    price: '₹5,500',
    priceNumber: 5500,
    image: '/services/navgrah-shanti.jpg',
    badge: 'Highly Recommended',
    durationMinutes: 60,
  },
  {
    id: 'booking_for_pooja',
    categoryTag: 'VEDIC YAGYA & POOJA',
    categoryKey: 'pooja',
    title: 'BOOKING FOR POOJA',
    pandit: 'Shree Ganesh Vidyapith Pandits',
    desc: 'Online & physical booking for personalized Rudrabhishek, Mahamrityunjaya Japa, Satyanarayan Katha, and specialized Vedic anushthans.',
    price: '₹3,100',
    priceNumber: 3100,
    image: '/services/puja.jpg',
    durationMinutes: 45,
  },
  {
    id: 'vastu_consultation',
    categoryTag: 'OCCULT & ENERGY',
    categoryKey: 'occult',
    title: 'VASTU CONSULTATION',
    pandit: 'Dr. Pandit Vishal Dubey (Vastu Shastri)',
    desc: 'Non-demolition spatial harmonization for residential flats, commercial complexes, and industrial plants balancing the 16 Vastu directional zones.',
    price: '₹3,500',
    priceNumber: 3500,
    image: '/services/vastu-consultation.jpg',
    durationMinutes: 45,
  },
  {
    id: 'tarot_card_reading',
    categoryTag: 'INTUITIVE TAROT',
    categoryKey: 'occult',
    title: 'TAROT CARD READING',
    pandit: 'Madhuri Dubey (Tarot & Spiritual Guide)',
    desc: 'Deep intuitive Celtic Cross and 3-card readings unveiling subconscious patterns, decision pathways, and relationship clarity through sacred symbolism.',
    price: '₹1,500',
    priceNumber: 1500,
    image: '/services/tarot-reading.jpg',
    durationMinutes: 30,
  },
  {
    id: 'pendulum_dowsing',
    categoryTag: 'ENERGY HEALING',
    categoryKey: 'occult',
    title: 'PENDULUM DOWSING',
    pandit: 'Madhuri Dubey & AstroVD Team',
    desc: 'Subtle bio-energy radiant testing to identify energetic blockages, verify chakra alignment, and receive direct yes/no answers on life decisions.',
    price: '₹1,100',
    priceNumber: 1100,
    image: '/services/pendulum-dowsing.jpg',
    durationMinutes: 20,
  },
  {
    id: 'annual_chart_varshaphal',
    categoryTag: 'VEDIC ASTROLOGY',
    categoryKey: 'astrology',
    title: 'ANNUAL CHART (VARSHAPHAL)',
    pandit: 'Dr. Pandit Vishal Dubey',
    desc: 'Detailed Tajika-system Solar Return (Varshaphal) breakdown covering month-by-month financial forecasts, career crests, and precautionary periods.',
    price: '₹2,500',
    priceNumber: 2500,
    image: '/services/varshaphal-chart.jpg',
    durationMinutes: 30,
  },
  {
    id: 'lucky_gem_stone',
    categoryTag: 'RATNA PARIKSHAN',
    categoryKey: 'occult',
    title: 'LUCKY GEM STONE',
    pandit: 'Acharya Sourabh Swami & Dr. Vishal Dubey',
    desc: 'Pinpointing your Yogakaraka life-stone based on planetary lordship, carat weight calculation, metal setting, and auspicious wearing Muhurta.',
    price: '₹1,200',
    priceNumber: 1200,
    image: '/services/gemstones.jpg',
    durationMinutes: 20,
  },
  {
    id: 'hypnotism',
    categoryTag: 'SUBCONSCIOUS MIND',
    categoryKey: 'occult',
    title: 'HYPNOTISM',
    pandit: 'Dr. Pandit Vishal Dubey (Certified Hypnotherapist)',
    desc: 'Clinical hypnosis and subconscious reprogramming sessions to dissolve deep phobias, stress, past trauma, and unlock peak confidence and focus.',
    price: '₹3,500',
    priceNumber: 3500,
    image: '/services/hypnotism-therapy.jpg',
    durationMinutes: 45,
  },
  {
    id: 'grahan_shanti_surya_chandra',
    categoryTag: 'DOSH SHANTI',
    categoryKey: 'pooja',
    title: 'GRAHAN SHANTI SURYA CHANDRA',
    pandit: 'Vedic Pandits',
    desc: 'Ritualistic eclipse dosha alleviation (Surya-Rahu or Chandra-Ketu conjunction) neutralizing mental anxiety, optical disorders, and career obstacles.',
    price: '₹4,500',
    priceNumber: 4500,
    image: '/services/grahan-shanti.jpg',
    durationMinutes: 45,
  },
  {
    id: 'kaal_sarp_dhosh_shanti',
    categoryTag: 'DOSH SHANTI',
    categoryKey: 'pooja',
    title: 'KAAL SARP DHOSH SHANTI',
    pandit: 'Acharya Sourabh Swami Ji',
    desc: 'Complete 12-form Kaal Sarp Yog Nivaran with consecration of silver Naag-Nagin pair, Rahu-Ketu Stotram, and Mahamrityunjaya oblations.',
    price: '₹5,100',
    priceNumber: 5100,
    image: '/services/kaal-sarp-dosh.jpg',
    badge: 'Life-Transforming',
    durationMinutes: 60,
  },
  {
    id: 'chandal_dosh_shanti',
    categoryTag: 'DOSH SHANTI',
    categoryKey: 'pooja',
    title: 'CHANDAL DOSH SHANTI',
    pandit: 'Pandit Ji (Karamkand Specialist)',
    desc: 'Remedying Guru-Rahu afflicting conjunction (Guru Chandal Dosha) to restore wisdom, higher learning, financial integrity, and ancestral peace.',
    price: '₹4,100',
    priceNumber: 4100,
    image: '/services/chandal-dosh.jpg',
    durationMinutes: 45,
  },
  {
    id: 'lucky_number',
    categoryTag: 'NUMEROLOGY & ANK VIDYA',
    categoryKey: 'occult',
    title: 'LUCKY NUMBER',
    pandit: 'Dr. Pandit Vishal Dubey',
    desc: 'Calculations based on Chaldean & Pythagorean Ank Shastra identifying your driver, conductor, and master numbers for bank, vehicle, and phone.',
    price: '₹999',
    priceNumber: 999,
    image: '/services/lucky-number.jpg',
    durationMinutes: 20,
  },
  {
    id: 'know_your_lucky_color',
    categoryTag: 'COLOR & COSMIC THERAPY',
    categoryKey: 'occult',
    title: 'KNOW YOUR LUCKY COLOR',
    pandit: 'Dr. Pandit Vishal Dubey',
    desc: 'Harmonize your electromagnetic aura with beneficial spectral hues based on your ruling planet, ascendant, and transit cycles.',
    price: '₹750',
    priceNumber: 750,
    image: '/services/lucky-color.jpg',
    durationMinutes: 20,
  },
  {
    id: 'shat_chandi_path',
    categoryTag: 'MAHA ANUSHTHAN',
    categoryKey: 'pooja',
    title: 'SHAT CHANDI PATH',
    pandit: '11 Initiated Vedic Brahmins',
    desc: 'Grand 100 recitations of Durga Saptashati with full Samputit Vidhi, invoking supreme divine protection against adverse planetary transits and enemies.',
    price: '₹21,000',
    priceNumber: 21000,
    image: '/services/shat-chandi.jpg',
    badge: 'Supreme Maha Yagya',
    durationMinutes: 90,
  },
  {
    id: 'angrarak_dosh_shanti',
    categoryTag: 'DOSH SHANTI',
    categoryKey: 'pooja',
    title: 'ANGRARAK DOSH SHANTI',
    pandit: 'Acharya Sourabh Swami Ji',
    desc: 'Specialized ritual neutralizing the volatile conjunction of Mars (Mangal) and Rahu, pacifying anger, accidental hazards, and legal complications.',
    price: '₹4,500',
    priceNumber: 4500,
    image: '/services/angarak-dosh.jpg',
    durationMinutes: 45,
  },
  {
    id: 'ark_vivah_kumbh_vivah',
    categoryTag: 'RITUAL & REMEDY',
    categoryKey: 'pooja',
    title: 'ARK VIVAH/KUMBH VIVAH',
    pandit: 'Pandit Ji (Karamkand Specialist)',
    desc: 'Traditional Vedic symbolic marriage with Ark plant (for males) or Kumbh pitcher (for females) to nullify extreme Mangal and Vaidhavya doshas.',
    price: '₹6,500',
    priceNumber: 6500,
    image: '/services/ark-kumbh-vivah.jpg',
    durationMinutes: 60,
  },
  {
    id: 'shreee_yantra_sthapana',
    categoryTag: 'SACRED TANTRA & VAASTU',
    categoryKey: 'pooja',
    title: 'SHREEE YANTRA STHAPANA',
    pandit: 'Dr. Pandit Vishal Dubey & Acharyas',
    desc: 'Consecration and Pran Pratishtha of energized Maha Meru / Shree Yantra with Kanakadhara Stotra for eternal prosperity in your altar or cash vault.',
    price: '₹3,500',
    priceNumber: 3500,
    image: '/services/shree-yantra-service.jpg',
    durationMinutes: 45,
  },
  {
    id: 'personal_appointment',
    categoryTag: 'EXCLUSIVE GUIDANCE',
    categoryKey: 'astrology',
    title: 'PERSONAL APPOINTMENT',
    pandit: 'Dr. Pandit Vishal Dubey (Face to Face)',
    desc: 'Private in-person 45-minute consultation at Varanasi Sanctum, Indore, or New Delhi offices with comprehensive palmistry and horoscope reading.',
    price: '₹5,000',
    priceNumber: 5000,
    image: '/services/personal-appointment.jpg',
    badge: 'VIP In-Person',
    durationMinutes: 45,
  },
  {
    id: 'nav_chandi_path',
    categoryTag: 'SACRED DEVI POOJA',
    categoryKey: 'pooja',
    title: 'NAV CHANDI PATH',
    pandit: 'Vedic Vidvat Parishad Acharyas',
    desc: 'Powerful 9 recitations of Durga Saptashati culminating in a sanctified Havan for rapid hurdle clearance, business recovery, and household harmony.',
    price: '₹7,500',
    priceNumber: 7500,
    image: '/services/nav-chandi.jpg',
    durationMinutes: 60,
  },
  {
    id: 'aura_scanning',
    categoryTag: 'BIO-ENERGY & CHAKRA',
    categoryKey: 'occult',
    title: 'AURA SCANNING',
    pandit: 'Dr. Pandit Vishal Dubey & Energy Masters',
    desc: 'Advanced cosmic electro-photonic aura and 7-chakra scanning discovering energy depletion zones, negative entity interference, and vitality leaks.',
    price: '₹2,500',
    priceNumber: 2500,
    image: '/services/aura-scanning.jpg',
    durationMinutes: 30,
  },
  {
    id: 'education_in_astrology',
    categoryTag: 'VEDIC COURSES',
    categoryKey: 'education',
    title: 'Education in Astrology',
    pandit: 'Dr. Pandit Vishal Dubey (PhD, Jyotishacharya)',
    desc: 'Unlock the secrets of the cosmos with our astrology education courses. Explore celestial alignments, planetary influences, and chart interpretation for deeper self-awareness and understanding',
    price: '₹4,999',
    priceNumber: 4999,
    image: '/services/education-in-astrology.jpg',
    badge: 'Certified Course',
    durationMinutes: 60,
  },
];

export const PUBLISHED_TIME_SLOTS = [
  '10:00 AM',
  '11:00 AM',
  '12:00 PM',
  '02:00 PM',
  '04:00 PM',
  '06:00 PM',
];

export const GURUJI_WORKING_HOURS = {
  startHour: 10,
  endHour: 19,
  startMinutes: 10 * 60,
  endMinutes: 19 * 60,
  label: '10:00 AM – 07:00 PM IST',
};

export function parseTimeToMinutes(timeStr: string): number {
  if (!timeStr || typeof timeStr !== 'string') return -1;
  const match = timeStr.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return -1;
  let hours = parseInt(match[1], 10);
  const minutes = parseInt(match[2], 10);
  const period = match[3].toUpperCase();
  if (period === 'PM' && hours < 12) hours += 12;
  if (period === 'AM' && hours === 12) hours = 0;
  return hours * 60 + minutes;
}

export function formatMinutesToTimeStr(totalMinutes: number): string {
  const hours24 = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  const period = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  const pad = (n: number) => (n < 10 ? '0' + n : '' + n);
  return `${pad(hours12)}:${pad(minutes)} ${period}`;
}

export function isWithinGurujiWorkingHours(timeStr: string, durationMinutes = 30): boolean {
  const startMin = parseTimeToMinutes(timeStr);
  if (startMin < 0) return false;
  const safeDuration = durationMinutes > 0 ? durationMinutes : 30;
  return (
    startMin >= GURUJI_WORKING_HOURS.startMinutes &&
    startMin + safeDuration <= GURUJI_WORKING_HOURS.endMinutes
  );
}

export function generateWorkingHourSlots(durationMinutes = 30): string[] {
  const safeDuration = Math.max(10, Math.min(240, durationMinutes || 30));
  const slots: string[] = [];
  for (
    let m = GURUJI_WORKING_HOURS.startMinutes;
    m + safeDuration <= GURUJI_WORKING_HOURS.endMinutes;
    m += safeDuration
  ) {
    slots.push(formatMinutesToTimeStr(m));
  }
  return slots;
}
