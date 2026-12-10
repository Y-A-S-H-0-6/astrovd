import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { SERVICES_CATALOGUE, getServiceById } from '../../../data/servicesData';
import { ServiceDetailClient } from './ServiceDetailClient';

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://astrovd.com').replace(/\/+$/, '');
const BACKEND_URL = (process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5001/api').replace(/\/api\/?$/, '');

async function fetchBackendServiceById(id: string) {
  try {
    const res = await fetch(`${BACKEND_URL}/api/appointments/services/${encodeURIComponent(id)}`, {
      cache: 'no-store',
    });
    if (res.ok) {
      const data = await res.json();
      if (data && data.id) return data;
    }
  } catch {
    // Fallback to static catalogue if backend is unreachable during SSR
  }
  return (
    getServiceById(id) ||
    SERVICES_CATALOGUE.find(
      (s) =>
        s.id.toLowerCase() === id.toLowerCase() ||
        s.title.toLowerCase().replace(/\s+/g, '_') === id.toLowerCase()
    ) ||
    null
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const service = await fetchBackendServiceById(id);

  if (!service) {
    return {
      title: 'Sacred Service Not Found | AstroVD',
      description: 'The requested authentic Vedic service or ritual could not be found.',
    };
  }

  const cleanTitle = service.displayTitle || service.title;
  const cleanDesc = service.displayDesc || service.desc;
  const pageUrl = `${SITE_URL}/services/${service.id}`;

  return {
    title: `${cleanTitle} | Authentic Vedic Consultation | Dr. Pandit Vishal Dubey`,
    description: cleanDesc,
    alternates: {
      canonical: pageUrl,
    },
    openGraph: {
      title: `${cleanTitle} • AstroVD Vedic Astrology`,
      description: cleanDesc,
      url: pageUrl,
      siteName: 'AstroVD',
      type: 'website',
      images: [
        {
          url: service.image.startsWith('http') ? service.image : `${SITE_URL}${service.image}`,
          width: 800,
          height: 600,
          alt: cleanTitle,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${cleanTitle} • AstroVD`,
      description: cleanDesc,
      images: [service.image.startsWith('http') ? service.image : `${SITE_URL}${service.image}`],
    },
    other: {
      'geo.region': 'IN-UP',
      'geo.placename': 'Varanasi, Uttar Pradesh, India',
      'geo.position': '25.3176;82.9739',
      ICBM: '25.3176, 82.9739',
    },
  };
}

interface ServicePageProps {
  params: Promise<{ id: string }>;
}

async function ServiceDetailWrapper({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const service = await fetchBackendServiceById(id);

  if (!service) {
    return <ServiceDetailClient serviceId={id} initialService={null} />;
  }

  const cleanTitle = service.displayTitle || service.title;
  const cleanDesc = service.displayDesc || service.desc;
  const numericPrice = parseInt(service.price.replace(/[^0-9]/g, ''), 10) || 0;

  // Rich JSON-LD Schemas (Service + BreadcrumbList) for SEO, AEO & GEO
  const serviceSchema = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    '@id': `${SITE_URL}/services/${service.id}#service`,
    name: cleanTitle,
    description: cleanDesc,
    serviceType: service.categoryTag || 'Vedic Astrology Consultation',
    provider: {
      '@type': 'Person',
      name: service.pandit || 'Dr. Pandit Vishal Dubey',
      jobTitle: 'Chief Vedic Astrologer & Gold Medalist Acharya',
      address: {
        '@type': 'PostalAddress',
        addressLocality: 'Varanasi',
        addressRegion: 'Uttar Pradesh',
        addressCountry: 'IN',
      },
    },
    areaServed: {
      '@type': 'AdministrativeArea',
      name: 'Worldwide',
    },
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: 'Online Shastric Consultations',
    },
    offers: {
      '@type': 'Offer',
      price: numericPrice,
      priceCurrency: 'INR',
      availability: 'https://schema.org/InStock',
      url: `${SITE_URL}/services/${service.id}`,
    },
    aggregateRating: {
      '@type': 'AggregateRating',
      ratingValue: '4.98',
      reviewCount: '3240',
      bestRating: '5',
      worstRating: '1',
    },
  };

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: SITE_URL,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Sacred Services',
        item: `${SITE_URL}/services`,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: cleanTitle,
        item: `${SITE_URL}/services/${service.id}`,
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(serviceSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <ServiceDetailClient serviceId={id} initialService={service} />
    </>
  );
}

export default function ServiceDetailPage({ params }: ServicePageProps) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#FAF7F2] flex items-center justify-center">
          <div className="w-12 h-12 rounded-full border-4 border-amber-300 border-t-[#5B0D15] animate-spin" />
        </div>
      }
    >
      <ServiceDetailWrapper params={params} />
    </Suspense>
  );
}
