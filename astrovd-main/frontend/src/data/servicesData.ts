export interface ServiceItem {
  id: string;
  categoryTag: string;
  categoryKey: string;
  title: string;
  displayTitle?: string;
  pandit: string;
  desc: string;
  displayDesc?: string;
  price: string;
  displayPrice?: string;
  priceNumber: number;
  image: string;
  badge?: string;
  badgeType?: 'popular' | 'booked' | 'relationship' | 'pooja' | 'kundali' | 'special' | 'default';
  isSpecial?: boolean;
  durationMinutes: number;
  durationDisplay?: string;
  specialistDisplay?: string;
  unitDisplay?: string;
  filterCategory?: string;
  languages?: string;
  format?: string;
  priceNote?: string;
  timeExtensionNote?: string;
  shastricSignificance?: string;
  rating?: string;
  reviewCount?: string;
  consultationPricing?: Record<
    'video' | 'call' | 'in-person',
    Array<{ minutes: number; price: number; label: string; labelHi: string; subtitle: string; subtitleHi: string; popular?: boolean }>
  >;
  consultationModes?: {
    video?: { enabled: boolean; price: number };
    call?: { enabled: boolean; price: number };
    'in-person'?: { enabled: boolean; price: number };
  };
  isActive?: boolean;
}

export const GENERAL_CONSULTATION: ServiceItem = {
  id: 'general_consultation',
  categoryTag: 'OPEN CONSULTATION',
  categoryKey: 'astrology',
  title: 'General Consultation (Ask Any Query / Open Guidance)',
  displayTitle: 'General Consultation',
  pandit: 'Dr. Pandit Vishal Dubey (Jyotishacharya)',
  desc: 'Direct 1-on-1 personalized guidance with Dr. Pandit Vishal Dubey for any personal, career, spiritual, or karmic queries without pre-selecting a specific Vedic field.',
  displayDesc: 'Direct 1-on-1 personalized guidance with Dr. Pandit Vishal Dubey for any personal, career, spiritual, or karmic queries without pre-selecting a specific Vedic field.',
  price: '₹2,100',
  displayPrice: '₹ 2,100',
  priceNumber: 2100,
  image: '/services/consultation.webp',
  badge: 'Open Query',
  durationMinutes: 30,
  durationDisplay: '30 mins',
  specialistDisplay: 'Expert Astrologers',
  unitDisplay: '/ session',
  filterCategory: 'astrology',
};

export const SERVICES_CATALOGUE: ServiceItem[] = [
  {
    id: 'astrological_consultation',
    categoryTag: 'VEDIC ASTROLOGY',
    categoryKey: 'astrology',
    title: 'Astrological Consultation',
    displayTitle: 'Astrological Consultation',
    pandit: 'Dr. Pandit Vishal Dubey (PhD, Jyotishacharya)',
    desc: 'Seek valuable insights and advice regarding significant aspects of life, such as education, career, marriage, financial well-being, health, and more.',
    displayDesc: 'Seek valuable insights and advice regarding significant aspects of life, such as education, career, marriage, financial well-being, health, and more.',
    price: '₹999',
    displayPrice: '₹ 999',
    priceNumber: 999,
    image: '/services/consultation.webp',
    badge: 'Popular',
    badgeType: 'popular',
    durationMinutes: 60,
    durationDisplay: '60 mins',
    specialistDisplay: 'Expert Astrologers',
    unitDisplay: '/ session',
    filterCategory: 'astrology',
  },
  {
    id: 'marriage_match_making',
    categoryTag: 'KUNDLI MILAN',
    categoryKey: 'astrology',
    title: 'Marriage Match Making',
    displayTitle: 'Marriage Match Making',
    pandit: 'Dr. Pandit Vishal Dubey (Gold Medalist)',
    desc: 'Marriage Match making is the process of matching two or more people together, usually for the purpose of marriage.',
    displayDesc: 'Marriage Match making is the process of matching two or more people together, usually for the purpose of marriage.',
    price: '₹1,499',
    displayPrice: '₹ 1,499',
    priceNumber: 1499,
    image: '/services/marriage.jpg',
    badge: 'Most Booked',
    badgeType: 'booked',
    durationMinutes: 45,
    durationDisplay: '45 mins',
    specialistDisplay: 'Expert Astrologers',
    unitDisplay: '/ session',
    filterCategory: 'marriage',
  },
  {
    id: 'love_relationship_issues',
    categoryTag: 'RELATIONSHIP GUIDANCE',
    categoryKey: 'astrology',
    title: 'Love & Relationship Issues',
    displayTitle: 'Love & Relationship Issues',
    pandit: 'Dr. Pandit Vishal Dubey & Madhuri Dubey',
    desc: 'It’s important to respect your differences in a relationship Fix your Love & Relationship Issues and bring happiness with us',
    displayDesc: 'It’s important to respect your differences in a relationship Fix your Love & Relationship Issues and bring happiness with us',
    price: '₹1,299',
    displayPrice: '₹ 1,299',
    priceNumber: 1299,
    image: '/services/love-relationship.webp',
    badge: 'Relationship',
    badgeType: 'relationship',
    durationMinutes: 60,
    durationDisplay: '60 mins',
    specialistDisplay: 'Relationship Expert',
    unitDisplay: '/ session',
    filterCategory: 'marriage',
  },
  {
    id: 'grah_pravesh_vaastu',
    categoryTag: 'GRAH PRAVESH & VASTU',
    categoryKey: 'vastu',
    title: 'Grah Pravesh Poojan & Vastu Shanti',
    displayTitle: 'Grah Pravesh Poojan & Vastu Shanti',
    pandit: 'Acharya Sourabh Swami & Karamkand Mandali',
    desc: 'Experience the ancient harmony of Grah Pravesh Poojan & Vastu Shanti services, intertwining celestial energies with architectural balance',
    displayDesc: 'Experience the ancient harmony of Grah Pravesh Poojan & Vastu Shanti services, intertwining celestial energies with architectural balance',
    price: '₹3,499',
    displayPrice: '₹ 3,499',
    priceNumber: 3499,
    image: '/services/grah-pravesh.jpg',
    badge: 'Pooja Services',
    badgeType: 'pooja',
    durationMinutes: 150,
    durationDisplay: '2-3 hrs',
    specialistDisplay: 'Puja Specialist',
    unitDisplay: '/ pooja',
    filterCategory: 'pooja',
  },
  {
    id: 'birth_chart_kundli',
    categoryTag: 'VEDIC ASTROLOGY',
    categoryKey: 'astrology',
    title: 'Birth Chart',
    displayTitle: 'Birth Chart',
    pandit: 'Dr. Pandit Vishal Dubey Ji',
    desc: 'Astrology Birth Charts to find planetary position at the time of your birth. Get Rasi Chart or Birth Chart based on Vedic Astrology.',
    displayDesc: 'Astrology Birth Charts to find planetary position at the time of your birth. Get Rasi Chart or Birth Chart based on Vedic Astrology.',
    price: '₹1,199',
    displayPrice: '₹ 1,199',
    priceNumber: 1199,
    image: '/services/kundli.jpg',
    badge: 'Kundali',
    badgeType: 'kundali',
    durationMinutes: 45,
    durationDisplay: '45 mins',
    specialistDisplay: 'Expert Astrologers',
    unitDisplay: '/ session',
    filterCategory: 'astrology',
  },
  {
    id: 'mangal_dosh_shanti',
    categoryTag: 'DOSH SHANTI',
    categoryKey: 'pooja',
    title: 'Mangal Dosh Shanti',
    displayTitle: 'Mangal Dosh Shanti',
    pandit: 'Acharya Sourabh Swami Ji',
    desc: "Mangal Dosh Shanti Pooja is a Hindu ritual performed to alleviate the negative effects of Mangal or Mars in one's horoscope. problems related to marriage, career, health",
    displayDesc: "Mangal Dosh Shanti Pooja is a Hindu ritual performed to alleviate the negative effects of Mangal or Mars in one's horoscope. problems related to marriage, career, health",
    price: '₹2,999',
    displayPrice: '₹ 2,999',
    priceNumber: 2999,
    image: '/services/mangal-dosh.webp',
    badge: 'Pooja Services',
    badgeType: 'pooja',
    durationMinutes: 150,
    durationDisplay: '2-3 hrs',
    specialistDisplay: 'Puja Specialist',
    unitDisplay: '/ pooja',
    filterCategory: 'pooja',
  },
  {
    id: 'navgrah_shanti_poojan',
    categoryTag: 'VEDIC YAGYA & POOJA',
    categoryKey: 'pooja',
    title: 'NavGrah Shanti Poojan',
    displayTitle: 'NavGrah Shanti Poojan',
    pandit: 'Vedic Acharyas of AstroVD Yagyashala',
    desc: 'NavGrah Shanti Poojan is the Pooja performed based on the planetary positions in the Horoscope. We fix planetary positions of Grah (dosha) of any person',
    displayDesc: 'NavGrah Shanti Poojan is the Pooja performed based on the planetary positions in the Horoscope. We fix planetary positions of Grah (dosha) of any person',
    price: '₹5,500',
    displayPrice: '₹ 5,500',
    priceNumber: 5500,
    image: '/services/navgrah-shanti.jpg',
    badge: 'Highly Recommended',
    durationMinutes: 60,
    durationDisplay: '60 mins',
    specialistDisplay: 'Puja Specialist',
    unitDisplay: '/ pooja',
    filterCategory: 'pooja',
  },
  {
    id: 'free_birth_chart_baby_girl',
    categoryTag: 'SACRED BLESSING',
    categoryKey: 'astrology',
    title: 'Free Birth Chart for Baby Girl',
    displayTitle: 'Free Birth Chart for Baby Girl',
    pandit: 'Dr. Pandit Vishal Dubey (Kanya Seva Sankalp)',
    desc: 'A free birth chart for a baby girl below 9 years old provides a comprehensive snapshot of her astrological makeup',
    displayDesc: 'A free birth chart for a baby girl below 9 years old provides a comprehensive snapshot of her astrological makeup',
    price: '100% FREE',
    displayPrice: '100% FREE',
    priceNumber: 0,
    image: '/services/baby-girl-kundli.jpg',
    badge: 'Divine Free Initiative',
    isSpecial: true,
    durationMinutes: 20,
    durationDisplay: '20 mins',
    specialistDisplay: 'Kanya Seva',
    unitDisplay: '/ seva',
    filterCategory: 'astrology',
  },
  {
    id: 'booking_for_pooja',
    categoryTag: 'VEDIC YAGYA & POOJA',
    categoryKey: 'pooja',
    title: 'Booking for Pooja',
    displayTitle: 'Booking for Pooja',
    pandit: 'Shree Ganesh Vidyapith Pandits',
    desc: 'Pooja Services like performing Vedic Rituals, Religious Ceremonies, Vastu Yagya and many more. We provide the best experienced at your place to do pooja',
    displayDesc: 'Pooja Services like performing Vedic Rituals, Religious Ceremonies, Vastu Yagya and many more. We provide the best experienced at your place to do pooja',
    price: '₹3,100',
    displayPrice: '₹ 3,100',
    priceNumber: 3100,
    image: '/services/puja.jpg',
    durationMinutes: 45,
    durationDisplay: '45 mins',
    specialistDisplay: 'Puja Specialist',
    unitDisplay: '/ pooja',
    filterCategory: 'pooja',
  },
  {
    id: 'vastu_consultation',
    categoryTag: 'VASTU SHASTRA',
    categoryKey: 'vastu',
    title: 'Vastu Consultation',
    displayTitle: 'Vastu Consultation',
    pandit: 'Dr. Pandit Vishal Dubey (Vastu Shastri)',
    desc: 'The Vastu consultants suggest some particular positioning and directional rules which prove to be helpful in forming positive energy at every corner of the building.',
    displayDesc: 'The Vastu consultants suggest some particular positioning and directional rules which prove to be helpful in forming positive energy at every corner of the building.',
    price: '₹3,500',
    displayPrice: '₹ 3,500',
    priceNumber: 3500,
    image: '/services/vastu-consultation.jpg',
    durationMinutes: 45,
    durationDisplay: '45 mins',
    specialistDisplay: 'Vastu Specialist',
    unitDisplay: '/ session',
    filterCategory: 'vastu',
  },
  {
    id: 'tarot_card_reading',
    categoryTag: 'INTUITIVE TAROT',
    categoryKey: 'divination',
    title: 'Tarot Card reading',
    displayTitle: 'Tarot Card reading',
    pandit: 'Madhuri Dubey (Tarot & Spiritual Guide)',
    desc: 'Tarot card reading is a form of cartomancy whereby practitioners use tarot cards to purportedly gain insight into the past, present or future.',
    displayDesc: 'Tarot card reading is a form of cartomancy whereby practitioners use tarot cards to purportedly gain insight into the past, present or future.',
    price: '₹1,500',
    displayPrice: '₹ 1,500',
    priceNumber: 1500,
    image: '/services/tarot-reading.jpg',
    durationMinutes: 30,
    durationDisplay: '30 mins',
    specialistDisplay: 'Tarot Guide',
    unitDisplay: '/ session',
    filterCategory: 'divination',
  },
  {
    id: 'pendulum_dowsing',
    categoryTag: 'ENERGY HEALING',
    categoryKey: 'divination',
    title: 'Pendulum Dowsing',
    displayTitle: 'Pendulum Dowsing',
    pandit: 'Madhuri Dubey & AstroVD Team',
    desc: 'The pendulum is a tool that bridges the gap between the logical left brain and the intuitive right brain. find the answer and locate objects and energy centers in the earth.',
    displayDesc: 'The pendulum is a tool that bridges the gap between the logical left brain and the intuitive right brain. find the answer and locate objects and energy centers in the earth.',
    price: '₹1,100',
    displayPrice: '₹ 1,100',
    priceNumber: 1100,
    image: '/services/pendulum-dowsing.webp',
    durationMinutes: 20,
    durationDisplay: '20 mins',
    specialistDisplay: 'Energy Healer',
    unitDisplay: '/ session',
    filterCategory: 'divination',
  },
  {
    id: 'annual_chart_varshaphal',
    categoryTag: 'VEDIC ASTROLOGY',
    categoryKey: 'astrology',
    title: 'Annual Chart',
    displayTitle: 'Annual Chart',
    pandit: 'Dr. Pandit Vishal Dubey',
    desc: 'The Annual horoscope report gives you clear indications of "What the coming year has in store for you? and got to know which period is the luckiest for you"',
    displayDesc: 'The Annual horoscope report gives you clear indications of "What the coming year has in store for you? and got to know which period is the luckiest for you"',
    price: '₹2,500',
    displayPrice: '₹ 2,500',
    priceNumber: 2500,
    image: '/services/varshaphal-chart.webp',
    durationMinutes: 30,
    durationDisplay: '30 mins',
    specialistDisplay: 'Expert Astrologers',
    unitDisplay: '/ report',
    filterCategory: 'astrology',
  },
  {
    id: 'lucky_gem_stone',
    categoryTag: 'RATNA PARIKSHAN',
    categoryKey: 'divination',
    title: 'Lucky Gem Stone',
    displayTitle: 'Lucky Gem Stone',
    pandit: 'Acharya Sourabh Swami & Dr. Vishal Dubey',
    desc: 'Lucky Gem stone can bring wealth, romance, health, protection, and what we desire. Stones that bring good luck and wealth.',
    displayDesc: 'Lucky Gem stone can bring wealth, romance, health, protection, and what we desire. Stones that bring good luck and wealth.',
    price: '₹1,200',
    displayPrice: '₹ 1,200',
    priceNumber: 1200,
    image: '/services/gemstones.jpg',
    durationMinutes: 20,
    durationDisplay: '20 mins',
    specialistDisplay: 'Gem Specialist',
    unitDisplay: '/ session',
    filterCategory: 'divination',
  },
  {
    id: 'detailed_kundali_hardcopy',
    categoryTag: 'JANAMPATRIKA',
    categoryKey: 'astrology',
    title: 'Detailed Kundali Hardcopy',
    displayTitle: 'Detailed Kundali Hardcopy',
    pandit: 'Dr. Pandit Vishal Dubey (Jyotishacharya)',
    desc: 'Get Janampatrika or Kundali made for yourself or your child. In India, it is a common tradition to create this document which will give all details',
    displayDesc: 'Get Janampatrika or Kundali made for yourself or your child. In India, it is a common tradition to create this document which will give all details',
    price: '₹1,500',
    displayPrice: '₹ 1,500',
    priceNumber: 1500,
    image: '/services/detailed-kundali-hardcopy.jpg',
    badge: 'Hardcopy Delivery',
    durationMinutes: 45,
    durationDisplay: '45 mins',
    specialistDisplay: 'Expert Astrologers',
    unitDisplay: '/ kundali',
    filterCategory: 'astrology',
  },
  {
    id: 'education_in_astrology',
    categoryTag: 'VEDIC COURSES',
    categoryKey: 'education',
    title: 'Education in Astrology',
    displayTitle: 'Education in Astrology',
    pandit: 'Dr. Pandit Vishal Dubey (PhD, Jyotishacharya)',
    desc: 'Unlock the secrets of the cosmos with our astrology education courses. Explore celestial alignments, planetary influences, and chart interpretation for deeper self-awareness and understanding',
    displayDesc: 'Unlock the secrets of the cosmos with our astrology education courses. Explore celestial alignments, planetary influences, and chart interpretation for deeper self-awareness and understanding',
    price: '₹4,999',
    displayPrice: '₹ 4,999',
    priceNumber: 4999,
    image: '/services/education-in-astrology.jpg',
    badge: 'Certified Course',
    durationMinutes: 60,
    durationDisplay: '60 mins',
    specialistDisplay: 'Astrology Faculty',
    unitDisplay: '/ course',
    filterCategory: 'education',
  },
  {
    id: 'hypnotism',
    categoryTag: 'SUBCONSCIOUS MIND',
    categoryKey: 'divination',
    title: 'Hypnotism (Vashikaran)',
    displayTitle: 'Hypnotism (Vashikaran)',
    pandit: 'Dr. Pandit Vishal Dubey (Certified Hypnotherapist)',
    desc: 'Hypnotism process is basically the attraction process to control mind of someone else according to your thoughts and ideas.',
    displayDesc: 'Hypnotism process is basically the attraction process to control mind of someone else according to your thoughts and ideas.',
    price: '₹3,500',
    displayPrice: '₹ 3,500',
    priceNumber: 3500,
    image: '/services/hypnotism-therapy.jpg',
    durationMinutes: 45,
    durationDisplay: '45 mins',
    specialistDisplay: 'Hypnotherapist',
    unitDisplay: '/ session',
    filterCategory: 'divination',
  },
  {
    id: 'grahan_shanti_surya_chandra',
    categoryTag: 'DOSH SHANTI',
    categoryKey: 'pooja',
    title: 'Grahan Shanti Surya/Chandra',
    displayTitle: 'Grahan Shanti Surya/Chandra',
    pandit: 'Vedic Pandits',
    desc: 'Helps to reduce the negative effects or the Malefic effect of the Yuti. · Helps to overcome bad relations among family, It can be really helpful in curing For freedom from diseases.',
    displayDesc: 'Helps to reduce the negative effects or the Malefic effect of the Yuti. · Helps to overcome bad relations among family, It can be really helpful in curing For freedom from diseases.',
    price: '₹4,500',
    displayPrice: '₹ 4,500',
    priceNumber: 4500,
    image: '/services/grahan-shanti.jpg',
    durationMinutes: 45,
    durationDisplay: '45 mins',
    specialistDisplay: 'Puja Specialist',
    unitDisplay: '/ pooja',
    filterCategory: 'pooja',
  },
  {
    id: 'kaal_sarp_dhosh_shanti',
    categoryTag: 'DOSH SHANTI',
    categoryKey: 'pooja',
    title: 'Kaal Sarp Dosh shanti',
    displayTitle: 'Kaal Sarp Dosh shanti',
    pandit: 'Acharya Sourabh Swami Ji',
    desc: "Kaal Sarp Dosh is considered to be one of the most intense and concerning Dosh present in someone's horoscope.",
    displayDesc: "Kaal Sarp Dosh is considered to be one of the most intense and concerning Dosh present in someone's horoscope.",
    price: '₹5,100',
    displayPrice: '₹ 5,100',
    priceNumber: 5100,
    image: '/services/kaal-sarp-dosh.jpg',
    badge: 'Life-Transforming',
    durationMinutes: 60,
    durationDisplay: '60 mins',
    specialistDisplay: 'Puja Specialist',
    unitDisplay: '/ pooja',
    filterCategory: 'pooja',
  },
  {
    id: 'chandal_dosh_shanti',
    categoryTag: 'DOSH SHANTI',
    categoryKey: 'pooja',
    title: 'Chandal Dosh Shanti',
    displayTitle: 'Chandal Dosh Shanti',
    pandit: 'Pandit Ji (Karamkand Specialist)',
    desc: 'Chandal Dosh Shanti helps to attain happy life and enables a person to focus, maintain a happy relationship. Key Insights',
    displayDesc: 'Chandal Dosh Shanti helps to attain happy life and enables a person to focus, maintain a happy relationship. Key Insights',
    price: '₹4,100',
    displayPrice: '₹ 4,100',
    priceNumber: 4100,
    image: '/services/chandal-dosh.webp',
    durationMinutes: 45,
    durationDisplay: '45 mins',
    specialistDisplay: 'Puja Specialist',
    unitDisplay: '/ pooja',
    filterCategory: 'pooja',
  },
  {
    id: 'lucky_number',
    categoryTag: 'NUMEROLOGY & ANK VIDYA',
    categoryKey: 'divination',
    title: 'Lucky number',
    displayTitle: 'Lucky number',
    pandit: 'Dr. Pandit Vishal Dubey',
    desc: 'Lucky number is an extremely sacred Yantra to seek blessings from the Indian Gods and Goddesses, safeguard the home',
    displayDesc: 'Lucky number is an extremely sacred Yantra to seek blessings from the Indian Gods and Goddesses, safeguard the home',
    price: '₹999',
    displayPrice: '₹ 999',
    priceNumber: 999,
    image: '/services/lucky-number.webp',
    durationMinutes: 20,
    durationDisplay: '20 mins',
    specialistDisplay: 'Numerologist',
    unitDisplay: '/ report',
    filterCategory: 'divination',
  },
  {
    id: 'know_your_lucky_color',
    categoryTag: 'COLOR & COSMIC THERAPY',
    categoryKey: 'divination',
    title: 'Know your lucky colour',
    displayTitle: 'Know your lucky colour',
    pandit: 'Dr. Pandit Vishal Dubey',
    desc: 'The annual horoscope report gives you clear indications of "What the coming year has in store for you? and got to know which period is the luckiest for you"',
    displayDesc: 'The annual horoscope report gives you clear indications of "What the coming year has in store for you? and got to know which period is the luckiest for you"',
    price: '₹750',
    displayPrice: '₹ 750',
    priceNumber: 750,
    image: '/services/lucky-color.webp',
    durationMinutes: 20,
    durationDisplay: '20 mins',
    specialistDisplay: 'Color Specialist',
    unitDisplay: '/ report',
    filterCategory: 'divination',
  },
  {
    id: 'shat_chandi_path',
    categoryTag: 'MAHA ANUSHTHAN',
    categoryKey: 'pooja',
    title: 'Shat Chandi Path (Complete)',
    displayTitle: 'Shat Chandi Path (Complete)',
    pandit: '11 Initiated Vedic Brahmins',
    desc: 'The Shat Chandi Path is a very powerful and unique ritual having Saptashati mantras. This Anushthan is an act to get blessings and merits from the Divine Mother',
    displayDesc: 'The Shat Chandi Path is a very powerful and unique ritual having Saptashati mantras. This Anushthan is an act to get blessings and merits from the Divine Mother',
    price: '₹21,000',
    displayPrice: '₹ 21,000',
    priceNumber: 21000,
    image: '/services/shat-chandi.webp',
    badge: 'Supreme Maha Yagya',
    durationMinutes: 90,
    durationDisplay: '90 mins',
    specialistDisplay: 'Puja Specialist',
    unitDisplay: '/ pooja',
    filterCategory: 'pooja',
  },
  {
    id: 'angrarak_dosh_shanti',
    categoryTag: 'DOSH SHANTI',
    categoryKey: 'pooja',
    title: 'Angarak Dosh Shanti',
    displayTitle: 'Angarak Dosh Shanti',
    pandit: 'Acharya Sourabh Swami Ji',
    desc: 'Angarak Dosha Shanti Pooja is a very powerful process and it generates a considerable amount of positive energy. By doing this, all your important work gets accomplished',
    displayDesc: 'Angarak Dosha Shanti Pooja is a very powerful process and it generates a considerable amount of positive energy. By doing this, all your important work gets accomplished',
    price: '₹4,500',
    displayPrice: '₹ 4,500',
    priceNumber: 4500,
    image: '/services/angarak-dosh.webp',
    durationMinutes: 45,
    durationDisplay: '45 mins',
    specialistDisplay: 'Puja Specialist',
    unitDisplay: '/ pooja',
    filterCategory: 'pooja',
  },
  {
    id: 'ark_vivah_kumbh_vivah',
    categoryTag: 'RITUAL & REMEDY',
    categoryKey: 'pooja',
    title: 'Ark vivah / Kumbh Vivah',
    displayTitle: 'Ark vivah / Kumbh Vivah',
    pandit: 'Pandit Ji (Karamkand Specialist)',
    desc: 'Ark Vivah/Kumbh Vivah is performed for males & Female who have Manglik Dosh or have a Second Marriage Yog in their horoscope it removes the bad impact from after marriage life.',
    displayDesc: 'Ark Vivah/Kumbh Vivah is performed for males & Female who have Manglik Dosh or have a Second Marriage Yog in their horoscope it removes the bad impact from after marriage life.',
    price: '₹6,500',
    displayPrice: '₹ 6,500',
    priceNumber: 6500,
    image: '/services/ark-kumbh-vivah.webp',
    durationMinutes: 60,
    durationDisplay: '60 mins',
    specialistDisplay: 'Puja Specialist',
    unitDisplay: '/ pooja',
    filterCategory: 'pooja',
  },
  {
    id: 'shreee_yantra_sthapana',
    categoryTag: 'SACRED TANTRA & VAASTU',
    categoryKey: 'vastu',
    title: 'Shree Yantra Sthapana',
    displayTitle: 'Shree Yantra Sthapana',
    pandit: 'Dr. Pandit Vishal Dubey & Acharyas',
    desc: 'It gives relief from all sufferings and provide wealth and good fortune. Shri Yantra is composed of nine independent triangles',
    displayDesc: 'It gives relief from all sufferings and provide wealth and good fortune. Shri Yantra is composed of nine independent triangles',
    price: '₹3,500',
    displayPrice: '₹ 3,500',
    priceNumber: 3500,
    image: '/services/shree-yantra-service.webp',
    durationMinutes: 45,
    durationDisplay: '45 mins',
    specialistDisplay: 'Puja Specialist',
    unitDisplay: '/ pooja',
    filterCategory: 'vastu',
  },
  {
    id: 'personal_appointment',
    categoryTag: 'EXCLUSIVE GUIDANCE',
    categoryKey: 'astrology',
    title: 'Personal Appointment',
    displayTitle: 'Personal Appointment',
    pandit: 'Dr. Pandit Vishal Dubey (Face to Face)',
    desc: 'Book an appointment for yourself to get a best solution for your questions',
    displayDesc: 'Book an appointment for yourself to get a best solution for your questions',
    price: '₹5,000',
    displayPrice: '₹ 5,000',
    priceNumber: 5000,
    image: '/services/personal-appointment.webp',
    badge: 'VIP In-Person',
    durationMinutes: 45,
    durationDisplay: '45 mins',
    specialistDisplay: 'Personal Consultation',
    unitDisplay: '/ session',
    filterCategory: 'astrology',
  },
  {
    id: 'nav_chandi_path',
    categoryTag: 'SACRED DEVI POOJA',
    categoryKey: 'pooja',
    title: 'Nav Chandi Path',
    displayTitle: 'Nav Chandi Path',
    pandit: 'Vedic Vidvat Parishad Acharyas',
    desc: 'The Nav Chandi Paath is a unique sacrificial rite involving powerful Saptashati mantras.',
    displayDesc: 'The Nav Chandi Paath is a unique sacrificial rite involving powerful Saptashati mantras.',
    price: '₹7,500',
    displayPrice: '₹ 7,500',
    priceNumber: 7500,
    image: '/services/nav-chandi.webp',
    durationMinutes: 60,
    durationDisplay: '60 mins',
    specialistDisplay: 'Puja Specialist',
    unitDisplay: '/ pooja',
    filterCategory: 'pooja',
  },
  {
    id: 'aura_scanning',
    categoryTag: 'BIO-ENERGY & CHAKRA',
    categoryKey: 'divination',
    title: 'Aura Scanning',
    displayTitle: 'Aura Scanning',
    pandit: 'Dr. Pandit Vishal Dubey & Energy Masters',
    desc: 'A psychological analysis of the personality to assess the dominant factors required to be worked upon, such as fear, anger, greed, etc.',
    displayDesc: 'A psychological analysis of the personality to assess the dominant factors required to be worked upon, such as fear, anger, greed, etc.',
    price: '₹2,500',
    displayPrice: '₹ 2,500',
    priceNumber: 2500,
    image: '/services/aura-scanning.jpg',
    durationMinutes: 30,
    durationDisplay: '30 mins',
    specialistDisplay: 'Aura Master',
    unitDisplay: '/ session',
    filterCategory: 'divination',
  },
];

export function getServiceById(id: string): ServiceItem | undefined {
  if (id === 'general_consultation') {
    return GENERAL_CONSULTATION;
  }
  return SERVICES_CATALOGUE.find((s) => s.id === id);
}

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

export const DEFAULT_GURUJI_MEET_LINK = 'https://meet.google.com/bef-dybz-ziu';

const LEGACY_INVALID_LINKS = new Set([
  'https://meet.google.com/zrg-vfdz-jky',
  'https://meet.google.com/meet/hui-smdn-gtp',
]);

export function formatGoogleMeetLink(bookingId?: string): string {
  if (bookingId && bookingId.trim().startsWith('http')) {
    const trimmed = bookingId.trim();
    if (!LEGACY_INVALID_LINKS.has(trimmed)) {
      return trimmed;
    }
  }
  const proc = typeof globalThis !== 'undefined' ? (globalThis as any).process : undefined;
  const configured = proc?.env
    ? (proc.env.NEXT_PUBLIC_MEETING_LINK || proc.env.MEETING_LINK || proc.env.NEXT_PUBLIC_GURUJI_MEET_LINK || proc.env.GURUJI_MEET_LINK)
    : undefined;
  if (configured && configured.trim().startsWith('http')) {
    return configured.trim();
  }
  return DEFAULT_GURUJI_MEET_LINK;
}

export interface MeetingTimeStatus {
  isJoinable: boolean;
  hasEnded: boolean;
  isUpcoming: boolean;
  diffMinutes: number;
}

export function getMeetingTimeStatus(
  dateStr?: string,
  timeStr?: string,
  durationMinutes = 30
): MeetingTimeStatus {
  if (!dateStr || !timeStr) {
    return { isJoinable: false, hasEnded: false, isUpcoming: true, diffMinutes: 999999 };
  }

  const match = timeStr.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) {
    return { isJoinable: false, hasEnded: false, isUpcoming: true, diffMinutes: 999999 };
  }

  let hours = parseInt(match[1], 10);
  const minutes = parseInt(match[2], 10);
  const period = match[3].toUpperCase();
  if (period === 'PM' && hours < 12) hours += 12;
  if (period === 'AM' && hours === 12) hours = 0;

  const [year, month, day] = dateStr.split('-').map(Number);
  const meetingStartTime = new Date(year, month - 1, day, hours, minutes, 0, 0).getTime();
  const now = Date.now();

  const fiveMinutesMs = 5 * 60 * 1000;
  const sessionDurationMs = (durationMinutes || 30) * 60 * 1000;
  const meetingEndTime = meetingStartTime + sessionDurationMs;

  const enableTime = meetingStartTime - fiveMinutesMs;
  const diffMinutes = Math.round((meetingStartTime - now) / (60 * 1000));

  // Button unlocks exactly 5 minutes before scheduled session and stays available through the session + 15 min buffer
  const isJoinable = now >= enableTime && now <= meetingEndTime + 15 * 60 * 1000;
  const hasEnded = now > meetingEndTime + 15 * 60 * 1000;
  const isUpcoming = now < enableTime;

  return {
    isJoinable,
    hasEnded,
    isUpcoming,
    diffMinutes,
  };
}
