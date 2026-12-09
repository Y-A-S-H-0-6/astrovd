import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { INITIAL_BLOG_ITEMS, getBlogPostById, getBlogSlug } from '../data/blog-items';
import { BlogDetailClient } from './BlogDetailClient';

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://astrovd.com').replace(/\/+$/, '');

export async function generateStaticParams() {
  return INITIAL_BLOG_ITEMS.map((post) => ({
    slug: getBlogSlug(post),
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = getBlogPostById(slug);

  if (!post) {
    return {
      title: 'Article Not Found | AstroVD Sacred Wisdom',
      description: 'Read authentic Vedic astrology, planetary transits, and remedial spiritual guidance.',
    };
  }

  const canonicalSlug = getBlogSlug(post);
  const pageUrl = `${SITE_URL}/blog/${canonicalSlug}`;
  const imageAbs = post.image.startsWith('http') ? post.image : `${SITE_URL}${post.image}`;

  return {
    title: `${post.title} | AstroVD Vedic Articles`,
    description: post.excerpt,
    alternates: {
      canonical: pageUrl,
    },
    openGraph: {
      title: `${post.title} • AstroVD`,
      description: post.excerpt,
      url: pageUrl,
      siteName: 'AstroVD',
      type: 'article',
      publishedTime: post.date,
      authors: [post.author],
      images: [
        {
          url: imageAbs,
          width: 1200,
          height: 630,
          alt: post.title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${post.title} | AstroVD`,
      description: post.excerpt,
      images: [imageAbs],
    },
  };
}

interface BlogPageProps {
  params: Promise<{ slug: string }>;
}

async function BlogDetailWrapper({ params }: BlogPageProps) {
  const { slug } = await params;
  const staticPost = getBlogPostById(slug);
  const canonicalSlug = staticPost ? getBlogSlug(staticPost) : slug;
  const imageAbs = staticPost
    ? staticPost.image.startsWith('http')
      ? staticPost.image
      : `${SITE_URL}${staticPost.image}`
    : undefined;

  const jsonLd = staticPost
    ? {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: staticPost.title,
        description: staticPost.excerpt,
        image: imageAbs ? [imageAbs] : undefined,
        datePublished: staticPost.date,
        author: {
          '@type': 'Person',
          name: staticPost.author,
        },
        publisher: {
          '@type': 'Organization',
          name: 'AstroVD',
          url: SITE_URL,
        },
        mainEntityOfPage: {
          '@type': 'WebPage',
          '@id': `${SITE_URL}/blog/${canonicalSlug}`,
        },
      }
    : null;

  return (
    <>
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      )}
      <BlogDetailClient slug={slug} />
    </>
  );
}

export default function BlogDetailPage({ params }: BlogPageProps) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#FAF7F2] text-[#5B0D15]">
          <div className="animate-pulse font-serif text-lg">Loading sacred article...</div>
        </div>
      }
    >
      <BlogDetailWrapper params={params} />
    </Suspense>
  );
}
