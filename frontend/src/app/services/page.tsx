'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import { Navbar } from '../../components/Navbar';
import { Footer } from '../../components/Footer';
import { PageHero } from '../../components/PageHero';
import { MotionServiceCard } from '../../components/MotionServiceCard';
import { SpatialServiceModal } from '../../components/SpatialServiceModal';
import {
  Search,
  Filter,
  Loader2,
  AlertCircle,
  Sparkles,
  ShieldCheck,
  X,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  Compass,
  Flame,
  Eye,
  BookOpen,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { SERVICES_TRANSLATIONS } from '../../data/servicesTranslations';
import { SERVICES_CATALOGUE, ServiceItem } from '../../data/servicesData';

const SERVICES_BATCH_SIZE = 9;

export default function ServicesPage() {
  const { t, language } = useLanguage();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [sortBy, setSortBy] = useState<'featured' | 'price-low' | 'price-high' | 'duration'>('featured');
  const [expandedCards, setExpandedCards] = useState<Record<string, boolean>>({});
  const [selectedService, setSelectedService] = useState<ServiceItem | null>(null);

  // Reset pagination on filter, search, or sort changes
  const resetPagination = () => {
    setVisibleCount(SERVICES_BATCH_SIZE);
    setLoadError(null);
    setIsLoadingMore(false);
  };

  // Sync search query from URL (?search=... or ?q=...) and listen to events
  useEffect(() => {
    const syncFromUrl = () => {
      const params = new URLSearchParams(window.location.search);
      const urlSearch = params.get('search') || params.get('q') || '';
      const urlCat = params.get('category') || 'all';
      const urlSort = params.get('sort') as 'featured' | 'price-low' | 'price-high' | 'duration' | null;

      setSearchQuery(urlSearch);
      setSelectedCategory(urlCat);
      if (urlSort && ['featured', 'price-low', 'price-high', 'duration'].includes(urlSort)) {
        setSortBy(urlSort);
      } else {
        setSortBy('featured');
      }
      resetPagination();
    };

    syncFromUrl();

    const handleSearchEvent = (e: Event) => {
      const customEvent = e as CustomEvent<{ query: string }>;
      if (customEvent.detail?.query !== undefined) {
        setSearchQuery(customEvent.detail.query);
        resetPagination();
      }
    };

    window.addEventListener('popstate', syncFromUrl);
    window.addEventListener('astro-search-change', handleSearchEvent);

    return () => {
      window.removeEventListener('popstate', syncFromUrl);
      window.removeEventListener('astro-search-change', handleSearchEvent);
    };
  }, []);

  // Infinite Scrolling State (Batches of 9)
  const [visibleCount, setVisibleCount] = useState<number>(SERVICES_BATCH_SIZE);
  const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  const toggleExpand = (id: string) => {
    setExpandedCards((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const openWhatsApp = (title: string) => {
    window.open(
      `https://wa.me/919826012345?text=Hello%20AstroVD,%20I%20would%20like%20to%20inquire%20about%20booking:%20${encodeURIComponent(title)}`,
      '_blank'
    );
  };

  const [services, setServices] = useState<ServiceItem[]>(() =>
    SERVICES_CATALOGUE.slice(0, SERVICES_BATCH_SIZE)
  );
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalCount, setTotalCount] = useState<number>(SERVICES_CATALOGUE.length);
  const [hasNextPage, setHasNextPage] = useState<boolean>(SERVICES_CATALOGUE.length > SERVICES_BATCH_SIZE);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const isFetchingRef = useRef<boolean>(false);

  // Dynamic backend pagination fetcher
  const fetchServicesPage = useCallback(
    async (pageToFetch: number, isAppend: boolean) => {
      if (isFetchingRef.current) return;
      isFetchingRef.current = true;

      if (isAppend) {
        setIsLoadingMore(true);
      } else {
        setIsLoading(true);
      }
      setLoadError(null);

      try {
        const backendUrl = (process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5001/api').replace(/\/api\/?$/, '');
        const params = new URLSearchParams();
        params.set('page', String(pageToFetch));
        params.set('limit', String(SERVICES_BATCH_SIZE));
        if (selectedCategory && selectedCategory !== 'all') {
          params.set('category', selectedCategory);
        }
        if (searchQuery.trim()) {
          params.set('search', searchQuery.trim());
        }
        if (sortBy) {
          params.set('sort', sortBy);
        }

        const res = await fetch(`${backendUrl}/api/appointments/services?${params.toString()}`, {
          cache: 'no-store',
        });
        if (res.ok) {
          const data = await res.json();
          const items: ServiceItem[] = Array.isArray(data) ? data : data.services || [];
          const total = typeof data.totalCount === 'number' ? data.totalCount : items.length;
          const hasNext = data.hasNextPage !== undefined ? Boolean(data.hasNextPage) : items.length >= SERVICES_BATCH_SIZE;

          if (isAppend) {
            setServices((prev) => {
              const existingIds = new Set(prev.map((s) => s.id));
              const newItems = items.filter((s) => !existingIds.has(s.id));
              return [...prev, ...newItems];
            });
          } else {
            setServices(items);
          }
          setCurrentPage(pageToFetch);
          setTotalCount(total);
          setHasNextPage(hasNext);

          // Notify Lenis and window resize for updated content height
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new Event('resize'));
            if ((window as any).__lenis) {
              (window as any).__lenis.resize();
            }
          }
        } else {
          throw new Error('Non-OK response');
        }
      } catch (err) {
        // Fallback to local catalog filtering
        let fallbackList = selectedCategory === 'all'
          ? SERVICES_CATALOGUE
          : SERVICES_CATALOGUE.filter((s) => {
            if (selectedCategory === 'pooja') return s.categoryKey === 'pooja';
            if (selectedCategory === 'astrology') return s.categoryKey === 'astrology' || s.categoryKey === 'education';
            if (selectedCategory === 'divination' || selectedCategory === 'occult') return s.categoryKey === 'divination' || s.categoryKey === 'occult';
            if (selectedCategory === 'vastu') return s.categoryKey === 'vastu';
            if (selectedCategory === 'yajna') return s.categoryKey === 'pooja';
            if (selectedCategory === 'sanskar') return s.categoryKey === 'pooja' || s.categoryKey === 'astrology';
            if (selectedCategory === 'dosh-nivaran') return s.categoryKey === 'pooja' || s.title.toLowerCase().includes('shanti');
            return s.categoryKey === selectedCategory;
          });

        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase().trim();
          fallbackList = fallbackList.filter(
            (s) =>
              s.title.toLowerCase().includes(q) ||
              s.desc.toLowerCase().includes(q) ||
              s.categoryTag.toLowerCase().includes(q) ||
              s.pandit.toLowerCase().includes(q)
          );
        }

        if (sortBy === 'price-low') {
          fallbackList = [...fallbackList].sort((a, b) => a.priceNumber - b.priceNumber);
        } else if (sortBy === 'price-high') {
          fallbackList = [...fallbackList].sort((a, b) => b.priceNumber - a.priceNumber);
        } else if (sortBy === 'duration') {
          fallbackList = [...fallbackList].sort((a, b) => a.durationMinutes - b.durationMinutes);
        }

        const total = fallbackList.length;
        const startIndex = (pageToFetch - 1) * SERVICES_BATCH_SIZE;
        const sliced = fallbackList.slice(startIndex, startIndex + SERVICES_BATCH_SIZE);
        const hasNext = startIndex + SERVICES_BATCH_SIZE < total;

        if (isAppend) {
          setServices((prev) => {
            const existingIds = new Set(prev.map((s) => s.id));
            const newItems = sliced.filter((s) => !existingIds.has(s.id));
            return [...prev, ...newItems];
          });
        } else {
          setServices(sliced);
        }
        setCurrentPage(pageToFetch);
        setTotalCount(total);
        setHasNextPage(hasNext);
      } finally {
        isFetchingRef.current = false;
        setIsLoading(false);
        setIsLoadingMore(false);
      }
    },
    [selectedCategory, searchQuery, sortBy]
  );

  // Fetch page 1 whenever filters, search, or sort change
  useEffect(() => {
    fetchServicesPage(1, false);
  }, [fetchServicesPage]);

  const [categories, setCategories] = useState<Array<{
    id: string;
    labelEn: string;
    labelHi: string;
    count: number;
    icon: any;
  }>>([
    {
      id: 'all',
      labelEn: 'All Services',
      labelHi: 'सभी सेवाएं',
      count: SERVICES_CATALOGUE.length,
      icon: LayoutGrid,
    },
    {
      id: 'pooja',
      labelEn: 'Pooja & Vedic Rituals',
      labelHi: 'पूजा एवं वैदिक अनुष्ठान',
      count: SERVICES_CATALOGUE.filter((s) => s.categoryKey === 'pooja').length,
      icon: Flame,
    },
    {
      id: 'astrology',
      labelEn: 'Vedic Astrology & Kundli',
      labelHi: 'वैदिक ज्योतिष एवं कुंडली',
      count: SERVICES_CATALOGUE.filter((s) => s.categoryKey === 'astrology').length,
      icon: Compass,
    },
    {
      id: 'divination',
      labelEn: 'Divination & Energy Healing',
      labelHi: 'दिव्य मार्गदर्शन एवं ऊर्जा उपचार',
      count: SERVICES_CATALOGUE.filter((s) => s.categoryKey === 'divination').length,
      icon: Eye,
    },
    {
      id: 'vastu',
      labelEn: 'Vastu Shastra (vastu)',
      labelHi: 'वास्तु शास्त्र',
      count: SERVICES_CATALOGUE.filter((s) => s.categoryKey === 'vastu').length,
      icon: Compass,
    },
    {
      id: 'yajna',
      labelEn: 'Maha Yajna & Anushthan',
      labelHi: 'महायज्ञ एवं अनुष्ठान',
      count: SERVICES_CATALOGUE.filter((s) => s.categoryKey === 'pooja').length || 4,
      icon: Flame,
    },
    {
      id: 'sanskar',
      labelEn: 'Sanskar & Vedic Diksha',
      labelHi: 'वैदिक संस्कार एवं दीक्षा',
      count: 3,
      icon: Sparkles,
    },
    {
      id: 'dosh-nivaran',
      labelEn: 'Special Dosha Nivaran',
      labelHi: 'विशेष दोष निवारण',
      count: 4,
      icon: ShieldCheck,
    },
  ]);

  // Load dynamic category metadata and live counts from backend
  useEffect(() => {
    let isMounted = true;
    const fetchBackendCategories = async () => {
      try {
        const backendUrl = (process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5001/api').replace(/\/api\/?$/, '');
        const res = await fetch(`${backendUrl}/api/appointments/categories?t=${Date.now()}`, {
          cache: 'no-store',
        });
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data) && data.length > 0 && isMounted) {
            const iconMap: Record<string, any> = {
              all: LayoutGrid,
              pooja: Flame,
              astrology: Compass,
              divination: Eye,
              vastu: Compass,
              yajna: Flame,
              sanskar: Sparkles,
              'dosh-nivaran': ShieldCheck,
            };
            setCategories(
              data.map((c: any) => ({
                id: c.id || c.slug,
                labelEn: c.labelEn || c.name,
                labelHi: c.labelHi || c.name,
                count: typeof c.count === 'number' ? c.count : 0,
                icon: iconMap[c.id || c.slug] || LayoutGrid,
              }))
            );
          }
        }
      } catch {
        // Fallback initialized
      }
    };
    fetchBackendCategories();
    return () => {
      isMounted = false;
    };
  }, []);

  const categoriesScrollRef = useRef<HTMLDivElement | null>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const checkScroll = useCallback(() => {
    const el = categoriesScrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 5);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 5);
  }, []);

  useEffect(() => {
    checkScroll();
    const el = categoriesScrollRef.current;
    if (el) {
      el.addEventListener('scroll', checkScroll, { passive: true });
      window.addEventListener('resize', checkScroll);
      return () => {
        el.removeEventListener('scroll', checkScroll);
        window.removeEventListener('resize', checkScroll);
      };
    }
  }, [categories, checkScroll]);

  const scrollCategories = (direction: 'left' | 'right') => {
    const el = categoriesScrollRef.current;
    if (!el) return;
    const offset = direction === 'left' ? -260 : 260;
    el.scrollBy({ left: offset, behavior: 'smooth' });
  };

  const handleCategoryChange = (catId: string) => {
    setSelectedCategory(catId);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (catId && catId !== 'all') {
        url.searchParams.set('category', catId);
      } else {
        url.searchParams.delete('category');
      }
      window.history.replaceState(window.history.state, '', url.toString());
    }
  };

  const handleSearchChange = (query: string) => {
    setSearchQuery(query);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (query.trim()) {
        url.searchParams.set('search', query.trim());
      } else {
        url.searchParams.delete('search');
        url.searchParams.delete('q');
      }
      window.history.replaceState(window.history.state, '', url.toString());
    }
  };

  const handleSortChange = (newSort: 'featured' | 'price-low' | 'price-high' | 'duration') => {
    setSortBy(newSort);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (newSort && newSort !== 'featured') {
        url.searchParams.set('sort', newSort);
      } else {
        url.searchParams.delete('sort');
      }
      window.history.replaceState(window.history.state, '', url.toString());
    }
  };

  // Safe batch loader: loads the next 9 services via backend pagination
  const loadNextBatch = useCallback(() => {
    if (isLoadingMore || !hasNextPage || isFetchingRef.current) return;
    fetchServicesPage(currentPage + 1, true);
  }, [isLoadingMore, hasNextPage, currentPage, fetchServicesPage]);

  // IntersectionObserver for automated infinite scroll
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || !hasNextPage || isLoadingMore || isLoading) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const first = entries[0];
        if (first.isIntersecting && !isFetchingRef.current) {
          loadNextBatch();
        }
      },
      {
        root: null,
        rootMargin: '250px',
        threshold: 0.1,
      }
    );

    observer.observe(sentinel);

    return () => {
      observer.unobserve(sentinel);
      observer.disconnect();
    };
  }, [hasNextPage, isLoadingMore, isLoading, loadNextBatch]);

  const visibleServices = services;
  const filtered = services;
  const hasMore = hasNextPage;

  return (
    <div className="relative min-h-screen flex flex-col justify-between w-full bg-[#FCF8ED] m-0 p-0 overflow-x-clip selection:bg-amber-400">
      <Navbar />

      {/* HERO BANNER SECTION */}
      <PageHero
        eyebrow={t(
          'SACRED VEDIC RITUALS • POOJA & HAVAN • DIVINE BLESSINGS',
          'पावन वैदिक अनुष्ठान • पूजा व महाहवन • ईश्वरीय कृपा'
        )}
        title={t('Vedic Astrology & Pooja Services', 'वैदिक ज्योतिष एवं पूजा सेवाएं')}
        description={t(
          '29 Consecrated Astrological Consultations, Sacred Yagya Rituals, Energy Sciences, and Vedic Education Courses by Dr. Pandit Vishal Dubey (AstroVD).',
          'पूज्य डॉ. पंडित विशाल दुबे (AstroVD) द्वारा 29 सिद्ध ज्योतिष परामर्श, पावन यज्ञ अनुष्ठान, ऊर्जा विज्ञान एवं वैदिक शिक्षण पाठ्यक्रम।'
        )}
        imageDesktop="/services/golden-hindu-puja-altar.png"
        imageMobile="/images/services-hero-mobile.webp"
        hideTextOnMobile
        theme="dark"
        eyebrowClassName="text-[#FFE4A0] drop-shadow-[0_1px_2px_rgba(30,12,8,0.65)]"
      />

      {/* Rotating Saffron & Lotus Pink Mandala / Yantra Background Watermarks */}
      <div className="relative flex-1 w-full">
        <div
          className="mandala-saffron-pink animate-spin-slow -top-6 -right-28 sm:-right-36 absolute w-80 sm:w-[440px] h-80 sm:h-[440px] pointer-events-none select-none z-0 opacity-45"
          aria-hidden="true"
        />
        <div
          className="yantra-saffron-pink animate-spin-slow-reverse absolute top-[520px] -left-28 sm:-left-36 w-80 sm:w-[440px] h-80 sm:h-[440px] pointer-events-none select-none z-0 opacity-42"
          aria-hidden="true"
        />
        <div
          className="mandala-saffron-pink animate-spin-slow absolute bottom-24 -right-28 sm:-right-36 w-72 sm:w-96 h-72 sm:h-96 pointer-events-none select-none z-0 opacity-40"
          aria-hidden="true"
        />

      <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 py-6 sm:py-9 space-y-6 sm:space-y-7">

        {/* Search & Category Filter Bar */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white/85 backdrop-blur-md px-4 py-3 sm:px-5 sm:py-3.5 rounded-2xl sm:rounded-3xl border border-stone-200/70 shadow-sm">
          {/* Search Input */}
          <div className="relative w-full sm:max-w-md">
            <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder={t('Search services (e.g. Mangal Dosh, Kundli, Tarot)...', 'सेवाएं खोजें (उदा. मंगल दोष, कुंडली, टैरो)...')}
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              className="w-full pl-10 pr-9 py-2 sm:py-2.5 rounded-full bg-stone-50 border border-stone-200 text-xs sm:text-sm text-stone-800 placeholder-stone-400 shadow-xs focus:bg-white focus:outline-none focus:border-stone-400 focus:ring-1 focus:ring-stone-200 transition-colors"
            />
            {searchQuery && (
              <button
                onClick={() => handleSearchChange('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Category Dropdown with Snug Auto-Fitting Arrow */}
          <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
            <div className="flex items-center gap-1.5 text-stone-700 text-xs sm:text-sm font-semibold">
              <Filter className="w-4 h-4 text-stone-600" />
              <span>{t('Category:', 'श्रेणी:')}</span>
            </div>
            {(() => {
              const activeCat = categories.find((c) => c.id === selectedCategory) || categories[0];
              const label = activeCat ? (language === 'hi' ? `${activeCat.labelHi} (${activeCat.count})` : `${activeCat.labelEn} (${activeCat.count})`) : '';
              return (
                <div className="relative group inline-flex items-center">
                  <select
                    value={selectedCategory}
                    onChange={(e) => handleCategoryChange(e.target.value)}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10 text-xs sm:text-sm"
                    aria-label={t('Category filter', 'श्रेणी फिल्टर')}
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {language === 'hi' ? `${c.labelHi} (${c.count})` : `${c.labelEn} (${c.count})`}
                      </option>
                    ))}
                  </select>
                  <div className="flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-full bg-white border border-stone-200 group-hover:border-stone-300 text-xs sm:text-sm font-semibold text-stone-800 shadow-xs transition-colors pointer-events-none">
                    <span>{label}</span>
                    <ChevronDown className="w-3.5 h-3.5 text-stone-500 shrink-0" />
                  </div>
                </div>
              );
            })()}
          </div>
        </div>

        {/* Count & Category Pills Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-1">
          <div className="font-bold text-stone-800 text-xs sm:text-sm flex items-center gap-2">

            <span>
              {language === 'hi' ? (
                <>प्रदर्शित <span className="text-[#5B0D15] font-extrabold">{visibleServices.length}</span> कुल <span className="text-stone-900 font-extrabold">{totalCount}</span> प्रामाणिक वैदिक सेवाएं</>
              ) : (
                <>Showing <span className="text-[#5B0D15] font-extrabold">{visibleServices.length}</span> of <span className="text-stone-900 font-extrabold">{totalCount}</span> authentic services</>
              )}
            </span>
          </div>

          <div className="relative w-full group/nav">
            {canScrollLeft && (
              <button
                type="button"
                onClick={() => scrollCategories('left')}
                aria-label={t('Previous categories', 'पिछली श्रेणियां')}
                className="absolute -left-3 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-white/95 hover:bg-amber-50 text-stone-800 border border-stone-200 shadow-md flex items-center justify-center transition-all cursor-pointer hover:scale-105 active:scale-95"
              >
                <ChevronLeft className="w-4 h-4 stroke-[2.5]" />
              </button>
            )}

            <div
              ref={categoriesScrollRef}
              className="w-full flex items-center gap-2 sm:gap-2.5 overflow-x-auto no-scrollbar py-1.5 scroll-smooth [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden pr-6 sm:pr-10"
              style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
              role="tablist"
              aria-label="Service Categories"
            >
              {categories.map((cat) => {
                const isSelected = selectedCategory === cat.id;
                const label = language === 'hi' ? `${cat.labelHi} (${cat.count})` : `${cat.labelEn} (${cat.count})`;
                return (
                  <button
                    key={cat.id}
                    onClick={() => handleCategoryChange(cat.id)}
                    role="tab"
                    aria-selected={isSelected}
                    className={`shrink-0 whitespace-nowrap px-4 py-2 rounded-full text-xs sm:text-sm font-serif font-bold transition-all duration-200 cursor-pointer flex items-center justify-center border-[1.5px] ${
                      isSelected
                        ? 'bg-[#79243b] hover:bg-[#621b2e] text-[#FCD34D] border-[#F5C252] hover:border-[#FFEAA0] shadow-[0_0_10px_rgba(245,194,82,0.35)]'
                        : 'bg-[#FFFDF9] hover:bg-[#FFF1DF] text-[#573323] hover:text-[#79243b] border-[#E9BD83]'
                    }`}
                  >
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>

            {canScrollRight && (
              <>
                <div className="pointer-events-none absolute right-0 top-0 bottom-0 w-16 bg-gradient-to-l from-[#FAF7F2] via-[#FAF7F2]/80 to-transparent z-10" />
                <button
                  type="button"
                  onClick={() => scrollCategories('right')}
                  aria-label={t('Next categories', 'अगली श्रेणियां')}
                  className="absolute -right-3 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-white/95 hover:bg-amber-50 text-stone-800 border border-stone-200 shadow-md flex items-center justify-center transition-all cursor-pointer hover:scale-105 active:scale-95"
                >
                  <ChevronRight className="w-4 h-4 stroke-[2.5]" />
                </button>
              </>
            )}
          </div>
        </div>

        {/* Search Results Banner */}
        {searchQuery.trim() && (
          <div className="flex items-center justify-between bg-white border border-[#EAE0D0] rounded-xl p-3 sm:px-4 max-w-5xl mx-auto shadow-2xs">
            <div className="flex items-center gap-2 text-xs sm:text-sm text-[#2D1408]">

              <span>
                {t('Results for', 'इसके लिए परिणाम:')}{' '}
                <strong className="text-[#522311]">"{searchQuery}"</strong>
                <span className="text-[#8C7E72] ml-1.5 font-normal">
                  ({totalCount} {t('services found', 'सेवाएं मिलीं')})
                </span>
              </span>
            </div>
            <button
              onClick={() => handleSearchChange('')}
              className="text-xs font-bold text-[#522311] hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>{t('Clear search', 'हटाएं')}</span>
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Empty State when search/filter returns zero services */}
        {filtered.length === 0 && (
          <div className="text-center py-12 px-4 max-w-md mx-auto space-y-4 bg-white rounded-2xl border border-[#EAE0D0] p-6 shadow-xs">
            <div className="w-14 h-14 rounded-full bg-[#FAF6ED] border border-[#EAE0D0] text-[#522311] flex items-center justify-center mx-auto">
              <Search className="w-6 h-6" />
            </div>
            <h3 className="font-serif font-bold text-base text-[#2D1408]">
              {t('No Services Found', 'कोई सेवा नहीं मिली')}
            </h3>
            <p className="text-xs text-[#706256] leading-relaxed">
              {t(
                `We couldn't find any services matching "${searchQuery}". Try searching for keywords like "Kundli", "Mangal Dosh", "Tarot", or "Pooja".`,
                `"${searchQuery}" से मेल खाने वाली कोई सेवा नहीं मिली। कृपया "कुंडली", "मंगल दोष", या "पूजा" खोजें।`
              )}
            </p>
            <button
              onClick={() => {
                handleSearchChange('');
                setSelectedCategory('all');
              }}
              className="px-4 py-2 rounded-full bg-[#522311] hover:bg-[#3D1A0D] text-white text-xs font-semibold shadow-xs transition-all cursor-pointer"
            >
              {t('View All Services', 'सभी सेवाएं देखें')}
            </button>
          </div>
        )}

        {/* Services Cards Grid (Initial 9, then +9 per scroll batch) */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5 lg:gap-5 items-stretch" id="services-grid">
          {visibleServices.map((item) => {
            const tr = language === 'hi' ? SERVICES_TRANSLATIONS[item.id] : null;
            const displayTitle = tr ? tr.titleHi : item.title;
            const displayCatTag = tr ? tr.categoryTagHi : item.categoryTag;
            const displayPandit = tr ? tr.panditHi : item.pandit;
            const displayDesc = tr ? tr.descHi : item.desc;
            const displayBadge = tr && tr.badgeHi ? tr.badgeHi : item.badge;
            const isExpanded = !!expandedCards[item.id];

            return (
              <MotionServiceCard
                key={item.id}
                item={item}
                displayTitle={displayTitle}
                displayCatTag={displayCatTag}
                displayPandit={displayPandit}
                displayDesc={displayDesc}
                displayBadge={displayBadge}
                isExpanded={isExpanded}
                onToggleExpand={toggleExpand}
                onWhatsApp={openWhatsApp}
                onSelectService={(srv) => setSelectedService(srv)}
                t={t}
                language={language}
              />
            );
          })}
        </div>

        {/* Infinite Scroll Sentinel & Controls (Batches of 9) */}
        <div
          ref={sentinelRef}
          className="w-full py-6 flex flex-col items-center justify-center space-y-4"
          aria-live="polite"
        >
          {/* Loading Indicator */}
          {isLoadingMore && (
            <div className="flex items-center gap-3 px-6 py-3 rounded-full bg-amber-50/90 border border-amber-300/80 text-[#5B0D15] shadow-md animate-pulse">
              <Loader2 className="w-5 h-5 animate-spin text-amber-700" />
              <span className="text-xs sm:text-sm font-semibold">
                {t('Loading next sacred services...', 'अगली पावन सेवाएं लोड हो रही हैं...')}
              </span>
            </div>
          )}

          {/* Error Alert with Retry */}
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
                className="shine shine-md shine-light inline-flex items-center gap-2.5 px-7 py-3 rounded-full bg-white hover:bg-amber-50 border border-stone-300 hover:border-amber-400 text-stone-800 hover:text-[#5B0D15] text-xs sm:text-sm font-bold shadow-sm hover:shadow-md transition-all duration-300 cursor-pointer group"
                aria-label={t('Load next 9 services', 'अगली 9 सेवाएं लोड करें')}
              >
                <span>{t('Load More Sacred Services', 'और भी सेवाएं देखें')}</span>
                <span className="text-[11px] text-amber-700 font-semibold bg-amber-100/80 px-2.5 py-0.5 rounded-full">
                  +9 ({visibleServices.length}/{totalCount})
                </span>
              </button>
            </div>
          )}
        </div>

      </main>
      </div>

      {/* VisionOS Spatial Modal Preview */}
      {selectedService && (() => {
        const tr = language === 'hi' ? SERVICES_TRANSLATIONS[selectedService.id] : null;
        const displayTitle = tr ? tr.titleHi : selectedService.title;
        const displayCatTag = tr ? tr.categoryTagHi : selectedService.categoryTag;
        const displayPandit = tr ? tr.panditHi : selectedService.pandit;
        const displayDesc = tr ? tr.descHi : selectedService.desc;
        const displayBadge = tr && tr.badgeHi ? tr.badgeHi : selectedService.badge;

        return (
          <SpatialServiceModal
            service={selectedService}
            displayTitle={displayTitle}
            displayCatTag={displayCatTag}
            displayPandit={displayPandit}
            displayDesc={displayDesc}
            displayBadge={displayBadge}
            isOpen={!!selectedService}
            onClose={() => setSelectedService(null)}
            onWhatsApp={openWhatsApp}
            t={t}
            language={language}
          />
        );
      })()}

      <Footer />
    </div>
  );
}
