import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { PRODUCTS_CATALOG } from '../../../data/products';
import { ProductDetailClient } from './ProductDetailClient';

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://astrovd.com').replace(/\/+$/, '');
const BACKEND_URL = (process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5001/api').replace(/\/api\/?$/, '');

async function fetchBackendProductById(id: string) {
  try {
    const res = await fetch(`${BACKEND_URL}/api/products/${encodeURIComponent(id)}`, {
      cache: 'no-store',
    });
    if (res.ok) {
      const data = await res.json();
      if (data && data.id) return data;
    }
  } catch {
    // Fallback to static catalog if backend is unreachable
  }
  return (
    PRODUCTS_CATALOG.find(
      (p) =>
        p.id.toLowerCase() === id.toLowerCase() ||
        p.id.toLowerCase() === id.toLowerCase().replace(/-/g, '_') ||
        (p.slug && p.slug.toLowerCase() === id.toLowerCase()) ||
        p.name.toLowerCase().replace(/\s+/g, '-') === id.toLowerCase()
    ) || null
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const product = await fetchBackendProductById(id);

  if (!product) {
    return {
      title: 'Sacred Product Not Found | AstroVD',
      description: 'The requested consecrated talisman or bracelet could not be found.',
    };
  }

  const cleanTitle = product.name;
  const cleanDesc = product.desc;
  const pageUrl = `${SITE_URL}/products/${product.id}`;
  const imgUrl = product.image.startsWith('http') ? product.image : `${SITE_URL}${product.image}`;

  return {
    title: `${cleanTitle} | Lab-Certified Consecrated Vedic Item | AstroVD Varanasi`,
    description: cleanDesc,
    alternates: {
      canonical: pageUrl,
    },
    openGraph: {
      title: `${cleanTitle} • 100% Authentic Consecrated Vedic Relic`,
      description: cleanDesc,
      url: pageUrl,
      siteName: 'AstroVD',
      type: 'website',
      images: [
        {
          url: imgUrl,
          width: 800,
          height: 800,
          alt: cleanTitle,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${cleanTitle} • AstroVD`,
      description: cleanDesc,
      images: [imgUrl],
    },
    other: {
      'geo.region': 'IN-UP',
      'geo.placename': 'Varanasi, Uttar Pradesh, India',
      'geo.position': '25.3176;82.9739',
      ICBM: '25.3176, 82.9739',
    },
  };
}

interface ProductPageProps {
  params: Promise<{ id: string }>;
}

async function ProductDetailWrapper({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const product = await fetchBackendProductById(id);

  if (!product) {
    return <ProductDetailClient productId={id} initialProduct={null} />;
  }

  const numericPrice = typeof product.price === 'number'
    ? product.price
    : parseInt(String(product.price).replace(/[^0-9]/g, ''), 10) || 0;

  const imgUrl = product.image.startsWith('http') ? product.image : `${SITE_URL}${product.image}`;

  // Rich JSON-LD Schemas (Product + BreadcrumbList) for SEO, AEO & GEO
  const productSchema = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    '@id': `${SITE_URL}/products/${product.id}#product`,
    name: product.name,
    image: [imgUrl],
    description: product.desc,
    sku: `ASTROVD-${product.id.toUpperCase()}`,
    mpn: product.id,
    brand: {
      '@type': 'Brand',
      name: 'AstroVD',
    },
    offers: {
      '@type': 'Offer',
      url: `${SITE_URL}/products/${product.id}`,
      priceCurrency: 'INR',
      price: numericPrice,
      priceValidUntil: '2027-12-31',
      itemCondition: 'https://schema.org/NewCondition',
      availability: 'https://schema.org/InStock',
      seller: {
        '@type': 'Organization',
        name: 'AstroVD • Dr. Pandit Vishal Dubey',
      },
    },
    aggregateRating: {
      '@type': 'AggregateRating',
      ratingValue: '4.9',
      reviewCount: '420',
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
        name: 'Consecrated Products',
        item: `${SITE_URL}/products`,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: product.name,
        item: `${SITE_URL}/products/${product.id}`,
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <ProductDetailClient productId={id} initialProduct={product} />
    </>
  );
}

export default function ProductDetailPage({ params }: ProductPageProps) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#FAF7F2] flex items-center justify-center">
          <div className="w-12 h-12 rounded-full border-4 border-amber-300 border-t-[#5B0D15] animate-spin" />
        </div>
      }
    >
      <ProductDetailWrapper params={params} />
    </Suspense>
  );
}
