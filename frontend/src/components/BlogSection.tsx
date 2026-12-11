'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Calendar, User, ArrowRight, Clock, BookOpen } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useSocketEvent } from '../context/SocketContext';

interface BlogPost {
  id: string;
  title: string;
  titleHi: string;
  excerpt: string;
  excerptHi: string;
  category: string;
  categoryHi: string;
  author: string;
  authorHi: string;
  date: string;
  dateHi: string;
  readTime: string;
  readTimeHi: string;
  image: string;
}

const blogs: BlogPost[] = [
  {
    id: 'planetary-transits-2026',
    title: 'Major Planetary Transits of 2026 & Their Impact on Your Zodiac',
    titleHi: 'वर्ष 2026 के प्रमुख ग्रह गोचर एवं आपकी राशि पर उनका प्रभाव',
    excerpt: 'Explore how Jupiter and Saturn transit cycles will influence career expansions, relationship commitments, and spiritual awakening this year.',
    excerptHi: 'जानें कि गुरु और शनि के दुर्लभ गोचर चक्र इस वर्ष करियर विस्तार, दांपत्य संबंध एवं आध्यात्मिक प्रगति को कैसे प्रभावित करेंगे।',
    category: 'Vedic Jyotish',
    categoryHi: 'वैदिक ज्योतिष',
    author: 'Dr. Pandit Vishal Dubey',
    authorHi: 'डॉ. पंडित विशाल दुबे',
    date: 'Oct 12, 2026',
    dateHi: '12 अक्टूबर, 2026',
    readTime: '6 min read',
    readTimeHi: '6 मिनट पठन',
    image: '/services/kundli.jpg',
  },
  {
    id: 'tarot-intuition-guide',
    title: 'The Language of the Cards: How Intuitive Tarot Bridges Past & Future',
    titleHi: 'कार्ड्स की दिव्य भाषा: अंतर्ज्ञान व टैरो से भूत व भविष्य का समन्वय',
    excerpt: 'Understanding archetypal symbols in the Major Arcana and discovering how tarot spreads awaken deeper sub-conscious clarity and life direction.',
    excerptHi: 'मेजर अरकाना के प्रतीकों को समझें और जानें कि टैरो स्प्रेड्स अवचेतन मन की स्पष्टता एवं जीवन को सही दिशा कैसे प्रदान करते हैं।',
    category: 'Tarot Wisdom',
    categoryHi: 'टैरो ज्ञान',
    author: 'Madhuri Dubey',
    authorHi: 'माधुरी दुबे',
    date: 'Oct 08, 2026',
    dateHi: '08 अक्टूबर, 2026',
    readTime: '5 min read',
    readTimeHi: '5 मिनट पठन',
    image: '/services/tarot-reading.jpg',
  },
  {
    id: 'gemstone-science-chakras',
    title: 'Vedic Gemstone Therapy: Selecting the Right Stone for Your Kundli',
    titleHi: 'वैदिक रत्न चिकित्सा: अपनी जन्म कुंडली के अनुसार सही रत्न का चयन',
    excerpt: 'Why natural unheated gemstones emit bio-magnetic frequencies that align specific planetary houses and revitalize physical and mental vitality.',
    excerptHi: 'प्राकृतिक शुद्ध रत्न ब्रह्मांडीय किरणों को अवशोषित कर कुंडली के दुर्बल ग्रहों को बलवान बनाते हैं और शारीरिक व मानसिक ऊर्जा का संचार करते हैं।',
    category: 'Remedies & Gems',
    categoryHi: 'रत्न एवं उपाय',
    author: 'Acharya Sourabh Swami',
    authorHi: 'आचार्य सौरभ स्वामी',
    date: 'Sep 29, 2026',
    dateHi: '29 सितंबर, 2026',
    readTime: '7 min read',
    readTimeHi: '7 मिनट पठन',
    image: '/services/gemstones.jpg',
  },
];

export const BlogSection: React.FC = () => {
  const { t, language } = useLanguage();
  const [liveBlogs, setLiveBlogs] = useState<BlogPost[]>(blogs);
  const backendUrl = (process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5001/api').replace(/\/api\/?$/, '');

  const fetchHomeBlogs = useCallback(async () => {
    try {
      const res = await fetch(`${backendUrl}/api/content/blog?page=1&limit=3`, {
        cache: 'no-store',
      });
      if (!res.ok) return;
      const data = await res.json();
      const postsList = Array.isArray(data) ? data : Array.isArray(data?.posts) ? data.posts : [];
      const published = postsList.filter((p: any) => p && p.isPublished !== false).slice(0, 3);
      if (published.length > 0) {
        setLiveBlogs(
          published.map((p: any) => ({
            id: p.id,
            title: p.title || '',
            titleHi: p.titleHi || p.title || '',
            excerpt: p.excerpt || '',
            excerptHi: p.excerptHi || p.excerpt || '',
            category: p.category || 'Vedic Jyotish',
            categoryHi: p.categoryHi || p.category || 'वैदिक ज्योतिष',
            author: p.author || 'Dr. Pandit Vishal Dubey',
            authorHi: p.authorHi || p.author || 'डॉ. पंडित विशाल दुबे',
            date: p.date || '',
            dateHi: p.dateHi || p.date || '',
            readTime: p.readTime || '5 min read',
            readTimeHi: p.readTimeHi || p.readTime || '5 मिनट पठन',
            image: p.image?.startsWith('/api') ? `${backendUrl}${p.image}` : (p.image || '/services/kundli.jpg'),
          }))
        );
      }
    } catch {
      // Keep fallback static blogs if backend is unavailable
    }
  }, [backendUrl]);

  useEffect(() => {
    fetchHomeBlogs();
  }, [fetchHomeBlogs]);

  useSocketEvent('blogs:changed', () => {
    fetchHomeBlogs();
  });

  return (
    <section id="blog" className="relative w-full bg-gradient-to-b from-[#FFF8EE] via-[#FFF3D6] to-[#FFF8EE] pt-10 sm:pt-12 pb-10 sm:pb-12 px-4 sm:px-6 lg:px-12 overflow-hidden selection:bg-amber-400">
      
      {/* Background Rotating Saffron & Pink Mandalas */}
      <div
        className="mandala-saffron-pink animate-spin-slow absolute top-1/2 -left-32 -translate-y-1/2 w-80 sm:w-[440px] h-80 sm:h-[440px] pointer-events-none select-none"
        style={{ opacity: 0.45 }}
      />
      <div
        className="yantra-saffron-pink animate-spin-slow-reverse absolute top-1/3 -right-32 -translate-y-1/2 w-80 sm:w-[440px] h-80 sm:h-[440px] pointer-events-none select-none"
        style={{ opacity: 0.42 }}
      />

      <div className="max-w-7xl mx-auto space-y-12 relative z-10">
        
        {/* Section Header (Centered) */}
        <div className="text-center max-w-3xl mx-auto space-y-3">
          <h2 className="font-serif text-3xl sm:text-4xl lg:text-[42px] font-bold text-[#7A1F3D] leading-tight underline underline-offset-8 decoration-2 decoration-[#7A1F3D]">
            {t('Blogs & Articles', 'ब्लॉग एवं लेख')}
          </h2>
          <p className="text-xs sm:text-sm text-stone-600 leading-relaxed max-w-xl mx-auto">
            {t(
              'Sacred Vedic wisdom, planetary insights, and spiritual practices written by Varanasi Acharyas.',
              'विद्वान वैदिक आचार्यों द्वारा रचित पावन वैदिक ज्ञान, ग्रह-नक्षत्र विचार एवं आध्यात्मिक लेख।'
            )}
          </p>
        </div>

        {/* Blog Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 md:gap-8">
          {liveBlogs.map((post) => {
            const title = language === 'hi' ? post.titleHi : post.title;
            const excerpt = language === 'hi' ? post.excerptHi : post.excerpt;
            const author = language === 'hi' ? post.authorHi : post.author;
            const date = language === 'hi' ? post.dateHi : post.date;
            const readTime = language === 'hi' ? post.readTimeHi : post.readTime;

            return (
              <article
                key={post.id}
                suppressHydrationWarning
                className="stagger-card rounded-[18px] md:rounded-3xl overflow-hidden bg-white/85 border border-stone-200/80 shadow-sm md:shadow-md md:hover:shadow-xl md:hover:border-stone-300 md:hover:-translate-y-0.5 transition-all duration-300 flex flex-col justify-between group"
              >
                {/* Blog Card Image */}
                <Link href={`/blog/${post.id}`} className="block relative aspect-[2/1] md:aspect-auto md:h-56 w-full overflow-hidden bg-stone-100">
                  <Image
                    src={post.image}
                    alt={title}
                    fill
                    unoptimized
                    sizes="(max-width: 767px) 90vw, (max-width: 1024px) 50vw, 33vw"
                    loading="lazy"
                    className="object-cover object-[center_35%] md:object-center md:group-hover:scale-105 transition-transform duration-500"
                  />
                </Link>

                {/* Content */}
                <div className="p-3.5 md:p-6 flex-1 flex flex-col justify-between space-y-2.5 md:space-y-4">
                  <div className="space-y-1.5 md:space-y-2.5">
                    <div className="hidden md:flex items-center gap-1.5 text-xs text-stone-500 font-medium">
                      <Clock className="w-3.5 h-3.5 text-amber-700" />
                      <span>{readTime}</span>
                    </div>

                    <Link href={`/blog/${post.id}`} className="block text-[#1F1612] visited:text-[#1F1612]">
                      <h3 className="font-serif font-bold text-[16px] leading-[1.3] md:text-xl md:leading-snug text-[#1F1612] visited:text-[#1F1612] md:group-hover:text-[#8B1D2C] transition-colors duration-200 line-clamp-2 md:line-clamp-none">
                        {title}
                      </h3>
                    </Link>

                    <p className="text-[13px] leading-[1.5] md:text-xs text-stone-600 md:leading-relaxed line-clamp-2 md:line-clamp-3">
                      {excerpt}
                    </p>
                  </div>

                  <div className="pt-2.5 md:pt-4 border-t border-stone-100 flex items-center justify-between gap-2.5">
                    <span className="text-[12px] font-serif font-medium text-stone-600 flex-1 min-w-0 line-clamp-2 md:line-clamp-none">
                      {author}
                    </span>
                    <Link
                      href={`/blog/${post.id}`}
                      className="relative shine shine-sm whitespace-nowrap h-10 md:h-auto px-3.5 md:px-4 md:py-1.5 rounded-full bg-[#79243b] md:hover:bg-[#621b2e] border-[1.5px] border-[#FCD34D] md:hover:border-[#FFEAA0] shadow-[0_0_10px_rgba(252,211,77,0.35)] md:hover:shadow-[0_0_16px_rgba(252,211,77,0.6)] flex items-center gap-1.5 md:group-hover:gap-2 transition-all cursor-pointer shrink-0 before:content-[''] before:absolute before:-inset-0.5"
                    >
                      <span className="text-[#FCD34D] md:group-hover:text-[#FEF08A] font-semibold md:font-bold text-[13px] md:text-xs tracking-wide">{t('Read Full Article', 'सम्पूर्ण लेख पढ़ें')}</span>
                      <span className="text-[#FCD34D] font-bold drop-shadow-xs text-[14px]">→</span>
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {/* Explore All Blogs Button Shifted Below Cards */}
        <div className="text-center pt-2 sm:pt-4">
          <Link
            href="/blog"
            className="shine shine-md inline-flex items-center gap-2.5 px-8 py-3.5 rounded-full bg-[#79243b] hover:bg-[#621b2e] border-[1.5px] border-[#FCD34D] hover:border-[#FFEAA0] shadow-[0_0_14px_rgba(252,211,77,0.35)] hover:shadow-[0_0_20px_rgba(252,211,77,0.65)] hover:scale-105 transition-all duration-200 cursor-pointer group"
          >
            <span className="text-[#FCD34D] group-hover:text-[#FEF08A] font-bold text-xs sm:text-sm tracking-wide transition-colors">{t('Explore All Blogs', 'सभी ब्लॉग पढ़ें')}</span>
            <ArrowRight className="w-4 h-4 text-[#FCD34D] group-hover:text-[#FEF08A] group-hover:translate-x-1 transition-all drop-shadow-xs" />
          </Link>
        </div>

      </div>

    </section>
  );
};
