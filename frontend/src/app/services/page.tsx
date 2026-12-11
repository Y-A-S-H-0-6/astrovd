'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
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
  Check,
  SlidersHorizontal,
  ArrowUpDown,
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

  const router = useRouter();
  const [mobileCategorySheetOpen, setMobileCategorySheetOpen] = useState(false);
  const [mobileFiltersSheetOpen, setMobileFiltersSheetOpen] = useState(false);
  const [mobileSortSheetOpen, setMobileSortSheetOpen] = useState(false);
  const [selectedPrices, setSelectedPrices] = useState<string[]>([]);
  const [selectedDurations, setSelectedDurations] = useState<string[]>([]);
  const [mobileSortBy, setMobileSortBy] = useState<'featured' | 'price_asc' | 'price_desc' | 'dur_asc' | 'name_asc'>('featured');
  const [isMounted, setIsMounted] = useState(false);
  const categoryPillRef = useRef<HTMLButtonElement>(null);
  const categorySheetRef = useRef<HTMLDivElement>(null);
  const filtersPillRef = useRef<HTMLButtonElement>(null);
  const filtersSheetRef = useRef<HTMLDivElement>(null);
  const sortPillRef = useRef<HTMLButtonElement>(null);
  const sortSheetRef = useRef<HTMLDivElement>(null);

  const parseServicePrice = (priceStr?: string): number | null => {
    if (!priceStr) return null;
    if (priceStr.toUpperCase().includes('FREE')) return 0;
    const digits = priceStr.replace(/[^0-9]/g, '');
    return digits ? Number(digits) : null;
  };

  const parseServiceDuration = (durStr?: string): number | null => {
    if (!durStr) return null;
    const m = durStr.match(/(\d+)/);
    return m ? Number(m[1]) : null;
  };

  useEffect(() => {
    setIsMounted(true);
    const params = new URLSearchParams(window.location.search);
    const qParam = params.get('q');
    if (qParam) setSearchQuery(qParam);
    const sortParam = params.get('sort');
    if (sortParam && ['featured', 'price_asc', 'price_desc', 'dur_asc', 'name_asc'].includes(sortParam)) {
      setMobileSortBy(sortParam as any);
    }
    const priceParam = params.get('price');
    if (priceParam) setSelectedPrices(priceParam.split(',').filter(Boolean));
    const durParam = params.get('dur');
    if (durParam) setSelectedDurations(durParam.split(',').filter(Boolean));
  }, []);

  const syncUrlParams = (nextQ: string, nextSort: string, nextPrices: string[], nextDurs: string[]) => {
    const params = new URLSearchParams();
    const cleanedQ = nextQ.trim().replace(/\s+/g, ' ');
    if (cleanedQ) params.set('q', cleanedQ);
    if (nextSort && nextSort !== 'featured') params.set('sort', nextSort);
    if (nextPrices.length > 0) params.set('price', nextPrices.join(','));
    if (nextDurs.length > 0) params.set('dur', nextDurs.join(','));
    const qs = params.toString();
    router.replace(qs ? `/services?${qs}` : '/services', { scroll: false });
  };

  useEffect(() => {
    const onServicesSearch = (e: Event) => {
      const q = (e as CustomEvent<string>).detail ?? '';
      setSearchQuery(q);
    };
    window.addEventListener('astro-services-search', onServicesSearch);
    return () => window.removeEventListener('astro-services-search', onServicesSearch);
  }, []);

  useEffect(() => {
    if (!mobileCategorySheetOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const sheetEl = categorySheetRef.current;
    const timer = setTimeout(() => {
      const firstFocusable = sheetEl?.querySelector<HTMLElement>(
        'button:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      firstFocusable?.focus();
    }, 20);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileCategorySheetOpen(false);
        categoryPillRef.current?.focus();
        return;
      }
      if (e.key === 'Tab' && sheetEl) {
        const focusables = Array.from(
          sheetEl.querySelectorAll<HTMLElement>('button:not([disabled]), [tabindex]:not([tabindex="-1"])')
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [mobileCategorySheetOpen]);

  const handleSearchChange = (query: string) => {
    setSearchQuery(query);
    syncUrlParams(query, mobileSortBy, selectedPrices, selectedDurations);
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

  const baseServices = services;
  const filteredByMobileControls = baseServices.filter((srv) => {
    if (selectedPrices.length > 0) {
      const p = parseServicePrice(srv.price);
      if (p === null) return false;
      const matchesPrice = selectedPrices.some((bucket) => {
        if (bucket === 'free') return p === 0;
        if (bucket === 'under_1500') return p > 0 && p < 1500;
        if (bucket === '1500_5000') return p >= 1500 && p <= 5000;
        if (bucket === 'above_5000') return p > 5000;
        return false;
      });
      if (!matchesPrice) return false;
    }
    if (selectedDurations.length > 0) {
      const d = parseServiceDuration((srv as any).duration || (srv as any).timing);
      if (d === null) return false;
      const matchesDur = selectedDurations.some((bucket) => {
        if (bucket === 'lte_20') return d <= 20;
        if (bucket === '30') return d === 30;
        if (bucket === '45') return d === 45;
        if (bucket === 'gte_60') return d >= 60;
        return false;
      });
      if (!matchesDur) return false;
    }
    return true;
  });

  const visibleServices = [...filteredByMobileControls].sort((a, b) => {
    if (mobileSortBy === 'price_asc') {
      return (parseServicePrice(a.price) ?? Number.MAX_SAFE_INTEGER) - (parseServicePrice(b.price) ?? Number.MAX_SAFE_INTEGER);
    }
    if (mobileSortBy === 'price_desc') {
      return (parseServicePrice(b.price) ?? -1) - (parseServicePrice(a.price) ?? -1);
    }
    if (mobileSortBy === 'dur_asc') {
      return (parseServiceDuration((a as any).duration || (a as any).timing) ?? Number.MAX_SAFE_INTEGER) - (parseServiceDuration((b as any).duration || (b as any).timing) ?? Number.MAX_SAFE_INTEGER);
    }
    if (mobileSortBy === 'name_asc') {
      return a.title.localeCompare(b.title);
    }
    return 0;
  });

  const activeFilterGroupsCount = (selectedPrices.length > 0 ? 1 : 0) + (selectedDurations.length > 0 ? 1 : 0);
  const hasAnyMobileFilter = activeFilterGroupsCount > 0 || mobileSortBy !== 'featured' || Boolean(searchQuery.trim());

  const clearAllMobileFilters = () => {
    setSelectedPrices([]);
    setSelectedDurations([]);
    setMobileSortBy('featured');
    setSearchQuery('');
    syncUrlParams('', 'featured', [], []);
  };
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

      <main className="relative z-10 max-w-7xl mx-auto px-4 md:px-6 lg:px-12 pt-6 pb-[80px] md:py-9 space-y-4 md:space-y-7">

        {/* Mobile-Only Control Row: Category Pill (Left) + Filters & Sort Capsule (Right) */}
        {(() => {
          const activeCat = categories.find((c) => c.id === selectedCategory) || categories[0];
          const isFiltered = selectedCategory !== 'all';
          const pillLabel = isFiltered && activeCat
            ? (language === 'hi' ? activeCat.labelHi : activeCat.labelEn)
            : t('Category', 'श्रेणी');
          return (
            <div className="md:hidden space-y-2 mt-3 mb-2">
              <div className="flex items-center justify-end gap-2">
                {/* Right: White Capsule with Filters & Category */}
                <div className="shrink-0 inline-flex items-center gap-1 p-[3px] rounded-full bg-white border border-[rgba(201,150,60,0.35)] shadow-xs">
                  <button
                    ref={filtersPillRef}
                    type="button"
                    onClick={() => setMobileFiltersSheetOpen(true)}
                    aria-haspopup="dialog"
                    aria-expanded={mobileFiltersSheetOpen}
                    className={`relative inline-flex items-center gap-1 h-8 px-3 rounded-full text-[13px] font-semibold whitespace-nowrap cursor-pointer before:content-[''] before:absolute before:-inset-y-1.5 before:inset-x-0 ${
                      activeFilterGroupsCount > 0
                        ? 'bg-[#79243b] text-[#FCD34D]'
                        : 'text-[#7A1F3D]'
                    }`}
                  >
                    <SlidersHorizontal className="w-4 h-4 shrink-0" />
                    <span>{t('Filters', 'फ़िल्टर्स')}</span>
                    {activeFilterGroupsCount > 0 && (
                      <span className="ml-0.5 w-4 h-4 rounded-full bg-[#E0A83C] text-[#2A1810] text-[10px] font-bold flex items-center justify-center leading-none">
                        {activeFilterGroupsCount}
                      </span>
                    )}
                    <ChevronDown className="w-3.5 h-3.5 shrink-0 max-[339px]:hidden" />
                  </button>

                  <button
                    ref={sortPillRef}
                    type="button"
                    onClick={() => setMobileCategorySheetOpen(true)}
                    aria-haspopup="dialog"
                    aria-expanded={mobileCategorySheetOpen}
                    className={`relative inline-flex items-center gap-1 h-8 px-3 rounded-full text-[13px] font-semibold whitespace-nowrap cursor-pointer before:content-[''] before:absolute before:-inset-y-1.5 before:inset-x-0 ${
                      isFiltered
                        ? 'bg-[#79243b] text-[#FCD34D]'
                        : 'text-[#7A1F3D]'
                    }`}
                  >
                    <Filter className="w-3.5 h-3.5 shrink-0" />
                    <span className="max-w-[32vw] truncate">{pillLabel}</span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 shrink-0 max-[339px]:hidden transition-transform duration-200 ${
                        mobileCategorySheetOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                </div>
              </div>

              {/* Active Filter Chips Row */}
              {hasAnyMobileFilter && (
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  {searchQuery.trim() && (
                    <button
                      type="button"
                      onClick={() => handleSearchChange('')}
                      className="inline-flex items-center gap-1 h-8 px-3 rounded-full bg-[#79243b] text-[#FCD34D] text-[12px] font-semibold cursor-pointer"
                    >
                      <span>{t('Search:', 'खोज:')} {searchQuery.trim()}</span>
                      <X className="w-3 h-3" />
                    </button>
                  )}
                  {selectedPrices.map((p) => {
                    const labels: Record<string, string> = {
                      free: t('Free', 'निःशुल्क'),
                      under_1500: t('Under ₹1,500', '₹1,500 से कम'),
                      '1500_5000': '₹1,500 - ₹5,000',
                      above_5000: t('Above ₹5,000', '₹5,000 से अधिक'),
                    };
                    return (
                      <button
                        key={p}
                        type="button"
                        onClick={() => {
                          const next = selectedPrices.filter((x) => x !== p);
                          setSelectedPrices(next);
                          syncUrlParams(searchQuery, sortBy, next, selectedDurations);
                        }}
                        className="inline-flex items-center gap-1 h-8 px-3 rounded-full bg-[#79243b] text-[#FCD34D] text-[12px] font-semibold cursor-pointer"
                      >
                        <span>{labels[p] || p}</span>
                        <X className="w-3 h-3" />
                      </button>
                    );
                  })}
                  {selectedDurations.map((d) => {
                    const labels: Record<string, string> = {
                      lte_20: t('Up to 20 mins', '20 मिनट तक'),
                      '30': t('30 mins', '30 मिनट'),
                      '45': t('45 mins', '45 मिनट'),
                      gte_60: t('60+ mins', '60+ मिनट'),
                    };
                    return (
                      <button
                        key={d}
                        type="button"
                        onClick={() => {
                          const next = selectedDurations.filter((x) => x !== d);
                          setSelectedDurations(next);
                          syncUrlParams(searchQuery, sortBy, selectedPrices, next);
                        }}
                        className="inline-flex items-center gap-1 h-8 px-3 rounded-full bg-[#79243b] text-[#FCD34D] text-[12px] font-semibold cursor-pointer"
                      >
                        <span>{labels[d] || d}</span>
                        <X className="w-3 h-3" />
                      </button>
                    );
                  })}
                  {mobileSortBy !== 'featured' && (
                    <button
                      type="button"
                      onClick={() => {
                        setMobileSortBy('featured');
                        syncUrlParams(searchQuery, 'featured', selectedPrices, selectedDurations);
                      }}
                      className="inline-flex items-center gap-1 h-8 px-3 rounded-full bg-[#79243b] text-[#FCD34D] text-[12px] font-semibold cursor-pointer"
                    >
                      <span>{t('Sorted', 'क्रमबद्ध')}</span>
                      <X className="w-3 h-3" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={clearAllMobileFilters}
                    className="h-8 px-2 text-[12px] font-bold text-[#7A1F3D] underline cursor-pointer"
                  >
                    {t('Clear all', 'सभी साफ़ करें')}
                  </button>
                </div>
              )}
            </div>
          );
        })()}

        {/* Search & Category Filter Bar (Desktop/Tablet md+ only) */}
        <div className="hidden md:flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 bg-white/85 backdrop-blur-md px-5 py-3.5 rounded-3xl border border-stone-200/70 shadow-sm">
          {/* Search Input */}
          <div className="relative w-full md:max-w-md h-[52px] md:h-auto rounded-full p-[1.5px] md:p-0 bg-gradient-to-r from-[#C9963C] to-[#7A1F3D] md:bg-none focus-within:bg-[#7A1F3D] focus-within:shadow-[0_0_0_4px_rgba(224,168,60,0.25)] md:focus-within:shadow-none transition-all duration-150 motion-reduce:transition-none">
            <div className="relative flex items-center w-full h-full bg-white md:bg-stone-50 rounded-full pl-2 pr-1.5 md:p-0 shadow-inner md:shadow-none">
              <div className="w-[34px] h-[34px] rounded-full bg-[#7A1F3D]/10 text-[#7A1F3D] flex items-center justify-center shrink-0 md:hidden">
                <Search className="w-4 h-4" />
              </div>
              <Search className="hidden md:block w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="services-search-input"
                type="text"
                placeholder={t('Search services, e.g. Kundli', 'सेवाएं खोजें, उदा. कुंडली')}
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                className="w-full h-full pl-2.5 md:pl-10 pr-2 md:pr-9 md:py-2.5 rounded-full bg-transparent md:border md:border-stone-200 text-[16px] md:text-sm text-stone-800 placeholder-stone-400 md:focus:bg-white focus:outline-none md:focus:border-stone-400 md:focus:ring-1 md:focus:ring-stone-200 transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => handleSearchChange('')}
                  className="w-8 h-8 flex items-center justify-center text-stone-400 hover:text-stone-600 cursor-pointer shrink-0 md:absolute md:right-3 md:top-1/2 md:-translate-y-1/2"
                  aria-label="Clear search"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => document.getElementById('services-search-input')?.focus()}
                className="w-10 h-10 rounded-full bg-[#7A1F3D] text-white flex items-center justify-center shrink-0 md:hidden cursor-pointer active:scale-95"
                aria-label={t('Focus search', 'खोजें')}
              >
                <Search className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Category Dropdown with Snug Auto-Fitting Arrow */}
          <div className="flex items-center justify-between md:justify-end gap-2.5 w-full md:w-auto h-12 md:h-auto rounded-full bg-white md:bg-transparent border border-[rgba(201,150,60,0.35)] md:border-0 px-3 md:px-0">
            <div className="flex items-center gap-2 text-stone-600 text-[13px] md:text-sm font-medium md:font-semibold shrink-0">
              <span className="w-7 h-7 rounded-full bg-[#7A1F3D]/10 text-[#7A1F3D] flex items-center justify-center md:hidden">
                <Filter className="w-3.5 h-3.5" />
              </span>
              <Filter className="hidden md:block w-4 h-4 text-stone-600" />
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
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10 text-sm"
                    aria-label={t('Category filter', 'श्रेणी फिल्टर')}
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {language === 'hi' ? `${c.labelHi} (${c.count})` : `${c.labelEn} (${c.count})`}
                      </option>
                    ))}
                  </select>
                  <div className="flex items-center gap-1.5 md:gap-2 px-2 md:px-4 py-1.5 md:py-2 rounded-full bg-transparent md:bg-white md:border md:border-stone-200 md:group-hover:border-stone-300 text-sm font-bold md:font-semibold text-[#7A1F3D] md:text-stone-800 md:shadow-xs transition-colors pointer-events-none">
                    <span>{label}</span>
                    <ChevronDown className="w-4 h-4 text-[#7A1F3D] md:text-stone-500 shrink-0" />
                  </div>
                </div>
              );
            })()}
          </div>
        </div>

        {/* Count & Category Pills Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-0 md:px-1">
          <div className="font-bold text-stone-800 text-[13px] md:text-sm flex items-center gap-2">

            <span>
              {language === 'hi' ? (
                <>प्रदर्शित <span className="text-[#5B0D15] font-extrabold">{visibleServices.length}</span> कुल <span className="text-stone-900 font-extrabold">{totalCount}</span> प्रामाणिक वैदिक सेवाएं</>
              ) : (
                <>Showing <span className="text-[#5B0D15] font-extrabold">{visibleServices.length}</span> of <span className="text-stone-900 font-extrabold">{totalCount}</span> authentic services</>
              )}
            </span>
          </div>

          <div className="hidden md:block relative w-full group/nav">
            {canScrollLeft && (
              <button
                type="button"
                onClick={() => scrollCategories('left')}
                aria-label={t('Previous categories', 'पिछली श्रेणियां')}
                className="hidden md:flex absolute -left-3 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-white/95 hover:bg-amber-50 text-stone-800 border border-stone-200 shadow-md items-center justify-center transition-all cursor-pointer hover:scale-105 active:scale-95"
              >
                <ChevronLeft className="w-4 h-4 stroke-[2.5]" />
              </button>
            )}

            <div
              ref={categoriesScrollRef}
              className="w-full flex items-center gap-2 md:gap-2.5 overflow-x-auto snap-x snap-proximity no-scrollbar py-1.5 px-4 md:px-0 md:pr-10 scroll-smooth [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              style={{
                scrollbarWidth: 'none',
                msOverflowStyle: 'none',
                WebkitMaskImage: canScrollRight ? 'linear-gradient(to right, black calc(100% - 28px), transparent 100%)' : 'none',
                maskImage: canScrollRight ? 'linear-gradient(to right, black calc(100% - 28px), transparent 100%)' : 'none',
              }}
              role="tablist"
              aria-label="Service Categories"
            >
              {categories.map((cat) => {
                const isSelected = selectedCategory === cat.id;
                const label = language === 'hi' ? `${cat.labelHi} (${cat.count})` : `${cat.labelEn} (${cat.count})`;
                return (
                  <button
                    key={cat.id}
                    onClick={(e) => {
                      handleCategoryChange(cat.id);
                      e.currentTarget.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
                    }}
                    role="tab"
                    aria-selected={isSelected}
                    className={`shrink-0 snap-start whitespace-nowrap h-[38px] md:h-auto px-3.5 md:px-4 md:py-2 rounded-full text-[13px] md:text-sm font-serif font-semibold md:font-bold transition-all duration-200 cursor-pointer flex items-center justify-center border-[1.5px] ${
                      isSelected
                        ? 'bg-[#79243b] md:hover:bg-[#621b2e] text-[#FCD34D] border-[#F5C252] md:hover:border-[#FFEAA0] shadow-[0_0_10px_rgba(245,194,82,0.35)]'
                        : 'bg-[#FFFDF9] md:hover:bg-[#FFF1DF] text-[#573323] md:hover:text-[#79243b] border-[#E9BD83]'
                    }`}
                  >
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>

            {canScrollRight && (
              <>
                <div className="pointer-events-none absolute right-0 top-0 bottom-0 w-12 md:w-16 bg-gradient-to-l from-[#FAF7F2] via-[#FAF7F2]/80 to-transparent z-10" />
                <button
                  type="button"
                  onClick={() => scrollCategories('right')}
                  aria-label={t('Next categories', 'अगली श्रेणियां')}
                  className="hidden md:flex absolute -right-3 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-white/95 hover:bg-amber-50 text-stone-800 border border-stone-200 shadow-md items-center justify-center transition-all cursor-pointer hover:scale-105 active:scale-95"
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
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5 lg:gap-5 items-stretch scroll-mt-[88px]" id="services-grid">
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

      {/* Mobile Category Bottom Sheet (< 768px) */}
      {isMounted && mobileCategorySheetOpen && createPortal(
        <div className="md:hidden fixed inset-0 z-[1000] flex items-end justify-center">
          <div
            className="fixed inset-0 bg-[rgba(40,15,5,0.45)] transition-opacity duration-200 motion-reduce:transition-none"
            onClick={() => {
              setMobileCategorySheetOpen(false);
              categoryPillRef.current?.focus();
            }}
          />
          <div
            ref={categorySheetRef}
            role="dialog"
            aria-modal="true"
            aria-label={t('Select Category', 'श्रेणी चुनें')}
            className="relative z-10 w-full bg-[#FFFDF9] rounded-t-[20px] shadow-2xl max-h-[70dvh] overflow-y-auto overscroll-contain p-4"
            style={{ paddingBottom: 'calc(16px + env(safe-area-inset-bottom))' }}
          >
            <div className="w-10 h-1 rounded-full bg-stone-300 mx-auto mb-3" aria-hidden="true" />
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-serif font-semibold text-base text-[#552E24]">
                {t('Select Category', 'श्रेणी चुनें')}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setMobileCategorySheetOpen(false);
                  categoryPillRef.current?.focus();
                }}
                className="w-11 h-11 rounded-full bg-[#FFF3E8] text-[#6B4A55] flex items-center justify-center cursor-pointer"
                aria-label={t('Close', 'बंद करें')}
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="divide-y divide-stone-100">
              {categories.map((cat) => {
                const isSelected = selectedCategory === cat.id;
                const catLabel = language === 'hi' ? cat.labelHi : cat.labelEn;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      handleCategoryChange(cat.id);
                      setMobileCategorySheetOpen(false);
                      document.getElementById('services-grid')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      categoryPillRef.current?.focus();
                    }}
                    className={`w-full min-h-[52px] px-3 py-2 text-left flex items-center justify-between transition-colors cursor-pointer ${
                      isSelected ? 'bg-[#79243b]/10 text-[#7A1F3D] font-bold rounded-xl' : 'text-[#342923] font-medium'
                    }`}
                  >
                    <span className="text-[15px]">{catLabel}</span>
                    <span className="flex items-center gap-2 text-xs font-semibold">
                      <span className="text-stone-500">({cat.count})</span>
                      {isSelected && <Check className="w-4 h-4 text-[#7A1F3D]" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Mobile Filters Bottom Sheet (< 768px) */}
      {isMounted && mobileFiltersSheetOpen && createPortal(
        <div className="md:hidden fixed inset-0 z-[1000] flex items-end justify-center">
          <div
            className="fixed inset-0 bg-[rgba(40,15,5,0.45)] transition-opacity duration-200 motion-reduce:transition-none"
            onClick={() => {
              setMobileFiltersSheetOpen(false);
              filtersPillRef.current?.focus();
            }}
          />
          <div
            ref={filtersSheetRef}
            role="dialog"
            aria-modal="true"
            aria-label={t('Filters', 'फ़िल्टर्स')}
            className="relative z-10 w-full bg-[#FFFDF9] rounded-t-[20px] shadow-2xl max-h-[80dvh] overflow-y-auto overscroll-contain p-4 flex flex-col gap-4"
            style={{ paddingBottom: 'calc(16px + env(safe-area-inset-bottom))' }}
          >
            <div className="w-10 h-1 rounded-full bg-stone-300 mx-auto" aria-hidden="true" />
            <div className="flex items-center justify-between">
              <h3 className="font-serif font-semibold text-base text-[#552E24]">
                {t('Filters', 'फ़िल्टर्स')}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setMobileFiltersSheetOpen(false);
                  filtersPillRef.current?.focus();
                }}
                className="w-11 h-11 rounded-full bg-[#FFF3E8] text-[#6B4A55] flex items-center justify-center cursor-pointer"
                aria-label={t('Close', 'बंद करें')}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Price Group */}
            <div className="space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#64150E]">
                {t('Price', 'मूल्य')}
              </span>
              <div className="flex flex-wrap gap-2">
                {[
                  { id: 'free', label: t('Free', 'निःशुल्क') },
                  { id: 'under_1500', label: t('Under ₹1,500', '₹1,500 से कम') },
                  { id: '1500_5000', label: '₹1,500 - ₹5,000' },
                  { id: 'above_5000', label: t('Above ₹5,000', '₹5,000 से अधिक') },
                ].map((opt) => {
                  const active = selectedPrices.includes(opt.id);
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        const next = active ? selectedPrices.filter((x) => x !== opt.id) : [...selectedPrices, opt.id];
                        setSelectedPrices(next);
                        syncUrlParams(searchQuery, sortBy, next, selectedDurations);
                      }}
                      className={`h-10 px-3.5 rounded-full text-[13px] font-semibold border cursor-pointer transition-colors ${
                        active
                          ? 'bg-[#79243b] border-[#F5C252] text-[#FCD34D]'
                          : 'bg-white border-[#E9BD83] text-[#573323]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Duration Group */}
            <div className="space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#64150E]">
                {t('Duration', 'अवधि')}
              </span>
              <div className="flex flex-wrap gap-2">
                {[
                  { id: 'lte_20', label: t('Up to 20 mins', '20 मिनट तक') },
                  { id: '30', label: t('30 mins', '30 मिनट') },
                  { id: '45', label: t('45 mins', '45 मिनट') },
                  { id: 'gte_60', label: t('60+ mins', '60+ मिनट') },
                ].map((opt) => {
                  const active = selectedDurations.includes(opt.id);
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        const next = active ? selectedDurations.filter((x) => x !== opt.id) : [...selectedDurations, opt.id];
                        setSelectedDurations(next);
                        syncUrlParams(searchQuery, sortBy, selectedPrices, next);
                      }}
                      className={`h-10 px-3.5 rounded-full text-[13px] font-semibold border cursor-pointer transition-colors ${
                        active
                          ? 'bg-[#79243b] border-[#F5C252] text-[#FCD34D]'
                          : 'bg-white border-[#E9BD83] text-[#573323]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Sticky Footer */}
            <div className="sticky bottom-0 bg-[#FFFDF9] pt-3 border-t border-[#EAE0D0] flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  setSelectedPrices([]);
                  setSelectedDurations([]);
                  syncUrlParams(searchQuery, sortBy, [], []);
                }}
                className="h-11 px-4 text-sm font-semibold text-[#7A1F3D] cursor-pointer"
              >
                {t('Reset', 'रीसेट')}
              </button>
              <button
                type="button"
                disabled={visibleServices.length === 0}
                onClick={() => {
                  setMobileFiltersSheetOpen(false);
                  filtersPillRef.current?.focus();
                }}
                className="flex-1 h-12 rounded-full bg-[#79243b] border-[1.5px] border-[#F5C252] text-[#FCD34D] font-bold text-sm disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {visibleServices.length === 0
                  ? t('No services match', 'कोई सेवा मेल नहीं खाती')
                  : t(`Show ${visibleServices.length} services`, `${visibleServices.length} सेवाएं देखें`)}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Mobile Sort Bottom Sheet (< 768px) */}
      {isMounted && mobileSortSheetOpen && createPortal(
        <div className="md:hidden fixed inset-0 z-[1000] flex items-end justify-center">
          <div
            className="fixed inset-0 bg-[rgba(40,15,5,0.45)] transition-opacity duration-200 motion-reduce:transition-none"
            onClick={() => {
              setMobileSortSheetOpen(false);
              sortPillRef.current?.focus();
            }}
          />
          <div
            ref={sortSheetRef}
            role="dialog"
            aria-modal="true"
            aria-label={t('Sort by', 'क्रमबद्ध करें')}
            className="relative z-10 w-full bg-[#FFFDF9] rounded-t-[20px] shadow-2xl max-h-[70dvh] overflow-y-auto overscroll-contain p-4"
            style={{ paddingBottom: 'calc(16px + env(safe-area-inset-bottom))' }}
          >
            <div className="w-10 h-1 rounded-full bg-stone-300 mx-auto mb-3" aria-hidden="true" />
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-serif font-semibold text-base text-[#552E24]">
                {t('Sort by', 'क्रमबद्ध करें')}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setMobileSortSheetOpen(false);
                  sortPillRef.current?.focus();
                }}
                className="w-11 h-11 rounded-full bg-[#FFF3E8] text-[#6B4A55] flex items-center justify-center cursor-pointer"
                aria-label={t('Close', 'बंद करें')}
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="divide-y divide-stone-100">
              {[
                { id: 'featured', label: t('Featured', 'विशेष') },
                { id: 'price_asc', label: t('Price: Low to High', 'मूल्य: कम से अधिक') },
                { id: 'price_desc', label: t('Price: High to Low', 'मूल्य: अधिक से कम') },
                { id: 'dur_asc', label: t('Duration: Short to Long', 'अवधि: कम से अधिक') },
                { id: 'name_asc', label: t('Name: A to Z', 'नाम: A से Z') },
              ].map((opt) => {
                const isSelected = mobileSortBy === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      const nextSort = opt.id as any;
                      setMobileSortBy(nextSort);
                      syncUrlParams(searchQuery, nextSort, selectedPrices, selectedDurations);
                      setMobileSortSheetOpen(false);
                      sortPillRef.current?.focus();
                    }}
                    className={`w-full min-h-[52px] px-3 py-2 text-left flex items-center justify-between transition-colors cursor-pointer ${
                      isSelected ? 'bg-[#79243b]/10 text-[#7A1F3D] font-bold rounded-xl' : 'text-[#342923] font-medium'
                    }`}
                  >
                    <span className="text-[15px]">{opt.label}</span>
                    {isSelected && <Check className="w-4 h-4 text-[#7A1F3D]" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>,
        document.body
      )}

      <Footer />
    </div>
  );
}
