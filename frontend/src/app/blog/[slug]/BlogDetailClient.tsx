'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useSearchParams } from 'next/navigation';
import {
  Calendar,
  Clock,
  ArrowLeft,
  Share2,
  Check,
  BookOpen,
  ArrowRight,
  ChevronDown,
  Copy,
  List,
  MessageCircle,
} from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { useLanguage } from '@/context/LanguageContext';
import { useSocketEvent } from '@/context/SocketContext';
import { INITIAL_BLOG_ITEMS, getBlogPostById, getBlogSlug } from '../data/blog-items';
import { BlogArticleCard } from '../components/BlogArticleCard';
import type { BlogPostItem } from '../components/BlogManageModal';

interface BlogDetailClientProps {
  slug: string;
}

interface TocHeading {
  id: string;
  text: string;
}

function getAuthorInitials(name: string): string {
  const words = (name || 'AV')
    .replace(/^(Dr\.|Pandit|Pt\.|Acharya)\s+/i, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return 'AV';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[words.length - 1][0]}`.toUpperCase();
}

export function BlogDetailClient({ slug }: BlogDetailClientProps) {
  const { t, language } = useLanguage();
  const searchParams = useSearchParams();
  const initialStatic = useMemo(() => getBlogPostById(slug) || null, [slug]);

  const [post, setPost] = useState<BlogPostItem | null>(initialStatic);
  const [allArticles, setAllArticles] = useState<BlogPostItem[]>(INITIAL_BLOG_ITEMS);
  const [isLoading, setIsLoading] = useState(!initialStatic);
  const [copied, setCopied] = useState(false);
  const [canWebShare, setCanWebShare] = useState(false);
  const [mobileTocOpen, setMobileTocOpen] = useState(false);
  const [shareUrl, setShareUrl] = useState('');
  const articleRef = useRef<HTMLElement | null>(null);

  const backendUrl = (
    process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5001/api'
  ).replace(/\/api\/?$/, '');

  // Preserve category and search query for "Back to all articles"
  const backQuery = useMemo(() => {
    const p = new URLSearchParams();
    const cat = searchParams.get('category');
    const q = searchParams.get('q');
    if (cat && cat !== 'All') p.set('category', cat);
    if (q && q.trim()) p.set('q', q.trim());
    return p.toString();
  }, [searchParams]);

  const backHref = backQuery ? `/blog?${backQuery}` : '/blog';

  // Scroll to top when opening an article
  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
      setShareUrl(window.location.href);
      setCanWebShare(typeof navigator !== 'undefined' && typeof navigator.share === 'function');
    }
  }, [slug]);

  const fetchArticle = React.useCallback(
    async (isMountedRef?: { current: boolean }) => {
      const lookupId = initialStatic?.id || slug;
      try {
        const res = await fetch(
          `${backendUrl}/api/content/blog/${encodeURIComponent(lookupId)}`,
          { cache: 'no-store' }
        );
        if (res.ok) {
          const data = await res.json();
          if (data && data.id && (!isMountedRef || isMountedRef.current)) {
            setPost(data);
            setIsLoading(false);
            return;
          }
        }
      } catch {
        // Fallback to static data / list lookup
      }

      // If slug wasn't in INITIAL_BLOG_ITEMS, check live list by generated slug
      try {
        const listRes = await fetch(`${backendUrl}/api/content/blog?page=1&limit=100`, {
          cache: 'no-store',
        });
        if (listRes.ok) {
          const json = await listRes.json();
          const items: BlogPostItem[] = Array.isArray(json?.data) ? json.data : [];
          if (items.length > 0 && (!isMountedRef || isMountedRef.current)) {
            setAllArticles(items);
            const clean = decodeURIComponent(slug).trim().toLowerCase();
            const found = items.find(
              (item) =>
                item.id.toLowerCase() === clean ||
                getBlogSlug(item) === clean
            );
            if (found) {
              setPost(found);
              setIsLoading(false);
              return;
            }
          }
        }
      } catch {
        // Ignore network errors
      }

      if (!isMountedRef || isMountedRef.current) {
        const fallback = getBlogPostById(slug);
        setPost(fallback || null);
        setIsLoading(false);
      }
    },
    [backendUrl, initialStatic?.id, slug]
  );

  useEffect(() => {
    const mountedRef = { current: true };
    fetchArticle(mountedRef);
    return () => {
      mountedRef.current = false;
    };
  }, [fetchArticle]);

  useSocketEvent('blogs:changed', () => {
    fetchArticle();
  });

  const title = post ? (language === 'hi' && post.titleHi ? post.titleHi : post.title) : '';
  const category = post
    ? language === 'hi' && post.categoryHi
      ? post.categoryHi
      : post.category
    : '';
  const author = post ? (language === 'hi' && post.authorHi ? post.authorHi : post.author) : '';
  const authorRole = post
    ? language === 'hi' && post.authorRoleHi
      ? post.authorRoleHi
      : post.authorRole
    : '';
  const date = post ? (language === 'hi' && post.dateHi ? post.dateHi : post.date) : '';
  const readTime = post
    ? language === 'hi' && post.readTimeHi
      ? post.readTimeHi
      : post.readTime
    : '';
  const paragraphs = post
    ? (language === 'hi' && post.contentHi?.length ? post.contentHi : post.content) || []
    : [];
  const takeaways = post
    ? (language === 'hi' && post.keyTakeawaysHi?.length
        ? post.keyTakeawaysHi
        : post.keyTakeaways) || []
    : [];

  // Parse headings from article content (markdown ## headings) for Table of Contents
  const parsedSections = useMemo(() => {
    const toc: TocHeading[] = [];
    const blocks = paragraphs.map((para, idx) => {
      const trimmed = para.trim();
      const headingMatch = trimmed.match(/^(#{1,3})\s+(.+)$/);
      if (headingMatch) {
        const text = headingMatch[2].trim();
        const id = `section-${idx + 1}`;
        toc.push({ id, text });
        return { type: 'heading' as const, id, text };
      }
      return { type: 'paragraph' as const, text: para };
    });
    return { blocks, toc };
  }, [paragraphs]);

  const showToc = parsedSections.toc.length >= 3;

  // Related articles (3 from same category, fallback to latest articles)
  const relatedPosts = useMemo(() => {
    if (!post) return [];
    const others = allArticles.filter((a) => a.id !== post.id);
    const sameCat = others.filter((a) => a.category === post.category);
    const remaining = others.filter((a) => a.category !== post.category);
    return [...sameCat, ...remaining].slice(0, 3);
  }, [allArticles, post]);

  // Previous / Next articles
  const { prevPost, nextPost } = useMemo(() => {
    if (!post || allArticles.length === 0) return { prevPost: null, nextPost: null };
    const idx = allArticles.findIndex((a) => a.id === post.id);
    if (idx === -1) return { prevPost: null, nextPost: null };
    return {
      prevPost: idx > 0 ? allArticles[idx - 1] : null,
      nextPost: idx < allArticles.length - 1 ? allArticles[idx + 1] : null,
    };
  }, [allArticles, post]);

  const handleCopyLink = async () => {
    if (typeof window === 'undefined') return;
    const url = window.location.href;
    if (navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      } catch {
        // Clipboard failed
      }
    }
  };

  const handleWebShare = async () => {
    if (typeof window === 'undefined' || !navigator.share || !post) return;
    try {
      await navigator.share({
        title,
        text: language === 'hi' && post.excerptHi ? post.excerptHi : post.excerpt,
        url: window.location.href,
      });
    } catch {
      // User cancelled share
    }
  };

  const scrollToSection = (sectionId: string) => {
    if (typeof document === 'undefined') return;
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setMobileTocOpen(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col justify-between bg-[#FAF7F2]">
        <Navbar />
        <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 pt-28 pb-16 space-y-6">
          <div className="h-4 w-48 bg-[#EAE0D0] rounded animate-pulse" />
          <div className="h-10 w-3/4 bg-[#EAE0D0] rounded animate-pulse" />
          <div className="aspect-[16/9] w-full bg-[#EAE0D0] rounded-2xl animate-pulse" />
          <div className="space-y-3">
            <div className="h-4 w-full bg-[#EAE0D0] rounded animate-pulse" />
            <div className="h-4 w-5/6 bg-[#EAE0D0] rounded animate-pulse" />
            <div className="h-4 w-4/5 bg-[#EAE0D0] rounded animate-pulse" />
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (!post) {
    return (
      <div className="min-h-screen flex flex-col justify-between bg-[#FAF7F2]">
        <Navbar />
        <main className="flex-1 flex items-center justify-center px-4 py-28">
          <div className="max-w-md w-full text-center bg-white border border-[#EAE0D0] rounded-3xl p-8 shadow-sm space-y-4">
            <BookOpen className="w-10 h-10 text-[#8C263B] mx-auto" />
            <h1 className="font-serif text-2xl font-bold text-[#4A151B]">
              {t('Article not found', 'लेख नहीं मिला')}
            </h1>
            <p className="text-sm text-[#706256] leading-relaxed">
              {t(
                'The sacred article you are looking for may have been moved or is unavailable.',
                'आप जिस लेख की तलाश कर रहे हैं वह उपलब्ध नहीं है या हटा दिया गया है।'
              )}
            </p>
            <Link
              href={backHref}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#522311] hover:bg-[#3D1A0D] text-white text-xs font-semibold transition-all shadow-sm"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{t('Back to all articles', 'सभी लेखों पर वापस जाएं')}</span>
            </Link>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const heroImageSrc = post.image?.startsWith('/api')
    ? `${backendUrl}${post.image}`
    : post.image;
  const encodedUrl = encodeURIComponent(shareUrl);
  const encodedTitle = encodeURIComponent(title);

  return (
    <div className="min-h-screen flex flex-col justify-between bg-[#FAF7F2] text-[#2A1810] print:bg-white">
      <div className="print:hidden">
        <Navbar />
      </div>

      <main className="flex-1 w-full pt-24 sm:pt-28 pb-16 print:pt-4 print:pb-6">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div
            className={
              showToc
                ? 'grid grid-cols-1 lg:grid-cols-12 gap-8 items-start'
                : 'max-w-[740px] mx-auto'
            }
          >
            {/* Desktop Sticky Table of Contents (only when >= 3 headings) */}
            {showToc && (
              <aside className="hidden lg:block lg:col-span-4 lg:sticky lg:top-24 bg-white border border-[#EAE0D0] rounded-2xl p-5 shadow-xs print:hidden">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#5B0D15] mb-3">
                  <List className="w-4 h-4 text-amber-700" />
                  <span>{t('Table of Contents', 'विषय सूची')}</span>
                </div>
                <ul className="space-y-2 text-xs text-[#4A3B32]">
                  {parsedSections.toc.map((heading) => (
                    <li key={heading.id}>
                      <button
                        type="button"
                        onClick={() => scrollToSection(heading.id)}
                        className="text-left hover:text-[#8C263B] transition-colors cursor-pointer leading-snug"
                      >
                        {heading.text}
                      </button>
                    </li>
                  ))}
                </ul>
              </aside>
            )}

            {/* Main Article Column */}
            <article
              ref={articleRef}
              className={showToc ? 'lg:col-span-8 max-w-[740px] w-full mx-auto space-y-6' : 'space-y-6'}
            >
              {/* Header: Badges, Sub-label, Title, Meta */}
              <header className="space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-3 py-1 rounded-full bg-[#5B0D15] text-white text-xs font-bold uppercase tracking-wider shadow-xs">
                    {category}
                  </span>
                  <span className="px-3 py-1 rounded-full bg-amber-100/90 border border-amber-300/80 text-amber-900 text-xs font-semibold inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-amber-700" />
                    <span>{readTime}</span>
                  </span>
                </div>

                <div className="inline-flex items-center gap-1.5 text-xs text-amber-800 font-semibold">
                  <span>{t('Vedic Guidance & Spiritual Wisdom', 'वैदिक मार्गदर्शन एवं आध्यात्मिक ज्ञान')}</span>
                </div>

                <h1 className="font-serif text-2xl sm:text-4xl font-bold text-[#4A151B] leading-tight">
                  {title}
                </h1>

                <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm text-[#706256] pt-1">
                  <span className="font-semibold text-[#4A151B]">{author}</span>
                  <span>•</span>
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#DCA258]" />
                    <span>{date}</span>
                  </span>
                </div>
              </header>

              {/* Hero Image */}
              <div className="relative aspect-[16/9] w-full rounded-2xl overflow-hidden border border-amber-300/80 shadow-md bg-stone-900">
                <Image
                  src={heroImageSrc}
                  alt={title}
                  fill
                  priority
                  sizes="(max-width: 768px) 100vw, 760px"
                  className="object-cover"
                />
              </div>

              {/* Mobile Collapsible Table of Contents (only when >= 3 headings) */}
              {showToc && (
                <div className="lg:hidden bg-white border border-[#EAE0D0] rounded-2xl overflow-hidden print:hidden">
                  <button
                    type="button"
                    onClick={() => setMobileTocOpen((prev) => !prev)}
                    className="w-full flex items-center justify-between px-4 py-3 text-xs font-bold uppercase tracking-wider text-[#5B0D15] cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <List className="w-4 h-4 text-amber-700" />
                      {t('Table of Contents', 'विषय सूची')}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 transition-transform ${mobileTocOpen ? 'rotate-180' : ''}`}
                    />
                  </button>
                  {mobileTocOpen && (
                    <ul className="px-4 pb-3 space-y-2 text-xs text-[#4A3B32] border-t border-[#F2ECE1] pt-2.5">
                      {parsedSections.toc.map((heading) => (
                        <li key={heading.id}>
                          <button
                            type="button"
                            onClick={() => scrollToSection(heading.id)}
                            className="text-left hover:text-[#8C263B] transition-colors cursor-pointer"
                          >
                            {heading.text}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {/* Share Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 py-3 px-4 rounded-2xl bg-white border border-[#EAE0D0] shadow-2xs print:hidden">
                <span className="text-xs font-semibold text-[#5B0D15] flex items-center gap-1.5">
                  <Share2 className="w-3.5 h-3.5 text-amber-700" />
                  <span>{t('Share', 'साझा करें')}</span>
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="px-3 py-1.5 rounded-full bg-[#FAF7F2] hover:bg-amber-50 border border-[#EAE0D0] text-xs font-semibold text-[#4A151B] inline-flex items-center gap-1.5 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8C263B]"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-700" />
                        <span>{t('Link copied', 'लिंक कॉपी किया गया')}</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-amber-700" />
                        <span>{t('Copy link', 'लिंक कॉपी करें')}</span>
                      </>
                    )}
                  </button>
                  <a
                    href={`https://wa.me/?text=${encodedTitle}%20${encodedUrl}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-full bg-[#FAF7F2] hover:bg-emerald-50 border border-[#EAE0D0] text-xs font-semibold text-[#4A151B] inline-flex items-center gap-1.5 transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5 text-emerald-700" />
                    <span>WhatsApp</span>
                  </a>
                  <a
                    href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-full bg-[#FAF7F2] hover:bg-amber-50 border border-[#EAE0D0] text-xs font-semibold text-[#4A151B] transition-colors"
                  >
                    Facebook
                  </a>
                  <a
                    href={`https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-full bg-[#FAF7F2] hover:bg-amber-50 border border-[#EAE0D0] text-xs font-semibold text-[#4A151B] transition-colors"
                  >
                    X
                  </a>
                  {canWebShare && (
                    <button
                      type="button"
                      onClick={handleWebShare}
                      className="sm:hidden px-3 py-1.5 rounded-full bg-[#522311] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      <span>{t('More', 'अन्य')}</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Key Astrological Takeaways Box (kept matching modal styling & wording) */}
              {takeaways.length > 0 && (
                <div className="p-4 sm:p-5 rounded-2xl bg-amber-50 border border-amber-200/80 space-y-2">
                  <h2 className="font-serif font-bold text-xs uppercase tracking-wider text-[#800000] flex items-center gap-1.5">
                    <span>{t('Key Astrological Takeaways', 'मुख्य ज्योतिषीय निष्कर्ष')}</span>
                  </h2>
                  <ul className="text-xs sm:text-sm text-stone-700 space-y-1.5 list-disc pl-4 leading-relaxed">
                    {takeaways.map((point, idx) => (
                      <li key={idx}>{point}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Full Article Content Paragraphs */}
              <div className="space-y-5 text-sm sm:text-base text-stone-700 leading-[1.8] font-normal">
                {parsedSections.blocks.map((block, idx) =>
                  block.type === 'heading' ? (
                    <h2
                      key={block.id}
                      id={block.id}
                      className="font-serif text-xl sm:text-2xl font-bold text-[#4A151B] pt-3 scroll-mt-24"
                    >
                      {block.text}
                    </h2>
                  ) : (
                    <p key={idx}>{block.text}</p>
                  )
                )}
              </div>

              {/* Consultation CTA Banner (kept matching modal wording & styling) */}
              <div className="p-5 sm:p-6 rounded-2xl bg-gradient-to-r from-[#5B0D15] to-[#7E1420] text-white flex flex-col sm:flex-row items-center justify-between gap-4 shadow-md print:hidden">
                <div className="space-y-1 text-center sm:text-left">
                  <h2 className="font-serif font-bold text-base sm:text-lg">
                    {t(
                      'Want Personal Guidance on This Subject?',
                      'क्या आप इस विषय पर व्यक्तिगत मार्गदर्शन चाहते हैं?'
                    )}
                  </h2>
                  <p className="text-xs sm:text-sm text-amber-200">
                    {t(
                      'Schedule a confidential session with Dr. Pandit Vishal Dubey.',
                      'डॉ. पंडित विशाल दुबे के साथ एक गोपनीय परामर्श सत्र बुक करें।'
                    )}
                  </p>
                </div>
                <Link
                  href="/appointment"
                  className="shrink-0 px-5 py-2.5 rounded-full bg-amber-400 hover:bg-amber-300 text-stone-950 font-bold text-xs sm:text-sm transition-all shadow-md"
                >
                  {t('Book Consultation', 'परामर्श बुक करें')}
                </Link>
              </div>

              {/* Author Box */}
              <div className="p-5 rounded-2xl bg-white border border-[#EAE0D0] shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-4 print:hidden">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-full bg-[#5B0D15] text-amber-200 font-serif font-bold text-base flex items-center justify-center shrink-0">
                    {getAuthorInitials(author)}
                  </div>
                  <div>
                    <p className="font-serif font-bold text-base text-[#4A151B]">{author}</p>
                    <p className="text-xs text-[#706256]">{authorRole}</p>
                  </div>
                </div>
                <Link
                  href="/appointment"
                  className="shrink-0 px-4 py-2 rounded-full border border-[#5B0D15] text-[#5B0D15] hover:bg-[#5B0D15] hover:text-white text-xs font-semibold transition-colors"
                >
                  {t('Book a consultation', 'परामर्श बुक करें')}
                </Link>
              </div>

              {/* Previous / Next Article Links */}
              {(prevPost || nextPost) && (
                <nav
                  aria-label="Article navigation"
                  className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 print:hidden"
                >
                  {prevPost ? (
                    <Link
                      href={`/blog/${encodeURIComponent(getBlogSlug(prevPost))}${backQuery ? `?${backQuery}` : ''}`}
                      className="p-4 rounded-2xl bg-white border border-[#EAE0D0] hover:border-[#8C263B]/50 transition-all group"
                    >
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#76675E] flex items-center gap-1">
                        <ArrowLeft className="w-3 h-3" />
                        {t('Previous', 'पिछला लेख')}
                      </span>
                      <p className="font-serif font-bold text-sm text-[#4A151B] group-hover:text-[#8C263B] mt-1 line-clamp-2">
                        {language === 'hi' && prevPost.titleHi ? prevPost.titleHi : prevPost.title}
                      </p>
                    </Link>
                  ) : (
                    <div />
                  )}

                  {nextPost && (
                    <Link
                      href={`/blog/${encodeURIComponent(getBlogSlug(nextPost))}${backQuery ? `?${backQuery}` : ''}`}
                      className="p-4 rounded-2xl bg-white border border-[#EAE0D0] hover:border-[#8C263B]/50 transition-all text-right group"
                    >
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#76675E] inline-flex items-center gap-1">
                        {t('Next', 'अगला लेख')}
                        <ArrowRight className="w-3 h-3" />
                      </span>
                      <p className="font-serif font-bold text-sm text-[#4A151B] group-hover:text-[#8C263B] mt-1 line-clamp-2">
                        {language === 'hi' && nextPost.titleHi ? nextPost.titleHi : nextPost.title}
                      </p>
                    </Link>
                  )}
                </nav>
              )}

              {/* Bottom Back to all articles */}
              <div className="pt-2 print:hidden">
                <Link
                  href={backHref}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5B0D15] hover:text-[#8C263B] transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>{t('Back to all articles', 'सभी लेखों पर वापस जाएं')}</span>
                </Link>
              </div>
            </article>
          </div>

          {/* Related Articles (3 Cards) */}
          {relatedPosts.length > 0 && (
            <section className="mt-14 pt-10 border-t border-[#EAE0D0] space-y-6 print:hidden">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-2xl font-bold text-[#4A151B]">
                  {t('Related Articles', 'संबंधित लेख')}
                </h2>
                <Link
                  href={backHref}
                  className="text-xs font-semibold text-[#5B0D15] hover:text-[#8C263B] inline-flex items-center gap-1"
                >
                  <span>{t('View All', 'सभी देखें')}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
                {relatedPosts.map((rel) => (
                  <BlogArticleCard
                    key={rel.id}
                    post={rel}
                    backendUrl={backendUrl}
                    returnQuery={backQuery}
                  />
                ))}
              </div>
            </section>
          )}
        </div>
      </main>

      <div className="print:hidden">
        <Footer />
      </div>
    </div>
  );
}
