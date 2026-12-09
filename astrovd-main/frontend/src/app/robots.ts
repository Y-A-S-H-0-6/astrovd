import type { MetadataRoute } from 'next';

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://astrovd.com').replace(/\/+$/, '');

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/admin',
          '/admin/*',
          '/dashboard',
          '/dashboard/*',
          '/cart',
          '/cart/*',
          '/wishlist',
          '/wishlist/*',
          '/checkout',
          '/checkout/*',
          '/login',
          '/signup',
          '/reset-password',
          '/forgot-password',
          '/api/*',
        ],
      },
      // Explicitly allow and prioritize AI search & answer engines for AEO/GEO indexation
      {
        userAgent: [
          'GPTBot',
          'ChatGPT-User',
          'PerplexityBot',
          'ClaudeBot',
          'Google-Extended',
          'Applebot-Extended',
          'cohere-ai',
          'anthropic-ai',
        ],
        allow: [
          '/',
          '/services',
          '/services/*',
          '/products',
          '/products/*',
          '/about',
          '/blog',
          '/blog/*',
          '/gallery',
          '/contact',
          '/privacy-policy',
          '/terms-and-conditions',
          '/shipping-policy',
          '/refund-and-cancellation',
        ],
        disallow: [
          '/admin',
          '/dashboard',
          '/cart',
          '/login',
          '/signup',
          '/api/*',
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
