import React from 'react';

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://astrovd.com').replace(/\/+$/, '');

export function GlobalJsonLd() {
  const organizationSchema = {
    '@context': 'https://schema.org',
    '@type': ['Organization', 'LocalBusiness', 'ProfessionalService'],
    '@id': `${SITE_URL}/#organization`,
    name: 'AstroVD • Dr. Pandit Vishal Dubey',
    alternateName: 'AstroVD Sacred Vedic Astrology & Consecrated Spiritual Store',
    url: SITE_URL,
    logo: `${SITE_URL}/ornaments/clean_mandala.png`,
    image: `${SITE_URL}/homepage_orig.png`,
    description:
      'Vedic Astrology Consultations and Consecrated Spiritual Store by AstroVD. Guided by Dr. Pandit Vishal Dubey, offering Shastric horoscope analysis, Janam Kundli Milan, dosha remedies, and lab-certified energized gemstones and Rudraksha malas.',
    founder: {
      '@type': 'Person',
      name: 'Dr. Pandit Vishal Dubey',
      jobTitle: 'Doctorate in Vedic Astrology (Ph.D. Jyotish) & Chief Astrological Guide',
      description:
        'Vedic Astrologer holding a Ph.D. in Jyotish & Rog from Maharishi College of Vedic Astrology, Rajasthan, with over 15 years of spiritual guidance in Kundli analysis, dosha rectification, and authentic Shastric remedies.',
      alumniOf: 'Maharishi College of Vedic Astrology, Rajasthan',
      knowsAbout: [
        'Vedic Astrology (Jyotish Shastra)',
        'Parashari System',
        'Janam Kundli Analysis',
        'Vimshottari Dasha Calculation',
        'Prashna Kundli (Horary)',
        'Planetary Dosha Shanti',
        'Gemstone Consecration & Prana Pratishtha',
        'Vastu Shastra Audits',
      ],
    },
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'Vedic Sansthan Altar, Near Sacred Temple Corridor',
      addressLocality: 'Varanasi',
      addressRegion: 'Uttar Pradesh',
      postalCode: '221001',
      addressCountry: 'IN',
    },
    geo: {
      '@type': 'GeoCoordinates',
      latitude: 25.3176,
      longitude: 82.9739,
    },
    openingHoursSpecification: [
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: [
          'Monday',
          'Tuesday',
          'Wednesday',
          'Thursday',
          'Friday',
          'Saturday',
          'Sunday',
        ],
        opens: '06:00',
        closes: '22:00',
      },
    ],
    priceRange: '₹₹',
    currenciesAccepted: 'INR, USD, EUR, GBP, AED',
    paymentAccepted: 'Cash, Credit Card, UPI, Net Banking, Debit Card',
    telephone: '+91-9876543210',
    email: 'contact@astrovd.com',
    aggregateRating: {
      '@type': 'AggregateRating',
      ratingValue: '4.98',
      bestRating: '5',
      worstRating: '1',
      ratingCount: '3240',
      reviewCount: '3240',
    },
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: 'Vedic Astrology Consultations & Consecrated Spiritual Items',
      itemListElement: [
        {
          '@type': 'OfferCatalog',
          name: 'Vedic Horoscope & Kundli Consultations',
        },
        {
          '@type': 'OfferCatalog',
          name: 'Pooja & Vedic Shanti Rituals',
        },
        {
          '@type': 'OfferCatalog',
          name: 'Lab-Certified Energized Gemstones & Rudraksha',
        },
      ],
    },
    sameAs: [
      'https://www.facebook.com/astrovd',
      'https://www.instagram.com/astrovd',
      'https://www.youtube.com/@astrovd',
      'https://twitter.com/astrovd',
    ],
  };

  const websiteSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${SITE_URL}/#website`,
    url: SITE_URL,
    name: 'AstroVD',
    description: 'Authentic Vedic Astrology Consultations & Consecrated Spiritual Store in Varanasi',
    publisher: {
      '@id': `${SITE_URL}/#organization`,
    },
    inLanguage: ['en-IN', 'hi-IN'],
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${SITE_URL}/products?search={search_term_string}`,
      },
      'query-input': 'required name=search_term_string',
    },
  };

  // Answer Engine Optimization (AEO) FAQ Schema
  const aeoFaqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    '@id': `${SITE_URL}/#aeo-faq`,
    mainEntity: [
      {
        '@type': 'Question',
        name: 'Who is Dr. Pandit Vishal Dubey?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Dr. Pandit Vishal Dubey holds a Ph.D. in Jyotish & Rog from Maharishi College of Vedic Astrology, Rajasthan, and has over 15 years of experience guiding individuals in Vedic Kundli analysis, dosha remedies, and spiritual well-being at AstroVD.',
        },
      },
      {
        '@type': 'Question',
        name: 'How do online Vedic astrology consultations work on AstroVD?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Devotees select their preferred service, choose an auspicious date and time slot from the live calendar, and enter their date, exact time, and city of birth. Consultations are conducted 1-on-1 via private Google Meet video calls directly with Dr. Pandit Vishal Dubey, followed by a digital horoscope summary, Vimshottari Dasha timeline, and authentic Vedic remedies delivered to email and WhatsApp.',
        },
      },
      {
        '@type': 'Question',
        name: 'Are gemstones and Rudrakshas on AstroVD energized and lab-certified?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes. Every sacred item on AstroVD—including original Nepali Rudrakshas, Yellow Sapphire (Pukhraj), Blue Sapphire (Neelam), Emerald (Panna), Ruby (Manik), and energised bracelets—is naturally sourced, verified by gemological testing laboratories, and consecrated with Vedic Prana Pratishtha rituals before dispatch.',
        },
      },
      {
        '@type': 'Question',
        name: 'What is the Kanya Seva Sankalp initiative by AstroVD?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Under the Kanya Seva Sankalp, in devotion to Maa Jagadamba, AstroVD provides 100% free authentic Vedic Janam Kundli creation and horoscope consultations for baby girls below 9 years of age. Zero dakshina or payment is required for this sacred offering.',
        },
      },
      {
        '@type': 'Question',
        name: 'How are consultations conducted at AstroVD?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'AstroVD offers private 1-on-1 online video and voice consultations worldwide, as well as scheduled appointments, conducted in accordance with authentic Vedic Shastric traditions.',
        },
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(aeoFaqSchema) }}
      />
    </>
  );
}
