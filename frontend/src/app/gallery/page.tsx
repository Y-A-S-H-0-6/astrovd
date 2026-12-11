'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Image from 'next/image';
import { Navbar } from '../../components/Navbar';
import { Footer } from '../../components/Footer';
import { PageHeader } from '../../components/PageHeader';
import { PageHero } from '../../components/PageHero';
import {
  Sparkles,
  X,
  Eye,
  Calendar,
  MapPin,
  Award,
  Filter,
  Flame,
  Loader2,
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useSocketEvent } from '../../context/SocketContext';
import { GalleryItem, INITIAL_GALLERY_ITEMS } from './data/gallery-items';
import { publicCache, cacheKeys } from '../../lib/publicCache';


const BATCH_SIZE = 9;

export default function GalleryPage() {
  const { t, language } = useLanguage();
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [selectedImage, setSelectedImage] = useState<GalleryItem | null>(null);

  // Backend Pagination & Infinite Scrolling State
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalRecords, setTotalRecords] = useState<number>(0);
  const [hasMore, setHasMore] = useState<boolean>(true);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [galleryItems, setGalleryItems] = useState<GalleryItem[]>([]);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const isFetchingRef = useRef<boolean>(false);

  const backendUrl = (
    process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5001/api'
  ).replace(/\/api\/?$/, '');

  const resolveImageUrl = useCallback(
    (imgUrl?: string) => {
      if (!imgUrl) return '/gallery/IMG_2542.jpg';
      if (imgUrl.startsWith('http://') || imgUrl.startsWith('https://') || imgUrl.startsWith('data:')) {
        return imgUrl;
      }
      if (imgUrl.startsWith('/api')) {
        return `${backendUrl}${imgUrl}`;
      }
      return imgUrl;
    },
    [backendUrl]
  );

  const fetchGalleryPage = useCallback(
    async (pageToFetch: number, isAppend = false, forceRefresh = false) => {
      const accumulatedKey = cacheKeys.galleryAccumulated(activeCategory);
      const cacheKey = cacheKeys.gallery({
        page: pageToFetch,
        limit: BATCH_SIZE,
        category: activeCategory,
        context: 'page',
      });

      // Stale-While-Revalidate: Instant 0ms render from memory on page navigation
      if (!isAppend && !forceRefresh) {
        // 1. First check if we have the full accumulated list of moments for this category
        const cachedAccumulated = publicCache.getStale<{
          items: GalleryItem[];
          currentPage: number;
          totalRecords: number;
          hasMore: boolean;
        }>(accumulatedKey);

        if (cachedAccumulated?.data && cachedAccumulated.data.items.length > 0) {
          setGalleryItems(cachedAccumulated.data.items);
          setCurrentPage(cachedAccumulated.data.currentPage);
          setTotalRecords(cachedAccumulated.data.totalRecords);
          setHasMore(cachedAccumulated.data.hasMore);
          setIsLoading(false);
          if (!cachedAccumulated.isStale) {
            return;
          }
        } else {
          // 2. Otherwise check page 1 cache
          const cached = publicCache.getStale<{
            items: GalleryItem[];
            totalRecords?: number;
            totalCount?: number;
            total?: number;
            hasNextPage?: boolean;
            hasMore?: boolean;
          }>(cacheKey);

          if (cached?.data) {
            setGalleryItems(cached.data.items);
            setCurrentPage(pageToFetch);
            const t = cached.data.totalRecords ?? cached.data.totalCount ?? cached.data.total ?? cached.data.items.length;
            setTotalRecords(t);
            setHasMore(cached.data.hasNextPage ?? cached.data.hasMore ?? (pageToFetch * BATCH_SIZE < t));
            setIsLoading(false);
            if (!cached.isStale) {
              return;
            }
          } else {
            setIsLoading(true);
          }
        }
      } else if (isAppend) {
        setIsLoadingMore(true);
      } else {
        setIsLoading(true);
      }

      if (isFetchingRef.current) return;
      isFetchingRef.current = true;
      setLoadError(null);

      try {
        const queryParams = new URLSearchParams({
          page: String(pageToFetch),
          limit: String(BATCH_SIZE),
        });
        if (activeCategory && activeCategory !== 'all') {
          queryParams.set('category', activeCategory);
        }

        const { data } = await publicCache.fetchDeduplicated(
          cacheKey,
          async () => {
            const res = await fetch(`${backendUrl}/api/content/gallery?${queryParams.toString()}`, {
              cache: 'no-store',
            });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            return res.json();
          },
          { forceRefresh }
        );

        const rawItems = Array.isArray(data)
          ? data
          : Array.isArray(data?.items)
          ? data.items
          : [];
        const items: GalleryItem[] = rawItems.filter((item: GalleryItem) => {
          if (item.isPublished === false) return false;
          return true;
        });

        const total = typeof data?.totalRecords === 'number'
          ? data.totalRecords
          : typeof data?.totalCount === 'number'
          ? data.totalCount
          : typeof data?.total === 'number'
          ? data.total
          : (isAppend ? totalRecords || items.length : items.length);

        const nextAvailable = typeof data?.hasNextPage === 'boolean'
          ? data.hasNextPage
          : typeof data?.hasMore === 'boolean'
          ? data.hasMore
          : pageToFetch * BATCH_SIZE < total;

        publicCache.set(cacheKey, {
          items,
          totalRecords: total,
          totalCount: total,
          total,
          hasNextPage: nextAvailable,
          hasMore: nextAvailable,
          page: pageToFetch,
        });

        setCurrentPage(pageToFetch);
        setTotalRecords(total);
        setHasMore(nextAvailable);

        setGalleryItems((prev) => {
          const nextItems = (() => {
            if (!isAppend) return items;
            const existingIds = new Set(prev.map((i) => i.id));
            const fresh = items.filter((i) => !existingIds.has(i.id));
            return [...prev, ...fresh];
          })();

          // Persist accumulated list for this category so returning to page reuses all loaded items
          publicCache.set(accumulatedKey, {
            items: nextItems,
            currentPage: pageToFetch,
            totalRecords: total,
            hasMore: nextAvailable,
          });

          return nextItems;
        });

        // Notify Lenis smooth scroll of updated content height
        if (typeof window !== 'undefined') {
          setTimeout(() => {
            window.dispatchEvent(new Event('resize'));
          }, 100);
        }
      } catch (err) {
        console.error('Error fetching gallery items:', err);
        if (!isAppend) {
          const fallback = INITIAL_GALLERY_ITEMS.filter((item) => {
            if (item.isPublished === false) return false;
            return activeCategory === 'all' || item.category === activeCategory;
          });
          const sliced = fallback.slice(0, BATCH_SIZE);
          setGalleryItems(sliced);
          setTotalRecords(fallback.length);
          setHasMore(sliced.length < fallback.length);
          publicCache.set(accumulatedKey, {
            items: sliced,
            currentPage: 1,
            totalRecords: fallback.length,
            hasMore: sliced.length < fallback.length,
          });
        } else {
          setLoadError(
            language === 'hi'
              ? 'छायाचित्र लोड करने में समस्या आई। कृपया पुनः प्रयास करें।'
              : 'Failed to load additional moments. Please try again.'
          );
        }
      } finally {
        isFetchingRef.current = false;
        setIsLoading(false);
        setIsLoadingMore(false);
      }
    },
    [activeCategory, backendUrl, language, totalRecords]
  );

  // Real-time WebSocket sync: update gallery when admin uploads, edits, or deletes moments
  useSocketEvent('gallery:changed', () => {
    publicCache.invalidate('gallery');
    fetchGalleryPage(1, false, true);
  });

  useEffect(() => {
    const handleInvalidation = (e: Event) => {
      const custom = e as CustomEvent;
      if (custom.detail?.prefix === 'gallery') {
        fetchGalleryPage(1, false, true);
      }
    };
    window.addEventListener('astro:cache_invalidated', handleInvalidation);
    return () => window.removeEventListener('astro:cache_invalidated', handleInvalidation);
  }, [fetchGalleryPage]);

  useEffect(() => {
    fetchGalleryPage(1, false);
  }, [fetchGalleryPage]);

  const categories = [
    {
      id: 'all',
      labelEn: 'All Moments',
      labelHi: 'सभी छायाचित्र',
    },
    {
      id: 'pooja',
      labelEn: 'Sacred Poojas & Havan',
      labelHi: 'वैदिक पूजा व महाहवन',
    },
    {
      id: 'consultation',
      labelEn: 'Vedic Consultations',
      labelHi: 'वैदिक ज्योतिष परामर्श',
    },
    {
      id: 'yantra',
      labelEn: 'Yantras & Gemstones',
      labelHi: 'सिद्ध यंत्र एवं रत्न',
    },
    {
      id: 'awards',
      labelEn: 'Honors & Certifications',
      labelHi: 'राष्ट्रीय सम्मान व उपाधियां',
    },
    {
      id: 'kashi',
      labelEn: 'Temple Anushthan',
      labelHi: 'पावन मंदिर अनुष्ठान',
    },
  ];

  // Reset pagination when category changes
  const handleCategoryChange = (categoryId: string) => {
    setActiveCategory(categoryId);
    setLoadError(null);
    setIsLoadingMore(false);
  };

  const loadNextBatch = useCallback(() => {
    if (isFetchingRef.current || !hasMore || isLoadingMore || isLoading) return;
    fetchGalleryPage(currentPage + 1, true);
  }, [hasMore, isLoadingMore, isLoading, currentPage, fetchGalleryPage]);

  // IntersectionObserver for automated infinite scroll
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || !hasMore || isLoadingMore || isLoading) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const first = entries[0];
        if (first.isIntersecting && !isFetchingRef.current && hasMore) {
          fetchGalleryPage(currentPage + 1, true);
        }
      },
      {
        root: null,
        rootMargin: '300px',
        threshold: 0,
      }
    );

    observer.observe(sentinel);

    return () => {
      observer.unobserve(sentinel);
      observer.disconnect();
    };
  }, [hasMore, isLoadingMore, isLoading, currentPage, fetchGalleryPage]);

  // Lightbox Modal Navigation helpers
  const currentModalIndex = selectedImage
    ? galleryItems.findIndex((item) => item.id === selectedImage.id)
    : -1;

  const handlePrevImage = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (currentModalIndex > 0) {
      setSelectedImage(galleryItems[currentModalIndex - 1]);
    }
  };

  const handleNextImage = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (currentModalIndex >= 0 && currentModalIndex < galleryItems.length - 1) {
      setSelectedImage(galleryItems[currentModalIndex + 1]);
    }
  };

  // Keyboard navigation for lightbox
  useEffect(() => {
    if (!selectedImage) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedImage(null);
      if (e.key === 'ArrowLeft' && currentModalIndex > 0) {
        setSelectedImage(galleryItems[currentModalIndex - 1]);
      }
      if (e.key === 'ArrowRight' && currentModalIndex < galleryItems.length - 1) {
        setSelectedImage(galleryItems[currentModalIndex + 1]);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedImage, currentModalIndex, galleryItems]);

  return (
    <div className="relative min-h-screen flex flex-col justify-between w-full bg-[#FCF8ED] m-0 p-0 overflow-x-clip selection:bg-amber-400">
      <Navbar />
      {/* HERO BANNER SECTION */}
      <PageHero
        eyebrow={t('DIVINE DARSHAN • SACRED CEREMONIES • CELESTIAL BLESSINGS', 'दिव्य दर्शन • पावन अनुष्ठान • दैवीय कृपा')}
        title={t('Celestial Gallery & Sacred Memories', 'पावन वैदिक अनुष्ठान एवं छायाचित्र दीर्घा')}
        description={t(
          'Visual glimpses of holy yagyas, temple consecrations, Vedic awards, and divine ceremonies presided over by Dr. Pandit Vishal Dubey (AstroVD).',
          'पूज्य डॉ. पंडित विशाल दुबे (AstroVD) के सानिध्य में संपन्न हुए पावन यज्ञों, प्राण-प्रतिष्ठा, राष्ट्रीय पुरस्कारों एवं दिव्य अनुष्ठानों की पावन झलकियां।'
        )}
        imageDesktop="/images/gallery-hero-banner.webp"
        imageMobile="/images/gallery-hero-mobile.webp"
        hideTextOnMobile
        theme="light"
      />

      <main className="w-full min-w-0 box-border max-w-7xl mx-auto px-4 md:px-6 lg:px-12 pt-6 pb-[88px] md:py-10 space-y-4 md:space-y-8">

        {/* Category Filter Pills (Matching Mockup Design System) */}
        <div className="flex items-center gap-2.5 overflow-x-auto snap-x snap-proximity -mx-4 px-4 md:mx-0 md:px-0 pb-1.5 pt-0.5 no-scrollbar [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden scroll-smooth justify-start md:justify-center" role="tablist" aria-label="Gallery Categories">
          {categories.map((cat) => {
            const isSelected = activeCategory === cat.id;
            const label = language === 'hi'
              ? (isSelected && totalRecords > 0 ? `${cat.labelHi} (${totalRecords})` : cat.labelHi)
              : (isSelected && totalRecords > 0 ? `${cat.labelEn} (${totalRecords})` : cat.labelEn);

            return (
              <button
                key={cat.id}
                onClick={() => handleCategoryChange(cat.id)}
                role="tab"
                aria-selected={isSelected}
                className={`snap-start rounded-full h-10 md:h-auto px-4 md:py-2 text-[13px] md:text-xs font-semibold whitespace-nowrap transition-all duration-200 cursor-pointer shrink-0 flex items-center ${
                  isSelected
                    ? 'bg-[#522311] text-white shadow-xs border border-[#522311]'
                    : 'bg-white md:hover:bg-[#FAF6ED] text-[#4A3B32] border border-[#EAE0D0] shadow-2xs md:hover:border-[#D6C4AD]'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        {/* Gallery Items Count Header & Admin Action */}
        <div className="flex flex-wrap items-center justify-between gap-3 text-[13px] md:text-sm text-[#706256] border-b border-[#EAE0D0] pb-3 mb-3 md:mb-0">
          <div className="flex items-center gap-2 font-serif font-medium text-[#2D1408]">
            <span>
              {t('Showing', 'प्रदर्शित')}:{' '}
              <strong className="text-[#522311] font-bold">{galleryItems.length}</strong> {t('of', 'कुल')}{' '}
              <strong className="text-[#2D1408]">{totalRecords}</strong> {t('sacred moments', 'पावन छायाचित्र')}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            {hasMore && (
              <span className="text-xs text-[#522311] bg-[#FAF6ED] border border-[#EAE0D0] px-3 py-1 rounded-full font-medium hidden sm:inline-block">
                {t('Scroll down to load more', 'और देखने के लिए नीचे स्क्रॉल करें')} ↓
              </span>
            )}
          </div>
        </div>

        {/* Gallery Grid (Initial 9, then +9 per scroll batch) */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-8 w-full min-w-0" id="gallery-grid">
          {galleryItems.map((item, index) => {
            const title = language === 'hi' ? item.titleHi : item.title;
            const catLabel = language === 'hi' ? item.categoryLabelHi : item.categoryLabel;
            const desc = language === 'hi' ? item.descriptionHi : item.description;
            const location = language === 'hi' ? item.locationHi : item.location;
            const date = language === 'hi' ? item.dateHi : item.date;

            return (
              <article
                key={item.id}
                onClick={() => setSelectedImage(item)}
                className="group relative w-full min-w-0 max-w-full box-border rounded-2xl overflow-hidden bg-white border border-[#EAE0D0] shadow-xs md:hover:border-[#D6C4AD] md:hover:shadow-md transition-shadow duration-300 cursor-pointer flex flex-col justify-between"
                tabIndex={0}
                role="button"
                aria-label={`View photo: ${title}`}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedImage(item);
                  }
                }}
              >
                {/* Image Container with fixed aspect ratio to prevent Layout Shift */}
                <div className="relative aspect-[4/3] md:aspect-auto md:h-64 w-full overflow-hidden bg-stone-100">
                  <Image
                    src={resolveImageUrl(item.image)}
                    alt={title}
                    fill
                    sizes="(max-width: 767px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    priority={index === 0}
                    loading={index === 0 ? 'eager' : 'lazy'}
                    className="object-cover object-[center_25%] md:object-center md:group-hover:scale-105 transition-transform duration-500 ease-out"
                    onError={(e: any) => {
                      if (e?.target) {
                        e.target.src = '/gallery/IMG_2542.jpg';
                      }
                    }}
                  />

                  {/* Gradient Overlay on Hover */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent opacity-60 md:group-hover:opacity-90 transition-opacity duration-300 flex items-center justify-center">
                    <div className="w-12 h-12 rounded-full bg-white/30 backdrop-blur-md border border-white/60 text-white flex items-center justify-center scale-75 opacity-0 md:group-hover:scale-100 md:group-hover:opacity-100 transition-all duration-300 shadow-xl">
                      <Eye className="w-6 h-6" />
                    </div>
                  </div>

                  {/* Top Category Tag */}
                  <div className="absolute top-2.5 left-2.5 md:top-3 md:left-3 px-2.5 py-1.5 md:py-1 rounded-md bg-black/75 backdrop-blur-md border border-[#DCA258]/35 text-[#F5C77E] text-[11px] md:text-[10px] font-semibold uppercase tracking-[0.06em] md:tracking-wider max-w-[calc(100%-20px)] truncate">
                    {catLabel}
                  </div>
                </div>

                {/* Bottom Card Information */}
                <div className="p-4 md:p-5 space-y-2 bg-white">
                  <h3 className="font-serif font-bold text-[18px] leading-[1.3] md:text-lg md:leading-snug text-[#2D1408] md:group-hover:text-[#522311] transition-colors line-clamp-3 md:line-clamp-none">
                    {title}
                  </h3>

                  <p className="text-[14px] leading-[1.55] md:text-xs md:leading-relaxed text-[#706256] line-clamp-3 md:line-clamp-2">
                    {desc}
                  </p>

                  <div className="pt-2.5 border-t border-[#F2ECE1] flex items-center justify-between gap-2 text-[13px] md:text-[11px] text-[#8C7E72]">
                    <div className="flex items-start md:items-center gap-1.5 min-w-0">
                      <MapPin className="w-4 h-4 md:w-3.5 md:h-3.5 text-[#DCA258] shrink-0 mt-0.5 md:mt-0" />
                      <span className="line-clamp-2 md:truncate md:max-w-[140px]">{location}</span>
                    </div>
                    <div className="flex items-center gap-1 font-medium shrink-0">
                      <Calendar className="w-3.5 h-3.5 text-[#A39588] shrink-0" />
                      <span>{date}</span>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {/* Empty State if filter yields zero items */}
        {galleryItems.length === 0 && !isLoading && (
          <div className="py-16 text-center space-y-3 bg-white rounded-2xl border border-[#EAE0D0] p-8 max-w-lg mx-auto shadow-xs">
            <Filter className="w-10 h-10 text-stone-300 mx-auto" />
            <h3 className="font-serif font-bold text-base text-[#2D1408]">
              {t('No moments found in this category', 'इस श्रेणी में कोई छायाचित्र नहीं मिला')}
            </h3>
            <button
              onClick={() => handleCategoryChange('all')}
              className="shine shine-sm px-5 py-2 rounded-full bg-[#522311] hover:bg-[#3D1A0D] text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
            >
              {t('View All Moments', 'सभी छायाचित्र देखें')}
            </button>
          </div>
        )}

        {/* Infinite Scroll Sentinel & Controls */}
        <div
          ref={sentinelRef}
          className="w-full min-h-[50px] py-6 flex flex-col items-center justify-center space-y-4"
          aria-live="polite"
        >
          {/* Loading Indicator */}
          {isLoadingMore && (
            <div className="flex items-center gap-3 px-6 py-3 rounded-full bg-amber-50/90 border border-amber-300/80 text-[#5B0D15] shadow-md animate-pulse">
              <Loader2 className="w-5 h-5 animate-spin text-amber-700" />
              <span className="text-xs sm:text-sm font-semibold">
                {t('Loading next sacred moments...', 'अगले पावन छायाचित्र लोड हो रहे हैं...')}
              </span>
            </div>
          )}

          {/* Error & Retry Alert */}
          {loadError && (
            <div className="flex flex-col items-center gap-2 p-5 bg-rose-50 border border-rose-200 rounded-3xl text-rose-800 text-sm max-w-md text-center shadow-sm">
              <div className="flex items-center gap-2 font-medium">
                <AlertCircle className="w-4 h-4 text-rose-600" />
                <span>{loadError}</span>
              </div>
              <button
                onClick={() => {
                  setLoadError(null);
                  loadNextBatch();
                }}
                className="shine shine-sm mt-2 px-5 py-2 bg-[#5B0D15] text-white rounded-full text-xs font-bold hover:bg-rose-900 transition-colors cursor-pointer shadow-sm"
              >
                {t('Retry Loading', 'पुनः प्रयास करें')}
              </button>
            </div>
          )}

          {/* Accessible Fallback "Load More" Button */}
          {hasMore && !isLoadingMore && (
            <div className="text-center pt-2">
              <button
                onClick={loadNextBatch}
                className="shine shine-md shine-light w-full max-w-[320px] md:w-auto md:max-w-none h-12 md:h-auto inline-flex items-center justify-center gap-2.5 px-7 py-3 rounded-full bg-white md:hover:bg-amber-50 border border-stone-300 md:hover:border-amber-400 text-stone-800 md:hover:text-[#5B0D15] text-xs sm:text-sm font-bold shadow-sm md:hover:shadow-md transition-all duration-300 cursor-pointer group"
                aria-label={t('Load next 9 gallery images', 'अगले 9 छायाचित्र लोड करें')}
              >
                <span>{t('Load More Sacred Moments', 'और पावन छायाचित्र देखें')}</span>
                <span className="text-[11px] text-amber-700 font-semibold bg-amber-100/80 px-2.5 py-0.5 rounded-full">
                  +9 ({galleryItems.length}/{totalRecords})
                </span>
              </button>
            </div>
          )}

          {/* End of Gallery Completion Banner */}
          {!hasMore && galleryItems.length > 0 && (
            <div className="w-full max-w-xl mx-auto my-4 p-6 sm:p-8 rounded-3xl bg-gradient-to-b from-amber-50/80 to-stone-100/70 border border-amber-200/80 text-center shadow-sm space-y-2">
              <div className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-amber-200/60 text-amber-900 mb-1">
                <CheckCircle2 className="w-5 h-5 text-amber-800" />
              </div>
              <h4 className="font-serif font-bold text-base sm:text-lg text-[#2A1810]">
                ✦ {t('You Have Explored All Sacred Moments', 'आपने सभी पावन छायाचित्र देख लिए हैं')} ✦
              </h4>
              <p className="text-xs sm:text-sm text-stone-600 max-w-md mx-auto leading-relaxed">
                {t(
                  `All ${totalRecords || galleryItems.length} consecrated photographs have been loaded. May the divine grace of Sacred Sanctum illuminate your path.`,
                  `इस श्रेणी के सभी ${totalRecords || galleryItems.length} पावन छायाचित्र प्रदर्शित हैं। बाबा विश्वनाथ जी की कृपा आप पर सदैव बनी रहे।`
                )}
              </p>
            </div>
          )}
        </div>

      </main>

      {/* Lightbox Modal with Next/Previous Navigation */}
      {selectedImage && (
        <div
          data-lenis-prevent
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-lg flex items-center justify-center p-3 sm:p-6 animate-fadeIn"
          onClick={() => setSelectedImage(null)}
          role="dialog"
          aria-modal="true"
          aria-label={selectedImage.title}
        >
          {/* Lightbox Container */}
          <div
            className="relative max-w-4xl w-full max-h-[92vh] flex flex-col bg-[#FAF7F2] rounded-3xl overflow-hidden border-2 border-amber-400 shadow-2xl space-y-0"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close Button */}
            <button
              onClick={() => setSelectedImage(null)}
              className="absolute top-4 right-4 z-30 w-10 h-10 rounded-full bg-black/70 backdrop-blur-md border border-white/40 text-white flex items-center justify-center hover:bg-[#5B0D15] transition-all hover:scale-105 active:scale-95 cursor-pointer shadow-xl"
              aria-label="Close dialog"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Modal Image Display - object-contain ensures the FULL photo is displayed without cropping or zoom cuts */}
            <div className="relative w-full bg-[#150D09] flex items-center justify-center overflow-hidden min-h-[260px] sm:min-h-[360px] max-h-[60vh] sm:max-h-[66vh] select-none">
              {/* Navigation Previous Button */}
              {currentModalIndex > 0 && (
                <button
                  onClick={handlePrevImage}
                  className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-black/60 hover:bg-[#5B0D15] backdrop-blur-md border border-white/40 text-white flex items-center justify-center transition-all hover:scale-110 cursor-pointer shadow-xl"
                  aria-label="Previous image"
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>
              )}

              {/* Navigation Next Button */}
              {currentModalIndex >= 0 && currentModalIndex < galleryItems.length - 1 && (
                <button
                  onClick={handleNextImage}
                  className="absolute right-3 sm:right-4 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-black/60 hover:bg-[#5B0D15] backdrop-blur-md border border-white/40 text-white flex items-center justify-center transition-all hover:scale-110 cursor-pointer shadow-xl"
                  aria-label="Next image"
                >
                  <ChevronRight className="w-6 h-6" />
                </button>
              )}

              <img
                src={resolveImageUrl(selectedImage.image)}
                alt={language === 'hi' ? selectedImage.titleHi : selectedImage.title}
                className="w-auto h-auto max-w-full max-h-[60vh] sm:max-h-[66vh] object-contain object-center select-none"
                onError={(e: any) => {
                  e.target.src = '/gallery/IMG_2542.jpg';
                }}
              />
              <div className="absolute top-4 left-4 z-10 px-3 py-1 rounded-full bg-[#5B0D15]/90 border border-amber-300/60 text-amber-200 text-xs font-bold tracking-wide shadow-md">
                {language === 'hi' ? selectedImage.categoryLabelHi : selectedImage.categoryLabel}
              </div>
              <div className="absolute bottom-3 right-4 z-10 px-2.5 py-0.5 rounded-full bg-black/70 border border-amber-400/30 text-amber-200/90 text-[11px] font-mono shadow-md">
                {currentModalIndex + 1} / {galleryItems.length}
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-5 sm:p-7 space-y-2.5 overflow-y-auto max-h-[32vh] shrink-0 bg-[#FAF7F2]">
              <h3 className="font-serif font-bold text-xl sm:text-2xl text-[#2A1810]">
                {language === 'hi' ? selectedImage.titleHi : selectedImage.title}
              </h3>

              <div className="flex flex-wrap items-center gap-4 text-xs text-stone-500 pb-2 border-b border-amber-200">
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-amber-700" />
                  {language === 'hi' ? selectedImage.locationHi : selectedImage.location}
                </span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-amber-700" />
                  {language === 'hi' ? selectedImage.dateHi : selectedImage.date}
                </span>
              </div>

              <p className="text-xs sm:text-sm text-stone-700 leading-relaxed">
                {language === 'hi' ? selectedImage.descriptionHi : selectedImage.description}
              </p>
            </div>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}
