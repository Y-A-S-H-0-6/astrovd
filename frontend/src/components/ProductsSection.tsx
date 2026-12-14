'use client';

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter, usePathname } from 'next/navigation';
import {
  Sparkles,
  ArrowRight,
  Eye,
  X,
  ShieldCheck,
  CheckCircle2,
  ShoppingCart,
  Check,
  Plus,
  Minus,
  Search,
  ArrowUpDown,
  Loader2,
  AlertCircle,
  SlidersHorizontal,
  Heart,
  Star,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
} from 'lucide-react';
import { PRODUCTS_CATALOG, ProductItem, formatTitleCase, getConciseProductDesc } from '../data/products';
import {
  PRODUCT_CATEGORIES_HIERARCHY,
  PRODUCT_ENRICHMENTS,
  CategoryHierarchy,
  SubcategoryMeta,
} from '../data/categories';
import { useLanguage } from '../context/LanguageContext';
import { useCart, parsePriceNumber } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useScrollLock } from '../lib/scrollLock';
import { recordProductViewClient } from '../lib/productsApi';
import { PreviouslyViewedSection } from './PreviouslyViewedSection';
import { SectionDivider } from './SectionDivider';

export const PRODUCTS_BATCH_SIZE = 8;

const HOMEPAGE_PINNED_BRACELETS = ['golden_pyrite', 'black_tourmaline', 'sulemani_hakik'];
const HOMEPAGE_OTHER_CATEGORIES = ['vastu', 'gemstones', 'trees', 'navgraha', 'malas'];

function buildHomepageMix(catalog: ProductItem[], maxCount: number): ProductItem[] {
  const picked: ProductItem[] = [];
  const usedIds = new Set<string>();

  for (const id of HOMEPAGE_PINNED_BRACELETS) {
    if (picked.length >= maxCount) break;
    const match = catalog.find((p) => p.id === id);
    if (match && !usedIds.has(match.id)) {
      picked.push(match);
      usedIds.add(match.id);
    }
  }

  for (const cat of HOMEPAGE_OTHER_CATEGORIES) {
    if (picked.length >= maxCount) break;
    const catMatches = catalog.filter(
      (p) => (p.category || '').toLowerCase() === cat && !usedIds.has(p.id)
    );
    const preferred =
      catMatches.find((p) => !p.name.toLowerCase().includes('bracelet')) || catMatches[0];
    if (preferred) {
      picked.push(preferred);
      usedIds.add(preferred.id);
    }
  }

  for (const p of catalog) {
    if (picked.length >= maxCount) break;
    if (!usedIds.has(p.id)) {
      picked.push(p);
      usedIds.add(p.id);
    }
  }

  return picked;
}

interface ProductsSectionProps {
  limit?: number;
  showExploreMore?: boolean;
  showHeader?: boolean;
  showCheckoutBar?: boolean;
  className?: string;
}

export const ProductsSection: React.FC<ProductsSectionProps> = ({
  limit,
  showExploreMore = false,
  showHeader = limit !== undefined,
  showCheckoutBar,
  className = '',
}) => {
  const { t, language } = useLanguage();
  const { addItem, updateQuantity, removeItem, items, totalCount, subtotal } = useCart();

  // State Management
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [activeSubcategory, setActiveSubcategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<'featured' | 'new-arrivals' | 'best-selling' | 'price-low' | 'price-high' | 'alphabetical'>('featured');
  const [priceFilter, setPriceFilter] = useState<string>('all');
  const [materialFilter, setMaterialFilter] = useState<string>('all');
  const [availabilityFilter, setAvailabilityFilter] = useState<string>('all');
  const [benefitFilter, setBenefitFilter] = useState<string>('all');
  const [planetFilter, setPlanetFilter] = useState<string>('all');
  const [mobileFilterOpen, setMobileFilterOpen] = useState<boolean>(false);
  const [mobileCategorySheetOpen, setMobileCategorySheetOpen] = useState<boolean>(false);
  const [selectedProduct, setSelectedProduct] = useState<ProductItem | null>(null);
  const [modalActiveImage, setModalActiveImage] = useState<string>('');
  const [addedProductId, setAddedProductId] = useState<string | null>(null);
  const [modalQty, setModalQty] = useState<number>(1);
  const [isCheckoutBarHovered, setIsCheckoutBarHovered] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<{ text: string; image?: string } | null>(null);
  const [burstingHeartId, setBurstingHeartId] = useState<string | null>(null);
  const router = useRouter();
  const pathname = usePathname();

  // Wishlist state with centralized context & local persistence
  const { wishlistIds, toggleWishlist: toggleContextWishlist, isInWishlist } = useWishlist();
  const [mounted, setMounted] = useState<boolean>(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const toggleWishlist = (id: string, name: string) => {
    // Burst hearts animation effect
    setBurstingHeartId(id);
    setTimeout(() => {
      setBurstingHeartId((current) => (current === id ? null : current));
    }, 850);

    const isCurrentlyWishlisted = isInWishlist(id);
    toggleContextWishlist(id, name);
    if (!isCurrentlyWishlisted) {
      triggerToast(t(`${name} added to your Wishlist.`, `${name} आपकी विशलिस्ट में जोड़ दिया गया।`));
    } else {
      triggerToast(t(`${name} removed from your Wishlist.`, `${name} आपकी विशलिस्ट से हटा दिया गया।`));
    }
  };

  const triggerToast = (text: string, image?: string) => {
    setToastMessage({ text, image });
    setTimeout(() => {
      setToastMessage((cur) => (cur?.text === text ? null : cur));
    }, 2800);
  };

  const allowCheckoutBar = showCheckoutBar !== undefined ? showCheckoutBar : true;

  const handleAddToCart = (item: ProductItem, qty: number = 1, _e?: React.MouseEvent) => {
    addItem(item, qty);
    setAddedProductId(item.id);

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('astro-cart-pop'));
    }

    setTimeout(() => {
      setAddedProductId((current) => (current === item.id ? null : current));
    }, 2000);
  };

  const handleBuyNow = (item: ProductItem, qty: number = 1) => {
    addItem(item, qty);
    setSelectedProduct(null);
    router.push('/cart');
  };

  // Sync search query from URL (?search=... or ?q=...)
  useEffect(() => {
    const syncFromUrl = () => {
      if (typeof window === 'undefined') return;
      const params = new URLSearchParams(window.location.search);
      const urlQuery = params.get('search') || params.get('q') || '';
      const urlCat = params.get('category') || 'all';
      const urlSort = params.get('sort') as typeof sortBy | null;
      setSearchQuery(urlQuery);
      setActiveCategory(urlCat);
      if (urlSort) {
        setSortBy(urlSort);
      } else {
        setSortBy('featured');
      }
    };
    syncFromUrl();

    const handleSearchEvent = (e: any) => {
      const q = e?.detail ?? '';
      setSearchQuery(q);
    };

    window.addEventListener('popstate', syncFromUrl);
    window.addEventListener('astro-search-change', handleSearchEvent);
    return () => {
      window.removeEventListener('popstate', syncFromUrl);
      window.removeEventListener('astro-search-change', handleSearchEvent);
    };
  }, []);

  useScrollLock(!!selectedProduct || mobileFilterOpen);

  useEffect(() => {
    if (!selectedProduct) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedProduct(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedProduct]);

  // Dynamic categories fetched from backend if available
  const [backendCategories, setBackendCategories] = useState<any[]>([]);

  useEffect(() => {
    let isMounted = true;
    const fetchDynamicCategories = async () => {
      try {
        const backendUrl = (process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5001/api').replace(/\/api\/?$/, '');
        const res = await fetch(`${backendUrl}/api/products/categories?lang=${language}`, { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data) && isMounted) {
            setBackendCategories(data);
          }
        }
      } catch {
        // Fallback gracefully to catalog categories
      }
    };
    fetchDynamicCategories();
    return () => {
      isMounted = false;
    };
  }, [language]);

  // Master Category List: seamlessly integrates PRODUCT_CATEGORIES_HIERARCHY,
  // backend categories, and any new categories added by admin to products
  const allCategories = useMemo<CategoryHierarchy[]>(() => {
    const map = new Map<string, CategoryHierarchy>();

    // 1. Initialise with curated hierarchy
    PRODUCT_CATEGORIES_HIERARCHY.forEach((cat) => {
      map.set(cat.id.toLowerCase(), cat);
    });

    // 2. Discover categories from backend API
    backendCategories.forEach((bCat: any) => {
      if (bCat && bCat.id && bCat.id !== 'all') {
        const key = bCat.id.toLowerCase().trim();
        if (!map.has(key)) {
          const rawName = bCat.label ? bCat.label.replace(/\s*\(\d+\)$/, '') : key;
          const labelEn = formatTitleCase(rawName.replace(/[-_]/g, ' '));
          const labelHi = bCat.labelHi || rawName;
          map.set(key, {
            id: key,
            labelEn,
            labelHi,
            image: bCat.image || '/categories/cat_gemstones_v3.jpg',
            subtitleEn: 'Explore Collection →',
            subtitleHi: 'संग्रह देखें →',
            descriptionEn: `Sacred collection of energized ${labelEn.toLowerCase()}.`,
            descriptionHi: `शास्त्र सम्मत सिद्ध एवं प्राण-प्रतिष्ठित ${labelHi}।`,
            subcategories: [
              { id: `all-${key}`, labelEn: `All ${labelEn}`, labelHi: `समस्त ${labelHi}` },
            ],
          });
        }
      }
    });

    // 3. Discover any new categories added by admin to products catalog or enrichments
    PRODUCTS_CATALOG.forEach((prod) => {
      const enrichment = PRODUCT_ENRICHMENTS[prod.id];
      const parentCat = enrichment?.parentCategory || prod.category;
      if (parentCat && parentCat !== 'all') {
        const key = parentCat.toLowerCase().trim();
        if (!map.has(key)) {
          const labelEn = enrichment?.parentCategoryLabel || prod.categoryLabel || formatTitleCase(key.replace(/[-_]/g, ' '));
          const labelHi = enrichment?.parentCategoryLabelHi || prod.categoryLabelHi || labelEn;
          map.set(key, {
            id: key,
            labelEn,
            labelHi,
            image: prod.image || '/categories/cat_vastu_v3.jpg',
            subtitleEn: 'Explore Collection →',
            subtitleHi: 'संग्रह देखें →',
            descriptionEn: `Sacred collection of energized ${labelEn.toLowerCase()} consecrated for spiritual harmony.`,
            descriptionHi: `शास्त्र सम्मत सिद्ध एवं प्राण-प्रतिष्ठित ${labelHi} का विशेष संग्रह।`,
            subcategories: [
              { id: `all-${key}`, labelEn: `All ${labelEn}`, labelHi: `समस्त ${labelHi}` },
            ],
          });
        }
      }
    });

    return Array.from(map.values());
  }, [backendCategories]);

  // Dynamic product counts calculated for all active categories
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {
      all: PRODUCTS_CATALOG.length,
    };
    allCategories.forEach((cat) => {
      counts[cat.id] = 0;
    });
    PRODUCTS_CATALOG.forEach((p) => {
      const enrichment = PRODUCT_ENRICHMENTS[p.id];
      const parent = (enrichment?.parentCategory || p.category || '').toLowerCase();
      if (parent) {
        counts[parent] = (counts[parent] || 0) + 1;
      }
    });
    // Ensure curated categories have accurate counts excluding bracelets from non-bracelet tabs
    if (!counts['yantras']) {
      counts['yantras'] = PRODUCTS_CATALOG.filter((p) => {
        const enrichment = PRODUCT_ENRICHMENTS[p.id];
        return enrichment?.parentCategory === 'yantras' || enrichment?.subcategory === 'vastu-yantras' || p.id.includes('yantra');
      }).length;
    }
    if (!counts['rudraksha']) {
      counts['rudraksha'] = PRODUCTS_CATALOG.filter((p) => {
        const enrichment = PRODUCT_ENRICHMENTS[p.id];
        return enrichment?.parentCategory === 'rudraksha' || enrichment?.parentCategory === 'malas' || p.id.includes('rudraksha');
      }).length;
    }
    if (!counts['dhyan']) {
      counts['dhyan'] = PRODUCTS_CATALOG.filter((p) => {
        const enrichment = PRODUCT_ENRICHMENTS[p.id];
        return enrichment?.parentCategory === 'dhyan' || enrichment?.parentCategory === 'trees';
      }).length;
    }
    return counts;
  }, [allCategories]);

  // Category horizontal carousel scroll management
  const categoryScrollRef = useRef<HTMLDivElement | null>(null);
  const [canScrollLeft, setCanScrollLeft] = useState<boolean>(false);
  const [canScrollRight, setCanScrollRight] = useState<boolean>(true);

  const checkCategoryScroll = useCallback(() => {
    const el = categoryScrollRef.current;
    if (!el) return;
    const { scrollLeft, scrollWidth, clientWidth } = el;
    setCanScrollLeft(scrollLeft > 6);
    setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 6);
  }, []);

  useEffect(() => {
    const el = categoryScrollRef.current;
    if (!el) return;
    checkCategoryScroll();

    el.addEventListener('scroll', checkCategoryScroll, { passive: true });
    window.addEventListener('resize', checkCategoryScroll);
    return () => {
      el.removeEventListener('scroll', checkCategoryScroll);
      window.removeEventListener('resize', checkCategoryScroll);
    };
  }, [allCategories, checkCategoryScroll]);

  const scrollCategories = (direction: 'left' | 'right') => {
    const el = categoryScrollRef.current;
    if (!el) return;
    const scrollAmount = Math.max(el.clientWidth * 0.7, 260);
    el.scrollBy({
      left: direction === 'left' ? -scrollAmount : scrollAmount,
      behavior: 'smooth',
    });
  };

  const hasCategoryOverflow = canScrollLeft || canScrollRight || allCategories.length > 6;

  // Category tabs pill row scroll management (for half-button peek and navigation)
  const tabsScrollRef = useRef<HTMLDivElement | null>(null);
  const [canScrollTabsLeft, setCanScrollTabsLeft] = useState<boolean>(false);
  const [canScrollTabsRight, setCanScrollTabsRight] = useState<boolean>(false);
  const [hasTabsOverflow, setHasTabsOverflow] = useState<boolean>(false);

  const checkTabsScroll = useCallback(() => {
    const el = tabsScrollRef.current;
    if (!el) return;
    const canLeft = el.scrollLeft > 6;
    const canRight = el.scrollLeft + el.clientWidth < el.scrollWidth - 6;
    const hasOverflow = el.scrollWidth > el.clientWidth + 4;
    setCanScrollTabsLeft(canLeft);
    setCanScrollTabsRight(canRight);
    setHasTabsOverflow(hasOverflow);
  }, []);

  const scrollTabs = (direction: 'left' | 'right') => {
    const el = tabsScrollRef.current;
    if (!el) return;
    const distance = 280;
    el.scrollBy({ left: direction === 'left' ? -distance : distance, behavior: 'smooth' });
  };

  useEffect(() => {
    const el = tabsScrollRef.current;
    if (!el) return;

    checkTabsScroll();

    // Mouse drag-to-scroll support
    let isDown = false;
    let startX = 0;
    let initialScrollLeft = 0;

    const onMouseDown = (e: MouseEvent) => {
      if (e.button !== 0) return;
      isDown = true;
      startX = e.pageX - el.offsetLeft;
      initialScrollLeft = el.scrollLeft;
      el.style.cursor = 'grabbing';
      el.style.userSelect = 'none';
    };

    const onMouseMove = (e: MouseEvent) => {
      if (!isDown) return;
      e.preventDefault();
      const x = e.pageX - el.offsetLeft;
      const walk = (x - startX) * 1.5;
      el.scrollLeft = initialScrollLeft - walk;
    };

    const onMouseUp = () => {
      isDown = false;
      if (el) {
        el.style.cursor = '';
        el.style.removeProperty('user-select');
      }
    };

    el.addEventListener('scroll', checkTabsScroll, { passive: true });
    el.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('resize', checkTabsScroll);

    return () => {
      el.removeEventListener('scroll', checkTabsScroll);
      el.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('resize', checkTabsScroll);
    };
  }, [allCategories, checkTabsScroll]);

  // Infinite Scrolling State (batches of 8)
  const isInfiniteScrollEnabled = !limit;
  const batchSize = limit || PRODUCTS_BATCH_SIZE;
  const isHomepageMixedView =
    Boolean(limit) && activeCategory === 'all' && !searchQuery.trim() && sortBy === 'featured';
  const [products, setProducts] = useState<ProductItem[]>(() =>
    isHomepageMixedView
      ? buildHomepageMix(PRODUCTS_CATALOG, batchSize)
      : PRODUCTS_CATALOG.slice(0, batchSize)
  );
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalProductsCount, setTotalProductsCount] = useState<number>(PRODUCTS_CATALOG.length);
  const [hasNextPage, setHasNextPage] = useState<boolean>(PRODUCTS_CATALOG.length > batchSize);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const isFetchingRef = useRef<boolean>(false);

  const mapSortToBackend = (sort: 'featured' | 'new-arrivals' | 'best-selling' | 'price-low' | 'price-high' | 'alphabetical') => {
    switch (sort) {
      case 'price-low':
        return 'price_asc';
      case 'price-high':
        return 'price_desc';
      case 'best-selling':
        return 'rating';
      default:
        return 'popular';
    }
  };

  // Backend pagination fetcher: fetches page and either replaces or appends
  const fetchProductsPage = useCallback(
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
        params.set('limit', String(isHomepageMixedView ? 100 : batchSize));
        if (activeCategory && activeCategory !== 'all') {
          params.set('category', activeCategory);
        }
        if (searchQuery.trim()) {
          params.set('search', searchQuery.trim());
        }
        const bSort = mapSortToBackend(sortBy);
        if (bSort) {
          params.set('sort', bSort);
        }
        params.set('lang', language);

        const res = await fetch(`${backendUrl}/api/products?${params.toString()}`, { cache: 'no-store' });
        if (res.ok) {
          const json = await res.json();
          const rawItems: ProductItem[] = Array.isArray(json.data) ? json.data : [];
          const items: ProductItem[] = isHomepageMixedView
            ? buildHomepageMix(rawItems, batchSize)
            : rawItems;
          const total = typeof json.total === 'number' ? json.total : rawItems.length;
          const hasNext = Boolean(json.hasNextPage);

          if (isAppend) {
            setProducts((prev) => {
              const existingIds = new Set(prev.map((p) => p.id));
              const newItems = items.filter((p) => !existingIds.has(p.id));
              return [...prev, ...newItems];
            });
          } else {
            setProducts(items);
          }
          setCurrentPage(pageToFetch);
          setTotalProductsCount(total);
          setHasNextPage(hasNext);
        } else {
          throw new Error('Non-OK response');
        }
      } catch (err) {
        // Fallback to client-side catalog if backend is offline or static generation
        const start = isAppend ? (pageToFetch - 1) * batchSize : 0;
        const end = start + batchSize;
        const items = isHomepageMixedView
          ? buildHomepageMix(PRODUCTS_CATALOG, batchSize)
          : PRODUCTS_CATALOG.slice(start, end);
        if (isAppend) {
          setProducts((prev) => {
            const existingIds = new Set(prev.map((p) => p.id));
            const newItems = items.filter((p) => !existingIds.has(p.id));
            return [...prev, ...newItems];
          });
        } else {
          setProducts(items);
        }
        setCurrentPage(pageToFetch);
        setTotalProductsCount(PRODUCTS_CATALOG.length);
        setHasNextPage(end < PRODUCTS_CATALOG.length);
      } finally {
        isFetchingRef.current = false;
        setIsLoading(false);
        setIsLoadingMore(false);
      }
    },
    [activeCategory, searchQuery, sortBy, language, batchSize]
  );

  // Fetch page 1 whenever filters, search, or sort change
  useEffect(() => {
    fetchProductsPage(1, false);
  }, [fetchProductsPage]);

  // Safe batch loader: loads the next 8 items via backend pagination
  const loadNextBatch = useCallback(() => {
    if (isLoadingMore || !hasNextPage || isFetchingRef.current) return;
    fetchProductsPage(currentPage + 1, true);
  }, [isLoadingMore, hasNextPage, currentPage, fetchProductsPage]);

  // Automated Infinite Scroll Observer
  useEffect(() => {
    if (!isInfiniteScrollEnabled) return;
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
  }, [isInfiniteScrollEnabled, hasNextPage, isLoadingMore, isLoading, loadNextBatch]);

  // Client-side filtering & sorting for interactive controls
  const filteredCatalog = useMemo(() => {
    let result = products.length > 0 ? [...products] : [...PRODUCTS_CATALOG];

    // 1. Category Filter
    if (activeCategory && activeCategory !== 'all') {
      result = result.filter((p) => {
        const enrichment = PRODUCT_ENRICHMENTS[p.id];
        const parent = (enrichment?.parentCategory || (p as any).parentCategory || p.category || '').toLowerCase();
        const isBracelet =
          parent === 'bracelets' ||
          p.name.toLowerCase().includes('bracelet');

        // Never show bracelets in any non-bracelet category
        if (activeCategory !== 'bracelets' && isBracelet) {
          return false;
        }

        if (activeCategory === 'yantras') {
          return parent === 'yantras' || enrichment?.subcategory === 'vastu-yantras' || p.id.includes('yantra');
        }
        if (activeCategory === 'rudraksha') {
          return parent === 'rudraksha' || parent === 'malas' || p.id.includes('rudraksha');
        }
        if (activeCategory === 'dhyan') {
          return parent === 'dhyan' || parent === 'trees';
        }
        return parent === activeCategory.toLowerCase();
      });
    }

    // 2. Subcategory Filter
    if (activeSubcategory && activeSubcategory !== 'all' && !activeSubcategory.startsWith('all-')) {
      result = result.filter((p) => {
        const enrichment = PRODUCT_ENRICHMENTS[p.id];
        return enrichment?.subcategory === activeSubcategory;
      });
    }

    // 3. Search Query Filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter((p) => {
        const enrichment = PRODUCT_ENRICHMENTS[p.id];
        return (
          p.name.toLowerCase().includes(q) ||
          (p.nameHi && p.nameHi.toLowerCase().includes(q)) ||
          p.desc.toLowerCase().includes(q) ||
          (p.descHi && p.descHi.toLowerCase().includes(q)) ||
          p.categoryLabel.toLowerCase().includes(q) ||
          (p.tag && p.tag.toLowerCase().includes(q)) ||
          (enrichment?.material && enrichment.material.toLowerCase().includes(q)) ||
          (enrichment?.subcategoryLabel && enrichment.subcategoryLabel.toLowerCase().includes(q))
        );
      });
    }

    // 4. Price Filter
    if (priceFilter !== 'all') {
      result = result.filter((p) => {
        const priceVal = parsePriceNumber(p.price);
        switch (priceFilter) {
          case 'under-1000':
            return priceVal < 1000;
          case '1000-3000':
            return priceVal >= 1000 && priceVal <= 3000;
          case '3000-5000':
            return priceVal > 3000 && priceVal <= 5000;
          case 'above-5000':
            return priceVal > 5000;
          default:
            return true;
        }
      });
    }

    // 5. Purpose / Benefit Filter
    if (benefitFilter !== 'all') {
      result = result.filter((p) => {
        return (
          p.category === benefitFilter ||
          (p.categoryLabel && p.categoryLabel.toLowerCase().includes(benefitFilter)) ||
          (p.tag && p.tag.toLowerCase().includes(benefitFilter)) ||
          (p.desc && p.desc.toLowerCase().includes(benefitFilter))
        );
      });
    }

    // 6. Ruling Planet / Navgraha Filter
    if (planetFilter !== 'all') {
      result = result.filter((p) => {
        if (!p.planet) return false;
        const pl = p.planet.toLowerCase();
        switch (planetFilter) {
          case 'sun':
            return pl.includes('sun') || pl.includes('surya');
          case 'moon':
            return pl.includes('moon') || pl.includes('chandra');
          case 'mars':
            return pl.includes('mars') || pl.includes('mangal');
          case 'mercury':
            return pl.includes('mercury') || pl.includes('budh');
          case 'jupiter':
            return pl.includes('jupiter') || pl.includes('guru') || pl.includes('brihaspati');
          case 'venus':
            return pl.includes('venus') || pl.includes('shukra');
          case 'saturn':
            return pl.includes('saturn') || pl.includes('shani');
          case 'rahu-ketu':
            return pl.includes('rahu') || pl.includes('ketu');
          case 'all-navgraha':
            return pl.includes('all') || pl.includes('navgraha') || pl.includes('9');
          default:
            return true;
        }
      });
    }

    // 7. Material Filter
    if (materialFilter !== 'all') {
      result = result.filter((p) => {
        const enrichment = PRODUCT_ENRICHMENTS[p.id];
        if (enrichment?.material === materialFilter) return true;
        return (
          p.name.toLowerCase().includes(materialFilter.toLowerCase()) ||
          p.desc.toLowerCase().includes(materialFilter.toLowerCase())
        );
      });
    }

    // 8. Availability Filter
    if (availabilityFilter !== 'all') {
      result = result.filter((p) => {
        const inStock = p.inStock !== false;
        return availabilityFilter === 'in-stock' ? inStock : !inStock;
      });
    }

    // 7. Sort Order
    result.sort((a, b) => {
      const priceA = parsePriceNumber(a.price);
      const priceB = parsePriceNumber(b.price);
      const enrichmentA = PRODUCT_ENRICHMENTS[a.id];
      const enrichmentB = PRODUCT_ENRICHMENTS[b.id];

      switch (sortBy) {
        case 'price-low':
          return priceA - priceB;
        case 'price-high':
          return priceB - priceA;
        case 'best-selling':
          return (b.reviewsCount || 0) - (a.reviewsCount || 0);
        case 'new-arrivals':
          if (enrichmentA?.badge === 'NEW ARRIVAL') return -1;
          if (enrichmentB?.badge === 'NEW ARRIVAL') return 1;
          return (b.rating || 0) - (a.rating || 0);
        case 'alphabetical':
          return a.name.localeCompare(b.name);
        case 'featured':
        default:
          return 0;
      }
    });

    return result;
  }, [products, activeCategory, activeSubcategory, searchQuery, benefitFilter, planetFilter, priceFilter, materialFilter, availabilityFilter, sortBy]);

  const displayProducts = filteredCatalog;
  const hasMore = isInfiniteScrollEnabled && hasNextPage;

  const handleCategoryChange = (catId: string) => {
    setActiveCategory(catId);
    setActiveSubcategory('all');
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

  const handleSortChange = (newSort: typeof sortBy) => {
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

  const resetAllFilters = () => {
    setActiveCategory('all');
    setActiveSubcategory('all');
    setBenefitFilter('all');
    setPlanetFilter('all');
    setPriceFilter('all');
    setMaterialFilter('all');
    setAvailabilityFilter('all');
    setSearchQuery('');
    setSortBy('featured');
    fetchProductsPage(1, false);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.delete('search');
      url.searchParams.delete('q');
      url.searchParams.delete('category');
      url.searchParams.delete('sort');
      window.history.replaceState(window.history.state, '', url.toString());
    }
  };

  const hasActiveFilters =
    sortBy !== 'featured' ||
    activeCategory !== 'all' ||
    activeSubcategory !== 'all' ||
    benefitFilter !== 'all' ||
    planetFilter !== 'all' ||
    priceFilter !== 'all' ||
    materialFilter !== 'all' ||
    availabilityFilter !== 'all' ||
    searchQuery.trim().length > 0;

  // Active Category Meta for Subcategories
  const activeHierarchy = useMemo(() => {
    return allCategories.find((c) => c.id.toLowerCase() === activeCategory.toLowerCase());
  }, [allCategories, activeCategory]);

  // Main Categories Tabs Definition with Counts (Dynamically reflects any categories added by admin)
  const filterTabs = useMemo(() => {
    const tabs = [
      { id: 'all', labelEn: 'All Products', labelHi: 'सभी उत्पाद', count: categoryCounts.all || PRODUCTS_CATALOG.length },
    ];
    allCategories.forEach((cat) => {
      tabs.push({
        id: cat.id,
        labelEn: cat.labelEn,
        labelHi: cat.labelHi,
        count: categoryCounts[cat.id] || 0,
      });
    });
    return tabs;
  }, [allCategories, categoryCounts]);

  // Helper for unique category colors: Teal, Lotus, Saffron, and Marigold
  const getCategoryColor = (catId?: string, parentCat?: string) => {
    const key = (parentCat || catId || '').toLowerCase();
    switch (key) {
      case 'wealth':
      case 'vastu':
        return 'text-[#D97706]'; // Saffron
      case 'protection':
      case 'bracelets':
        return 'text-[#0F766E]'; // Peacock Teal
      case 'love':
      case 'malas':
        return 'text-[#E03E6B]'; // Lotus Pink
      case 'healing':
      case 'trees':
        return 'text-[#059669]'; // Jade Green
      case 'navgraha':
        return 'text-[#D97706]'; // Marigold Amber
      case 'gemstones':
        return 'text-[#EA580C]'; // Radiant Saffron
      default:
        return 'text-[#E03E6B]'; // Lotus Pink
    }
  };

  // Helper for multi-color badges: Marigold, Coral, Teal, Lotus, and Saffron
  const getBadgeClasses = (badgeName: string) => {
    switch (badgeName) {
      case 'BESTSELLER':
        return 'bg-gradient-to-r from-[#F59E0B] via-[#EAB308] to-[#D97706] text-[#451A03] font-bold border border-amber-200 shadow-sm'; // Marigold
      case 'POPULAR':
        return 'bg-gradient-to-r from-[#FF6B6B] via-[#FA5252] to-[#E03131] text-white font-bold border border-rose-300 shadow-sm'; // Coral
      case 'HANDCRAFTED':
        return 'bg-gradient-to-r from-[#14B8A6] via-[#0D9488] to-[#0F766E] text-white font-bold border border-teal-200 shadow-sm'; // Teal
      case 'NEW ARRIVAL':
        return 'bg-gradient-to-r from-[#E03E6B] to-[#C2185B] text-white border border-pink-300 shadow-xs'; // Lotus Pink
      case 'LIMITED EDITION':
      case 'CONSECRATED':
        return 'bg-gradient-to-r from-[#EA580C] to-[#D97706] text-white border border-orange-300 shadow-xs'; // Radiant Saffron
      default:
        return 'bg-gradient-to-r from-[#D93F6E] to-[#9E1B32] text-white border border-rose-300 shadow-xs'; // Lotus-to-Crimson
    }
  };

  // Helper for Category Navigation Pills (Unified standard burgundy & gold styling)
  const getPillStyle = (isActive: boolean) => {
    return {
      pill: isActive
        ? 'bg-[#79243b] hover:bg-[#621b2e] text-[#FCD34D] border-[#F5C252] hover:border-[#FFEAA0] shadow-[0_0_10px_rgba(245,194,82,0.35)]'
        : 'bg-[#FFFDF9] hover:bg-[#FFF1DF] text-[#573323] hover:text-[#79243b] border-[#E9BD83]',
    };
  };

  // Helper for unique category card tints and accents
  const getCategoryCardTheme = (catId: string, isSelected: boolean) => {
    switch (catId) {
      case 'vastu':
        return {
          cardBg: isSelected
            ? 'bg-gradient-to-b from-[#FFF3E0] via-[#FFFDF9] to-[#FFE0B2]/50 shadow-md shadow-amber-900/15'
            : 'bg-gradient-to-b from-[#FFFDF9] via-[#FFF8EE] to-[#FFF3E0]/70 hover:from-[#FFF3E0] hover:to-[#FFE0B2]/60 hover:shadow-md hover:shadow-amber-900/10',
          titleColor: 'text-[#9A3412] group-hover:text-[#7C2D12]',
          subtitleColor: 'text-[#C2410C] group-hover:text-[#9A3412]',
        };
      case 'navgraha':
        return {
          cardBg: isSelected
            ? 'bg-gradient-to-b from-[#FEF9C3] via-[#FFFDF9] to-[#FEF08A]/60 shadow-md shadow-amber-900/15'
            : 'bg-gradient-to-b from-[#FFFDF9] via-[#FEFCE8] to-[#FEF08A]/40 hover:from-[#FEF9C3] hover:to-[#FDE047]/50 hover:shadow-md hover:shadow-amber-900/10',
          titleColor: 'text-[#854D0E] group-hover:text-[#713F12]',
          subtitleColor: 'text-[#B45309] group-hover:text-[#78350F]',
        };
      case 'malas':
        return {
          cardBg: isSelected
            ? 'bg-gradient-to-b from-[#FFE4E6] via-[#FFFDF9] to-[#FECDD3]/60 shadow-md shadow-rose-900/15'
            : 'bg-gradient-to-b from-[#FFFDF9] via-[#FFF1F2] to-[#FFE4E6]/50 hover:from-[#FFE4E6] hover:to-[#FECDD3]/60 hover:shadow-md hover:shadow-rose-900/10',
          titleColor: 'text-[#9F1239] group-hover:text-[#881337]',
          subtitleColor: 'text-[#BE123C] group-hover:text-[#9F1239]',
        };
      case 'bracelets':
        return {
          cardBg: isSelected
            ? 'bg-gradient-to-b from-[#CCFBF1] via-[#FFFDF9] to-[#99F6E4]/50 shadow-md shadow-teal-900/15'
            : 'bg-gradient-to-b from-[#FFFDF9] via-[#F0FDFA] to-[#CCFBF1]/40 hover:from-[#CCFBF1] hover:to-[#99F6E4]/50 hover:shadow-md hover:shadow-teal-900/10',
          titleColor: 'text-[#115E59] group-hover:text-[#134E4A]',
          subtitleColor: 'text-[#0F766E] group-hover:text-[#115E59]',
        };
      case 'gemstones':
        return {
          cardBg: isSelected
            ? 'bg-gradient-to-b from-[#FAE8FF] via-[#FFFDF9] to-[#F5D0FE]/60 shadow-md shadow-purple-900/15'
            : 'bg-gradient-to-b from-[#FFFDF9] via-[#FDF4FF] to-[#FAE8FF]/50 hover:from-[#FAE8FF] hover:to-[#F5D0FE]/60 hover:shadow-md hover:shadow-purple-900/10',
          titleColor: 'text-[#7E22CE] group-hover:text-[#581C87]',
          subtitleColor: 'text-[#9333EA] group-hover:text-[#7E22CE]',
        };
      case 'trees':
        return {
          cardBg: isSelected
            ? 'bg-gradient-to-b from-[#DCFCE7] via-[#FFFDF9] to-[#BBF7D0]/60 shadow-md shadow-emerald-900/15'
            : 'bg-gradient-to-b from-[#FFFDF9] via-[#F0FDF4] to-[#DCFCE7]/50 hover:from-[#DCFCE7] hover:to-[#BBF7D0]/60 hover:shadow-md hover:shadow-emerald-900/10',
          titleColor: 'text-[#065F46] group-hover:text-[#064E3B]',
          subtitleColor: 'text-[#059669] group-hover:text-[#065F46]',
        };
      default: {
        const DYNAMIC_PALETTES = [
          {
            cardBgSelected: 'bg-gradient-to-b from-[#FFF3E0] via-[#FFFDF9] to-[#FFE0B2]/50 shadow-md shadow-amber-900/15',
            cardBgNormal: 'bg-gradient-to-b from-[#FFFDF9] via-[#FFF8EE] to-[#FFF3E0]/70 hover:from-[#FFF3E0] hover:to-[#FFE0B2]/60 hover:shadow-md hover:shadow-amber-900/10',
            titleColor: 'text-[#9A3412] group-hover:text-[#7C2D12]',
            subtitleColor: 'text-[#C2410C] group-hover:text-[#9A3412]',
          },
          {
            cardBgSelected: 'bg-gradient-to-b from-[#E0E7FF] via-[#FFFDF9] to-[#C7D2FE]/60 shadow-md shadow-indigo-900/15',
            cardBgNormal: 'bg-gradient-to-b from-[#FFFDF9] via-[#EEF2FF] to-[#E0E7FF]/50 hover:from-[#E0E7FF] hover:to-[#C7D2FE]/60 hover:shadow-md hover:shadow-indigo-900/10',
            titleColor: 'text-[#3730A3] group-hover:text-[#312E81]',
            subtitleColor: 'text-[#4F46E5] group-hover:text-[#3730A3]',
          },
          {
            cardBgSelected: 'bg-gradient-to-b from-[#FEF3C7] via-[#FFFDF9] to-[#FDE68A]/60 shadow-md shadow-amber-900/15',
            cardBgNormal: 'bg-gradient-to-b from-[#FFFDF9] via-[#FFFBEB] to-[#FEF3C7]/50 hover:from-[#FEF3C7] hover:to-[#FDE68A]/60 hover:shadow-md hover:shadow-amber-900/10',
            titleColor: 'text-[#92400E] group-hover:text-[#78350F]',
            subtitleColor: 'text-[#B45309] group-hover:text-[#92400E]',
          },
          {
            cardBgSelected: 'bg-gradient-to-b from-[#FFEDD5] via-[#FFFDF9] to-[#FED7AA]/60 shadow-md shadow-orange-900/15',
            cardBgNormal: 'bg-gradient-to-b from-[#FFFDF9] via-[#FFF7ED] to-[#FFEDD5]/50 hover:from-[#FFEDD5] hover:to-[#FED7AA]/60 hover:shadow-md hover:shadow-orange-900/10',
            titleColor: 'text-[#9A3412] group-hover:text-[#7C2D12]',
            subtitleColor: 'text-[#EA580C] group-hover:text-[#9A3412]',
          },
        ];
        const hash = Math.abs(catId.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0));
        const pal = DYNAMIC_PALETTES[hash % DYNAMIC_PALETTES.length];
        return {
          cardBg: isSelected ? pal.cardBgSelected : pal.cardBgNormal,
          titleColor: pal.titleColor,
          subtitleColor: pal.subtitleColor,
        };
      }
    }
  };

  return (
    <section className={`relative w-full ${isInfiniteScrollEnabled ? 'pt-2 md:pt-3.5 pb-[88px] md:pb-12' : 'pt-6 pb-[72px] md:pt-12 md:pb-12'} px-3 md:px-6 lg:px-12 bg-gradient-to-b from-[#FFF8EE] via-[#FFF3D6] to-[#FFF8EE] overflow-hidden selection:bg-[#F4B943]/30 ${className}`}>

      {/* Saffron & Pink Tinted Slowly Rotating Flower Mandala and Astro Chakr Watermarks */}
      <div
        className="mandala-saffron-pink animate-spin-slow absolute top-24 -left-28 sm:-left-36 w-80 sm:w-[440px] h-80 sm:h-[440px] pointer-events-none select-none z-0"
        style={{ opacity: 0.45 }}
      />
      <div
        className="yantra-saffron-pink animate-spin-slow-reverse absolute bottom-32 -right-28 sm:-right-36 w-80 sm:w-[440px] h-80 sm:h-[440px] pointer-events-none select-none z-0"
        style={{ opacity: 0.42 }}
      />

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-3 bg-[#64150E] text-white px-4 py-3 rounded-2xl shadow-2xl border border-[#E9BD83] animate-fadeIn">
          {toastMessage.image ? (
            <div className="relative w-10 h-10 rounded-lg overflow-hidden border border-[#E9BD83] shrink-0 bg-white">
              <Image src={toastMessage.image} alt="Cart item" fill className="object-cover" />
            </div>
          ) : (
            <CheckCircle2 className="w-5 h-5 text-[#F4B943] shrink-0" />
          )}
          <span className="text-xs sm:text-sm font-semibold">{toastMessage.text}</span>
        </div>
      )}

      <div className="max-w-7xl mx-auto space-y-8">

        {/* Section Header for Home Page */}
        {!isInfiniteScrollEnabled && (
          <div className="text-center max-w-3xl mx-auto mb-4 md:mb-8 px-1 md:px-4">
            <h2 className="font-serif text-[clamp(24px,6.5vw,28px)] md:text-4xl lg:text-[42px] font-bold text-[#7A1F3D] leading-tight underline underline-offset-8 decoration-2 decoration-[#7A1F3D]">
              {t('Products', 'सिद्ध उत्पाद')}
            </h2>
            <p className="text-[13px] md:text-sm text-stone-600 leading-relaxed max-w-[90%] md:max-w-xl mx-auto mt-3">
              {t(
                '100% lab-certified natural gemstones, consecrated rudrakshas, and energized Vedic yantras.',
                '100% लैब प्रमाणित प्राकृतिक रत्न, शास्त्र सम्मत सिद्ध रुद्राक्ष एवं प्राण-प्रतिष्ठित यन्त्र।'
              )}
            </p>
          </div>
        )}

        {/* ============================================================== */}
        {/* 1. EXPLORE CATEGORIES (Section 4 & 5 - Exact Reference Mockup)   */}
        {/* ============================================================== */}
        {isInfiniteScrollEnabled && (
          <div className="hidden md:block space-y-4 md:space-y-6 pt-6 px-1 pb-3 md:pt-0 md:px-0 md:pb-0">
            {/* Header: Lotus Divider + Title */}
            <div className="flex items-center justify-center gap-2.5 md:gap-5">
              <span className="h-[1px] flex-1 min-w-[12px] md:flex-none md:w-28 bg-gradient-to-r from-transparent via-[#E9BD83] to-[#E9BD83]" />
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-[20px] md:text-2xl select-none">🪷</span>
                <h3 className="font-serif text-[17px] md:text-2xl lg:text-[26px] font-bold text-[#64150E] tracking-[0.06em] md:tracking-tight whitespace-nowrap">
                  {t('EXPLORE CATEGORIES', 'श्रेणियां देखें')}
                </h3>
              </div>
              <span className="h-[1px] w-12 sm:w-28 bg-gradient-to-l from-transparent via-[#E9BD83] to-[#E9BD83]" />
            </div>

            {/* Horizontal Category Cards Carousel (One beside another in a single line, No scrollbar, 2 Arrow Buttons) */}
            <div className="relative w-full group/carousel">
              {/* Left Arrow Button */}
              {hasCategoryOverflow && (
                <button
                  type="button"
                  onClick={() => scrollCategories('left')}
                  disabled={!canScrollLeft}
                  aria-label={t('Previous categories', 'पिछली श्रेणियां')}
                  className={`absolute -left-2 sm:-left-3.5 top-1/2 -translate-y-1/2 z-20 w-8 h-8 sm:w-10 sm:h-10 rounded-full border flex items-center justify-center transition-all duration-200 shadow-md ${canScrollLeft
                      ? 'bg-white/95 hover:bg-[#FFF1DF] text-[#64150E] border-[#E9BD83] hover:scale-110 active:scale-95 cursor-pointer shadow-[#64150E]/15'
                      : 'bg-white/60 text-[#573323]/30 border-[#E9BD83]/40 cursor-not-allowed opacity-30 pointer-events-none'
                    }`}
                >
                  <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2.5]" />
                </button>
              )}

              {/* Cards Container: Single Horizontal Row, One Beside Another, Zero Scrollbar */}
              <div
                ref={categoryScrollRef}
                className="flex items-stretch overflow-x-auto no-scrollbar gap-3 sm:gap-4 p-1.5 scroll-smooth"
                style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
              >
                {allCategories.map((cat) => {
                  const isSelected = activeCategory === cat.id;
                  const title = language === 'hi' ? cat.labelHi : cat.labelEn;
                  const subtitle = language === 'hi' ? cat.subtitleHi : cat.subtitleEn;
                  const theme = getCategoryCardTheme(cat.id, isSelected);

                  return (
                    <div
                      key={cat.id}
                      onClick={() => {
                        handleCategoryChange(cat.id);
                        if (typeof window !== 'undefined') {
                          const targetEl = document.getElementById('products-catalog-section');
                          if (targetEl) {
                            targetEl.scrollIntoView({ behavior: 'smooth' });
                          }
                        }
                      }}
                      className={`shine shine-lg shine-light shine-card group relative w-[160px] sm:w-[185px] md:w-[195px] lg:w-[calc((100%-5*1rem)/6)] min-w-[160px] sm:min-w-[185px] md:min-w-[195px] lg:min-w-[calc((100%-5*1rem)/6)] flex-shrink-0 rounded-2xl overflow-hidden transition-all duration-300 cursor-pointer flex flex-col justify-between text-center shadow-md hover:shadow-xl shadow-[#5B0D15]/8 ring-1 ring-[#E9BD83]/40 card-hover-stable hover:-translate-y-1.5 ${theme.cardBg}`}
                    >
                      {/* Edge-to-Edge Category Photo with 1.05x Hover Zoom */}
                      <div className="relative w-full aspect-[4/3] overflow-hidden bg-white/40">
                        <Image
                          src={cat.image || '/categories/cat_vastu_v3.jpg'}
                          alt={title}
                          fill
                          sizes="(max-width: 640px) 160px, (max-width: 1024px) 195px, 220px"
                          quality={95}
                          priority
                          className="object-cover group-hover:scale-[1.05] transition-transform duration-500 ease-out"
                        />
                      </div>

                      {/* Category Labels Banner */}
                      <div className="w-full px-2 py-2.5 sm:px-3 sm:py-3 flex flex-col items-center justify-center bg-transparent transition-colors">
                        <h4 className={`font-serif font-bold text-xs sm:text-[14px] ${theme.titleColor} transition-colors truncate w-full`}>
                          {title}
                        </h4>
                        <span className={`text-[10px] sm:text-[11.5px] font-semibold ${theme.subtitleColor} flex items-center justify-center gap-1 mt-0.5 transition-colors`}>
                          {subtitle}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Right Arrow Button */}
              {hasCategoryOverflow && (
                <button
                  type="button"
                  onClick={() => scrollCategories('right')}
                  disabled={!canScrollRight}
                  aria-label={t('Next categories', 'अगली श्रेणियां')}
                  className={`absolute -right-2 sm:-right-3.5 top-1/2 -translate-y-1/2 z-20 w-8 h-8 sm:w-10 sm:h-10 rounded-full border flex items-center justify-center transition-all duration-200 shadow-md ${canScrollRight
                      ? 'bg-white/95 hover:bg-[#FFF1DF] text-[#64150E] border-[#E9BD83] hover:scale-105 active:scale-95 cursor-pointer shadow-[#64150E]/15'
                      : 'bg-white/60 text-[#573323]/30 border-[#E9BD83]/40 cursor-not-allowed opacity-30 pointer-events-none'
                    }`}
                >
                  <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2.5]" />
                </button>
              )}
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* 2. PRODUCT SEARCH & FILTER TOOLBAR (Section 7)                 */}
        {/* ============================================================== */}
        {isInfiniteScrollEnabled && (
          <div id="products-catalog-section" className="space-y-4 pt-1">
            {/* Mobile-Only Filters + Category Capsule */}
            <div className="md:hidden flex items-center justify-start mt-3 mb-2">
              <div className="inline-flex items-center gap-1 p-[3px] rounded-full bg-white border border-[rgba(201,150,60,0.35)] shadow-xs">
                <button
                  type="button"
                  onClick={() => setMobileFilterOpen(true)}
                  aria-haspopup="dialog"
                  aria-expanded={mobileFilterOpen}
                  className={`relative inline-flex items-center gap-1 h-8 px-3 rounded-full text-[13px] font-semibold whitespace-nowrap cursor-pointer before:content-[''] before:absolute before:-inset-y-1.5 before:inset-x-0 ${
                    hasActiveFilters || sortBy !== 'featured'
                      ? 'bg-[#79243b] text-[#FCD34D]'
                      : 'text-[#7A1F3D]'
                  }`}
                >
                  <SlidersHorizontal className="w-4 h-4 shrink-0" />
                  <span>{t('Filters', 'फ़िल्टर्स')}</span>
                  {(hasActiveFilters || sortBy !== 'featured') && (
                    <span className="ml-0.5 w-4 h-4 rounded-full bg-[#E0A83C] text-[#2A1810] text-[10px] font-bold flex items-center justify-center leading-none">
                      {(priceFilter !== 'all' ? 1 : 0) + (sortBy !== 'featured' ? 1 : 0) + (activeSubcategory !== 'all' ? 1 : 0) || 1}
                    </span>
                  )}
                  <ChevronDown className="w-3.5 h-3.5 shrink-0 max-[339px]:hidden" />
                </button>

                <button
                  type="button"
                  onClick={() => setMobileCategorySheetOpen(true)}
                  aria-haspopup="dialog"
                  aria-expanded={mobileCategorySheetOpen}
                  className={`relative inline-flex items-center gap-1 h-8 px-3 rounded-full text-[13px] font-semibold whitespace-nowrap cursor-pointer before:content-[''] before:absolute before:-inset-y-1.5 before:inset-x-0 ${
                    activeCategory !== 'all'
                      ? 'bg-[#79243b] text-[#FCD34D]'
                      : 'text-[#7A1F3D]'
                  }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
                  <span className="max-w-[45vw] truncate">
                    {activeCategory === 'all'
                      ? t('Category', 'श्रेणी')
                      : (() => {
                          const cat = PRODUCT_CATEGORIES_HIERARCHY.find((c) => c.id === activeCategory);
                          return cat ? (language === 'hi' ? cat.labelHi : cat.labelEn) : activeCategory;
                        })()}
                  </span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 shrink-0 max-[339px]:hidden transition-transform duration-200 ${
                      mobileCategorySheetOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
              </div>
            </div>

            <div className="hidden md:flex w-full bg-[#FFFDF9] border border-[#E9BD83] rounded-full px-4 py-2 shadow-[0_4px_20px_rgba(100,21,14,0.12)] flex-row items-center justify-between gap-2.5 overflow-hidden">

              {/* Left: Search Input (Segregated with Soft Shadow, No Border) */}
              <div className="relative flex-1 w-full h-12 md:h-auto flex items-center bg-white rounded-full pl-[44px] md:pl-4 pr-3 py-1.5 md:py-2 shadow-[0_2px_10px_rgba(100,21,14,0.08)]">
                <Search className="w-4 h-4 text-[#881337] shrink-0 absolute left-4 md:static md:mr-2.5 stroke-[2.2] pointer-events-none" />
                <input
                  type="text"
                  placeholder={t('Search gemstones, malas...', 'उत्पाद, रत्न, माला खोजें...')}
                  value={searchQuery}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  className="w-full bg-transparent text-[16px] md:text-sm text-[#573323] placeholder-[#8C7A6B] focus:outline-none"
                />
                {searchQuery && (
                  <button
                    onClick={() => handleSearchChange('')}
                    className="p-1 text-[#573323]/60 hover:text-[#94170F] cursor-pointer transition-colors"
                    aria-label="Clear search"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Vertical Divider 1 */}
              <div className="hidden md:block h-6 w-[1px] bg-[#E9BD83]/70 mx-1 shrink-0" />

              {/* Mobile-only Filters + Category Pill Bar */}
              <div className="md:hidden w-full flex items-center justify-start mb-1">
                <div className="inline-flex items-center rounded-full bg-white border border-[#E7D8C4] shadow-xs px-1.5 py-1 gap-1">
                  <button
                    type="button"
                    onClick={() => setMobileFilterOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold text-[#6E192E] cursor-pointer"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5 text-[#6E192E]" />
                    <span>{t('Filters', 'फ़िल्टर्स')}</span>
                    <ChevronDown className="w-3 h-3 text-[#6E192E]" />
                  </button>
                  <span className="h-4 w-[1px] bg-[#E7D8C4]" />
                  <button
                    type="button"
                    onClick={() => setMobileCategorySheetOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold text-[#6E192E] cursor-pointer"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5 text-[#6E192E]" />
                    <span>{t('Category', 'श्रेणी')}</span>
                    <ChevronDown className="w-3 h-3 text-[#6E192E]" />
                  </button>
                </div>
              </div>

              {/* Right: Filter Actions & Sort Controls */}
              <div className="flex flex-nowrap items-center gap-2 w-full md:w-auto justify-between md:justify-end text-xs">

                {/* Filters Trigger */}
                <button
                  type="button"
                  onClick={() => setMobileFilterOpen(true)}
                  className="flex items-center justify-center gap-1.5 h-11 md:h-auto px-3 md:px-3.5 md:py-1.5 rounded-full bg-[#FFF5E9] md:hover:bg-[#FFF1DF] text-[#075B58] font-bold border border-[#E9BD83] cursor-pointer transition-colors shrink-0"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5 text-[#94170F] stroke-[2.2]" />
                  <span>{t('Filters', 'फ़िल्टर्स')}</span>
                  {hasActiveFilters && (
                    <span className="w-2 h-2 rounded-full bg-[#94170F]" />
                  )}
                </button>

                {/* Vertical Divider 2 */}
                <div className="hidden lg:block h-6 w-[1px] bg-[#E9BD83]/70 mx-0.5 shrink-0" />

                {/* Sort By Dropdown Capsule */}
                <div className="relative flex-1 md:flex-none min-w-0 inline-flex items-center justify-between md:justify-start gap-1 md:gap-1.5 h-11 md:h-auto bg-[#FFFDF9] md:hover:bg-[#FFF1DF] border border-[#E9BD83] rounded-full px-2.5 md:px-3 md:py-1.5 text-xs text-[#573323] font-medium transition-colors shadow-sm cursor-pointer">
                  <div className="flex items-center gap-1 md:gap-1.5 min-w-0">
                    <ArrowUpDown className="w-3.5 h-3.5 text-[#94170F] stroke-[2] shrink-0" />
                    <span className="font-semibold text-[#075B58] shrink-0">{t('Sort by:', 'क्रम:')}</span>
                    <span className="font-bold text-[#573323] truncate">
                      {sortBy === 'featured' && t('Featured', 'विशेष')}
                      {sortBy === 'new-arrivals' && t('New Arrivals', 'नवीन उत्पाद')}
                      {sortBy === 'best-selling' && t('Best Selling', 'सर्वाधिक लोकप्रिय')}
                      {sortBy === 'price-low' && t('Price: Low to High', 'मूल्य: कम से अधिक')}
                      {sortBy === 'price-high' && t('Price: High to Low', 'मूल्य: अधिक से कम')}
                      {sortBy === 'alphabetical' && t('Alphabetical', 'वर्णमाला (A-Z)')}
                    </span>
                  </div>
                  <ChevronDown className="w-3.5 h-3.5 text-[#573323] shrink-0 ml-0.5" />
                  <select
                    value={sortBy}
                    onChange={(e) => handleSortChange(e.target.value as any)}
                    className="absolute inset-0 opacity-0 cursor-pointer w-full h-full text-xs"
                    aria-label={t('Sort by', 'क्रमबद्ध करें')}
                  >
                    <option value="featured">{t('Featured', 'विशेष')}</option>
                    <option value="new-arrivals">{t('New Arrivals', 'नवीन उत्पाद')}</option>
                    <option value="best-selling">{t('Best Selling', 'सर्वाधिक लोकप्रिय')}</option>
                    <option value="price-low">{t('Price: Low to High', 'मूल्य: कम से अधिक')}</option>
                    <option value="price-high">{t('Price: High to Low', 'मूल्य: अधिक से कम')}</option>
                    <option value="alphabetical">{t('Alphabetical', 'वर्णमाला (A-Z)')}</option>
                  </select>
                </div>

                {/* Vertical Divider 3 */}
                <div className="hidden sm:block h-6 w-[1px] bg-[#E9BD83]/70 mx-0.5 shrink-0" />

                {/* Spiritual Purpose / Benefit Capsule */}
                <div className={`relative hidden sm:inline-flex items-center gap-1 bg-[#FFFDF9] hover:bg-[#FFF1DF] border rounded-full px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer shrink-0 ${benefitFilter !== 'all' ? 'border-[#94170F] bg-rose-50/70 font-bold text-[#94170F]' : 'border-[#E9BD83] text-[#573323]'}`}>
                  <span>
                    {benefitFilter === 'all' && t('Purpose', 'उद्देश्य')}
                    {benefitFilter === 'wealth' && t('Wealth', 'धन')}
                    {benefitFilter === 'protection' && t('Protection', 'सुरक्षा')}
                    {benefitFilter === 'love' && t('Love', 'प्रेम')}
                    {benefitFilter === 'healing' && t('Healing', 'आरोग्य')}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 shrink-0 ml-0.5" />
                  <select
                    value={benefitFilter}
                    onChange={(e) => setBenefitFilter(e.target.value)}
                    className="absolute inset-0 opacity-0 cursor-pointer w-full h-full text-xs"
                    aria-label={t('Purpose & Benefit', 'उद्देश्य व लाभ')}
                  >
                    <option value="all">{t('All Purposes', 'समस्त उद्देश्य')}</option>
                    <option value="wealth">{t('💰 Wealth & Prosperity', '💰 धन व समृद्धि')}</option>
                    <option value="protection">{t('🛡️ Nazar & Protection', '🛡️ नज़र व सुरक्षा')}</option>
                    <option value="love">{t('💖 Love & Harmony', '💖 प्रेम व सामंजस्य')}</option>
                    <option value="healing">{t('🌿 Peace & Healing', '🌿 शांति व आरोग्य')}</option>
                  </select>
                </div>

                {/* Desktop Price Filter Capsule */}
                <div className={`relative hidden sm:inline-flex items-center gap-1 bg-[#FFFDF9] hover:bg-[#FFF1DF] border rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer shrink-0 ${priceFilter !== 'all' ? 'border-[#94170F] bg-rose-50/70 font-bold text-[#94170F]' : 'border-[#E9BD83] text-[#573323]'}`}>
                  <span>
                    {priceFilter === 'all' && t('Price', 'मूल्य')}
                    {priceFilter === 'under-1000' && t('Under ₹1,000', '₹1,000 से कम')}
                    {priceFilter === '1000-3000' && t('₹1,000–₹3,000', '₹1,000–₹3,000')}
                    {priceFilter === '3000-5000' && t('₹3,000–₹5,000', '₹3,000–₹5,000')}
                    {priceFilter === 'above-5000' && t('Above ₹5,000', '₹5,000 से अधिक')}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-[#573323] shrink-0 ml-0.5" />
                  <select
                    value={priceFilter}
                    onChange={(e) => setPriceFilter(e.target.value)}
                    className="absolute inset-0 opacity-0 cursor-pointer w-full h-full text-xs"
                    aria-label={t('Price', 'मूल्य')}
                  >
                    <option value="all">{t('Price', 'मूल्य')}</option>
                    <option value="under-1000">{t('Under ₹1,000', '₹1,000 से कम')}</option>
                    <option value="1000-3000">{t('₹1,000–₹3,000', '₹1,000–₹3,000')}</option>
                    <option value="3000-5000">{t('₹3,000–₹5,000', '₹3,000–₹5,000')}</option>
                    <option value="above-5000">{t('Above ₹5,000', '₹5,000 से अधिक')}</option>
                  </select>
                </div>

                {/* Desktop Material Filter Capsule */}
                <div className={`relative hidden md:inline-flex items-center gap-1 bg-[#FFFDF9] hover:bg-[#FFF1DF] border rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer shrink-0 ${materialFilter !== 'all' ? 'border-[#94170F] bg-rose-50/70 font-bold text-[#94170F]' : 'border-[#E9BD83] text-[#573323]'}`}>
                  <span>{materialFilter === 'all' ? t('Material', 'सामग्री') : materialFilter}</span>
                  <ChevronDown className="w-3.5 h-3.5 text-[#573323] shrink-0 ml-0.5" />
                  <select
                    value={materialFilter}
                    onChange={(e) => setMaterialFilter(e.target.value)}
                    className="absolute inset-0 opacity-0 cursor-pointer w-full h-full text-xs"
                    aria-label={t('Material', 'सामग्री')}
                  >
                    <option value="all">{t('Material', 'सामग्री')}</option>
                    <option value="Tiger Eye">Tiger Eye</option>
                    <option value="Pyrite">Pyrite</option>
                    <option value="Rose Quartz">Rose Quartz</option>
                    <option value="Black Tourmaline">Black Tourmaline</option>
                    <option value="Amethyst">Amethyst</option>
                    <option value="Green Aventurine">Green Aventurine</option>
                    <option value="Sphatik">Sphatik (Clear Quartz)</option>
                    <option value="Citrine">Citrine</option>
                    <option value="Rudraksha">Rudraksha</option>
                    <option value="Other Gemstones">Other Gemstones</option>
                  </select>
                </div>

                {/* Reserved Empty Space for Reset Button: Bar never shifts or resizes */}
                <div className="w-[76px] flex items-center justify-start shrink-0">
                  <button
                    type="button"
                    onClick={resetAllFilters}
                    disabled={!hasActiveFilters}
                    className={`flex items-center gap-1 text-xs font-bold px-2 py-1 rounded-full transition-all duration-200 cursor-pointer ${hasActiveFilters
                      ? 'opacity-100 text-[#94170F] hover:text-[#64150E] hover:bg-rose-50'
                      : 'opacity-0 pointer-events-none'
                      }`}
                    title={t('Clear all filters & reset sort', 'सभी फ़िल्टर साफ़ करें व रीसेट करें')}
                    tabIndex={hasActiveFilters ? 0 : -1}
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>{t('Reset', 'रीसेट')}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* ============================================================== */}
            {/* 3. MAIN CATEGORY NAVIGATION TABS (Section 8)                   */}
            {/* ============================================================== */}
            <div className="relative w-full group/tabsnav">
              {hasTabsOverflow && (
                <button
                  type="button"
                  onClick={() => scrollTabs('left')}
                  disabled={!canScrollTabsLeft}
                  aria-label={t('Previous categories', 'पिछली श्रेणियां')}
                  className={`absolute -left-2 sm:-left-3.5 top-1/2 -translate-y-1/2 z-20 w-8 h-8 sm:w-9 sm:h-9 rounded-full border flex items-center justify-center transition-all duration-200 shadow-md ${
                    canScrollTabsLeft
                      ? 'bg-white/95 hover:bg-[#FFF1DF] text-[#64150E] border-[#E9BD83] hover:scale-110 active:scale-95 cursor-pointer shadow-[#64150E]/15'
                      : 'bg-white/60 text-[#573323]/30 border-[#E9BD83]/40 cursor-not-allowed opacity-30 pointer-events-none'
                  }`}
                >
                  <ChevronLeft className="w-4 h-4 stroke-[2.5]" />
                </button>
              )}

              <div
                ref={tabsScrollRef}
                className="w-full flex items-center gap-2 sm:gap-2.5 overflow-x-auto no-scrollbar py-1.5 scroll-smooth [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden px-2 sm:px-4 cursor-grab active:cursor-grabbing select-none"
                style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
              >
                {filterTabs.map((tab) => {
                  const isActive = activeCategory === tab.id;
                  const label = language === 'hi' ? tab.labelHi : tab.labelEn;
                  const style = getPillStyle(isActive);

                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => handleCategoryChange(tab.id)}
                      className={`shrink-0 px-4 py-2 rounded-full text-xs font-serif font-bold transition-all duration-200 cursor-pointer flex items-center justify-center border ${style.pill}`}
                    >
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>

              {hasTabsOverflow && (
                <button
                  type="button"
                  onClick={() => scrollTabs('right')}
                  disabled={!canScrollTabsRight}
                  aria-label={t('Next categories', 'अगली श्रेणियां')}
                  className={`absolute -right-2 sm:-right-3.5 top-1/2 -translate-y-1/2 z-20 w-8 h-8 sm:w-9 sm:h-9 rounded-full border flex items-center justify-center transition-all duration-200 shadow-md ${
                    canScrollTabsRight
                      ? 'bg-white/95 hover:bg-[#FFF1DF] text-[#64150E] border-[#E9BD83] hover:scale-110 active:scale-95 cursor-pointer shadow-[#64150E]/15'
                      : 'bg-white/60 text-[#573323]/30 border-[#E9BD83]/40 cursor-not-allowed opacity-30 pointer-events-none'
                  }`}
                >
                  <ChevronRight className="w-4 h-4 stroke-[2.5]" />
                </button>
              )}
            </div>

            {/* ============================================================== */}
            {/* 4. DYNAMIC SUBCATEGORY PILLS (Section 9)                        */}
            {/* ============================================================== */}
            {activeHierarchy && activeHierarchy.subcategories.length > 0 && (
              <div
                onWheel={(e) => {
                  if (Math.abs(e.deltaY) > 0) {
                    e.currentTarget.scrollLeft += e.deltaY * 1.2;
                  }
                }}
                className="w-full flex items-center gap-2 overflow-x-auto no-scrollbar py-1 pl-1 scroll-smooth [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
              >
                <span className="text-[11px] font-bold text-[#075B58] shrink-0 uppercase tracking-wider flex items-center gap-1">
                  <span>{t('Subcategories:', 'उप-श्रेणियां:')}</span>
                </span>
                {activeHierarchy.subcategories.map((sub) => {
                  const isSubActive =
                    activeSubcategory === sub.id ||
                    (sub.id.startsWith('all-') && activeSubcategory === 'all');
                  const subLabel = language === 'hi' ? sub.labelHi : sub.labelEn;

                  return (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => setActiveSubcategory(sub.id.startsWith('all-') ? 'all' : sub.id)}
                      className={`shrink-0 px-3 py-1 rounded-full text-[11px] font-medium transition-all duration-200 cursor-pointer ${isSubActive
                        ? 'bg-[#075B58] text-white font-bold shadow-xs'
                        : 'bg-white hover:bg-[#FFF1DF] text-[#573323] border border-[#E9BD83]/80'
                        }`}
                    >
                      {subLabel}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ============================================================== */}
        {/* 5. PRODUCT CARDS GRID (Section 10 - 4 Col Desktop, 2 Mobile)   */}
        {/* ============================================================== */}
        {isLoading ? (
          /* Loading Shimmer Instead of Blank Cards */
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-5">
            {[...Array(batchSize)].map((_, idx) => (
              <div
                key={`skeleton-${idx}`}
                className="rounded-2xl bg-white border border-[#E9BD83]/60 overflow-hidden flex flex-col justify-between shadow-xs"
              >
                {/* 1:1 Image Shimmer */}
                <div className="w-full aspect-square skeleton-shimmer relative overflow-hidden" />

                {/* Card Body Shimmer */}
                <div className="p-3 sm:p-3.5 space-y-2.5 bg-white">
                  <div className="h-2.5 w-1/3 rounded-full skeleton-shimmer" />
                  <div className="h-4 w-4/5 rounded-md skeleton-shimmer" />
                  <div className="h-3 w-1/2 rounded-md skeleton-shimmer" />
                  <div className="pt-2 border-t border-[#E9BD83]/20 flex items-center justify-between gap-2">
                    <div className="h-5 w-16 rounded-md skeleton-shimmer" />
                    <div className="h-7 w-20 rounded-full skeleton-shimmer" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : filteredCatalog.length === 0 ? (
          <div className="w-full py-16 text-center space-y-3 bg-[#FFFDF9] rounded-3xl border border-[#E9BD83] p-8">
            <div className="text-3xl select-none">🪷</div>
            <h4 className="font-serif text-lg sm:text-xl font-bold text-[#64150E]">
              {t('No products found matching your filters.', 'आपके द्वारा चुने गए फ़िल्टर के अनुसार कोई उत्पाद नहीं मिला।')}
            </h4>
            <p className="text-xs text-[#573323] max-w-md mx-auto">
              {t('Try adjusting your search terms, price range, or category selections.', 'कृपया अपने खोज शब्द, मूल्य श्रेणी अथवा श्रेणी चयन में बदलाव करें।')}
            </p>
            <button
              onClick={resetAllFilters}
              className="shine shine-sm mt-2 px-5 py-2 rounded-full bg-[#94170F] text-white font-serif font-bold text-xs hover:bg-[#64150E] shadow-sm cursor-pointer"
            >
              {t('Clear All Filters', 'सभी फ़िल्टर साफ़ करें')}
            </button>
          </div>
        ) : (
          <div id="products-grid" className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-4 lg:gap-5 items-stretch scroll-mt-[88px]">
            {displayProducts.map((product, idx) => {
              const enrichment = PRODUCT_ENRICHMENTS[product.id];
              const isWishlisted = mounted ? isInWishlist(product.id) : false;
              const badge = enrichment?.badge;
              const prodName = language === 'hi' && product.nameHi ? product.nameHi : product.name;
              const subLabel = enrichment ? (language === 'hi' ? enrichment.subcategoryLabelHi : enrichment.subcategoryLabel) : product.categoryLabel;
              const cartItem = items.find((i) => i.id === product.id);
              const inCartQty = mounted && cartItem ? cartItem.quantity : 0;

              const rawPrice = product.price as unknown;
              const formattedPrice = typeof rawPrice === 'number'
                ? `₹${(rawPrice as number).toLocaleString('en-IN')}`
                : String(product.price ?? '').startsWith('₹')
                  ? product.price
                  : !isNaN(Number(product.price))
                    ? `₹${Number(product.price).toLocaleString('en-IN')}`
                    : `₹${product.price ?? ''}`;

              const rawOriginal = product.originalPrice as unknown;
              const formattedOriginalPrice = product.originalPrice
                ? (typeof rawOriginal === 'number'
                  ? `₹${(rawOriginal as number).toLocaleString('en-IN')}`
                  : String(product.originalPrice).startsWith('₹')
                    ? product.originalPrice
                    : !isNaN(Number(product.originalPrice))
                      ? `₹${Number(product.originalPrice).toLocaleString('en-IN')}`
                      : `₹${product.originalPrice}`)
                : null;

              return (
                <div
                  key={product.id}
                  suppressHydrationWarning
                  className="stagger-card group relative min-w-0 py-0 md:py-2 h-full"
                >
                  <div className="astro-product-card box-border w-full h-full p-2.5 md:p-0 rounded-2xl bg-[#FFF5EE] border border-stone-200/70 md:group-hover:border-stone-300 overflow-hidden flex flex-col shadow-xs">
                    {/* Top: Image Area */}
                    <div className="relative mx-0 mt-0 md:mx-2.5 md:mt-2.5 aspect-square md:aspect-[6/5] rounded-xl bg-[#FFFDF9] overflow-hidden shrink-0">
                      <Link
                        href={`/products/${product.id}`}
                        onClick={() => recordProductViewClient(product.id)}
                        className="relative block w-full h-full rounded-xl"
                      >
                        <Image
                          src={product.image}
                          alt={prodName}
                          fill
                          sizes="(max-width: 767px) 50vw, (max-width: 1024px) 33vw, 25vw"
                          loading={idx < 2 ? 'eager' : 'lazy'}
                          className="astro-product-card__img object-cover"
                        />
                      </Link>

                      {/* Top-Right Floating Wishlist Heart (32px visible circle, 44px tap area) */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          toggleWishlist(product.id, prodName);
                        }}
                        className={`astro-product-card__heart absolute top-1.5 right-1.5 md:top-2.5 md:right-2.5 z-10 w-8 h-8 rounded-full bg-white/95 backdrop-blur-xs border border-[#E9BD83] flex items-center justify-center text-[#94170F] shadow-xs cursor-pointer before:content-[''] before:absolute before:-inset-1.5 ${
                          burstingHeartId === product.id ? 'border-[#94170F] shadow-sm' : ''
                        }`}
                        aria-label="Save to Wishlist"
                      >
                        {/* Expanding Ripple Ring */}
                        {burstingHeartId === product.id && (
                          <span className="absolute inset-0 rounded-full border-2 border-[#94170F]/50 animate-heart-ring pointer-events-none" />
                        )}

                        <Heart
                          className={`w-4 h-4 transition-all duration-300 ${
                            isWishlisted ? 'fill-[#94170F] text-[#94170F]' : 'text-[#94170F]'
                          } ${burstingHeartId === product.id ? 'animate-heart-pop' : ''}`}
                        />
                        {burstingHeartId === product.id && (
                          <div className="absolute inset-0 pointer-events-none z-20 flex items-center justify-center">
                            <span className="absolute text-xs animate-heart-burst-1 select-none">💖</span>
                            <span className="absolute text-xs animate-heart-burst-2 select-none">❤️</span>
                            <span className="absolute text-xs animate-heart-burst-3 select-none">✨</span>
                            <span className="absolute text-xs animate-heart-burst-4 select-none">💕</span>
                          </div>
                        )}
                      </button>
                    </div>

                    {/* Bottom: Product Information Area */}
                    <div className="px-0 pt-2 pb-0 md:px-3.5 md:pt-2.5 md:pb-3.5 flex flex-col flex-1 bg-[#FFF5EE]">
                      <div>
                        {/* Product Title */}
                        <Link
                          href={`/products/${product.id}`}
                          onClick={() => recordProductViewClient(product.id)}
                          className="block"
                        >
                          <h4
                            className="font-sans font-semibold md:font-medium uppercase tracking-[0.04em] md:tracking-[0.09em] text-[12.5px] md:text-[14px] text-[#9E7B3E] transition-colors line-clamp-2 leading-[1.25] md:leading-snug"
                            style={{ fontFamily: '"Inter", -apple-system, BlinkMacSystemFont, sans-serif' }}
                          >
                            {formatTitleCase(prodName)}
                          </h4>
                        </Link>

                        {/* Material / Description Tag - Clean 2-line clamp with concise copy */}
                        <p className="text-[12px] md:text-[13px] text-[#6B4A55] line-clamp-2 mt-1 md:mt-0.5 leading-[1.4] md:leading-snug">
                          {getConciseProductDesc(product, enrichment, language)}
                        </p>
                      </div>

                      {/* Price & Add to Cart Button */}
                      <div className="mt-auto pt-2 flex flex-col md:flex-row md:items-center md:justify-between gap-2">
                        <div className="flex flex-wrap items-baseline gap-1.5 font-ember">
                          <span className="font-ember text-[16px] font-bold md:text-[22px] md:font-medium leading-none [font-variant-numeric:lining-nums_tabular-nums] bg-gradient-to-r from-[#8A6114] via-[#D49B2A] to-[#9E7018] bg-clip-text text-transparent drop-shadow-[0_1px_1px_rgba(244,185,67,0.35)]">
                            {formattedPrice}
                          </span>
                        </div>

                        {/* Add to Cart / Quantity Stepper Button */}
                        {inCartQty > 0 ? (
                          /* Quantity stepper */
                          <div
                            className="inline-flex items-center justify-between rounded-full bg-white border-[1.5px] border-[#B8224E] px-2 py-0.5 gap-1.5 w-full md:w-[104px] h-[40px] md:h-[36px] shrink-0"
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                            }}
                          >
                            <button
                              type="button"
                              onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                if (inCartQty <= 1) {
                                  removeItem(product.id);
                                } else {
                                  updateQuantity(product.id, inCartQty - 1);
                                }
                              }}
                              className="w-6 h-6 flex items-center justify-center text-[#B8224E] hover:bg-[#B8224E]/10 rounded-full cursor-pointer text-xs font-bold active:scale-90 transition-all"
                              aria-label={t('Decrease quantity', 'मात्रा घटाएं')}
                            >
                              <Minus className="w-3.5 h-3.5 stroke-[2.5] text-[#B8224E]" />
                            </button>
                            <span className="text-[15px] sm:text-[16px] font-bold font-sans select-none px-1 text-[#2B1B22] leading-none min-w-[18px] text-center">
                              {inCartQty}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                updateQuantity(product.id, inCartQty + 1);
                              }}
                              className="w-6 h-6 flex items-center justify-center text-[#B8224E] hover:bg-[#B8224E]/10 rounded-full cursor-pointer text-xs font-bold active:scale-90 transition-all"
                              aria-label={t('Increase quantity', 'मात्रा बढ़ाएं')}
                            >
                              <Plus className="w-3.5 h-3.5 stroke-[2.5] text-[#B8224E]" />
                            </button>
                          </div>
                        ) : (
                          /* Buy Now button */
                          <button
                            type="button"
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              handleBuyNow(product, 1);
                            }}
                            aria-label={t('Buy now', 'अभी खरीदें')}
                            className="astro-product-card__cart-btn shine inline-flex items-center justify-center rounded-full bg-[#79243b] border-[1.5px] border-[#F5C252] md:hover:border-[#FFEAA0] w-full md:w-[104px] h-[40px] md:h-[36px] text-[#F5C252] shadow-[0_0_10px_rgba(245,194,82,0.35)] md:hover:shadow-[0_0_16px_rgba(245,194,82,0.6)] active:scale-95 cursor-pointer shrink-0"
                          >
                            <span className="relative z-10 text-shiny-gold font-bold text-[14px] tracking-wide">
                              {t('Buy', 'खरीदें')}
                            </span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Sentinel element for infinite scroll & Loading shimmer cards */}
        {hasMore && (
          <div ref={sentinelRef} className="w-full py-6 space-y-4">
            {isLoadingMore && (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-5 pb-3">
                {[...Array(4)].map((_, idx) => (
                  <div
                    key={`skeleton-more-${idx}`}
                    className="rounded-2xl bg-white border border-stone-200/60 overflow-hidden flex flex-col justify-between shadow-xs animate-pulse"
                  >
                    <div className="w-full aspect-square skeleton-shimmer relative overflow-hidden" />
                    <div className="p-3 sm:p-3.5 space-y-2.5 bg-white">
                      <div className="h-2.5 w-1/3 rounded-full skeleton-shimmer" />
                      <div className="h-4 w-4/5 rounded-md skeleton-shimmer" />
                      <div className="h-3 w-1/2 rounded-md skeleton-shimmer" />
                      <div className="pt-2 border-t border-stone-100 flex items-center justify-between gap-2">
                        <div className="h-5 w-16 rounded-md skeleton-shimmer" />
                        <div className="h-7 w-20 rounded-full skeleton-shimmer" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <div className="flex items-center justify-center gap-2 text-xs font-serif font-semibold text-[#64150E]">
              <Loader2 className="w-4 h-4 animate-spin text-[#94170F]" />
              <span>{t('Loading more consecrated sacred items...', 'अधिक सिद्ध उत्पाद लोड हो रहे हैं...')}</span>
            </div>
          </div>
        )}

        {/* Explore More CTA for Home Page */}
        {showExploreMore && (
          <div className="text-center pt-4 sm:pt-6">
            <Link
              href="/products"
              className="shine shine-md inline-flex items-center gap-2.5 px-8 py-3.5 rounded-full bg-[#79243b] hover:bg-[#621b2e] border-[1.5px] border-[#FCD34D] hover:border-[#FFEAA0] shadow-[0_0_12px_rgba(252,211,77,0.35)] hover:shadow-[0_0_18px_rgba(252,211,77,0.6)] hover:scale-105 transition-all duration-200 cursor-pointer group"
            >
              <span className="text-[#FCD34D] group-hover:text-[#FEF08A] font-bold text-xs sm:text-sm tracking-wide transition-colors">{t('Explore All Sacred Products', 'सभी पवित्र उत्पाद देखें')}</span>
              <ArrowRight className="w-4 h-4 text-[#FCD34D] group-hover:text-[#FEF08A] group-hover:translate-x-1 transition-all drop-shadow-xs" />
            </Link>
          </div>
        )}

        {/* ============================================================== */}
        {/* PREVIOUSLY VIEWED PRODUCTS SECTION (Catalog / Product Pages)    */}
        {/* ============================================================== */}
        {isInfiniteScrollEnabled && (
          <>
            <SectionDivider className="mt-8" />
            <PreviouslyViewedSection limit={4} />
          </>
        )}

        {/* ============================================================== */}
        {/* 6. FILTER DRAWER (Mobile & Desktop)                            */}
        {/* ============================================================== */}
        {mobileFilterOpen && (
          <div className="fixed inset-0 z-50 flex">
            {/* Backdrop */}
            <div
              onClick={() => setMobileFilterOpen(false)}
              className="fixed inset-0 bg-black/50 backdrop-blur-xs transition-opacity"
            />

            {/* Slide-in Drawer Container */}
            <div className="relative ml-auto w-4/5 max-w-sm h-full bg-[#FFF8EE] shadow-2xl p-5 overflow-y-auto space-y-5 z-10 flex flex-col justify-between">
              <div className="space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-[#E9BD83]">
                  <div className="flex items-center gap-2">
                    <SlidersHorizontal className="w-4 h-4 text-[#94170F]" />
                    <h4 className="font-serif font-bold text-base text-[#64150E]">
                      {t('Filter Products', 'उत्पाद फ़िल्टर्स')}
                    </h4>
                  </div>
                  <button
                    onClick={() => setMobileFilterOpen(false)}
                    className="p-1 rounded-full text-[#573323] hover:text-[#94170F] cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* 3. Price Range Filter */}

                {/* 3. Price Filter */}
                <div className="space-y-2">
                  <span className="text-xs font-bold text-[#64150E] uppercase tracking-wider">
                    {t('Price Range', 'मूल्य श्रेणी')}
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {[
                      { id: 'all', label: 'All Prices' },
                      { id: 'under-1000', label: 'Under ₹1,000' },
                      { id: '1000-3000', label: '₹1,000–₹3,000' },
                      { id: '3000-5000', label: '₹3,000–₹5,000' },
                      { id: 'above-5000', label: 'Above ₹5,000' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setPriceFilter(opt.id)}
                        className={`text-left text-xs px-3 py-2 rounded-xl transition-colors cursor-pointer ${priceFilter === opt.id
                          ? 'bg-[#94170F] text-white font-bold shadow-xs'
                          : 'bg-white text-[#573323] border border-[#E9BD83]/60 hover:bg-[#FFF1DF]'
                          }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 4. Material / Gemstone Filter */}
                <div className="space-y-2">
                  <span className="text-xs font-bold text-[#64150E] uppercase tracking-wider">
                    {t('Material / Gemstone', 'सामग्री व पवित्र रत्न')}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      'all',
                      'Tiger Eye',
                      'Pyrite',
                      'Rose Quartz',
                      'Black Tourmaline',
                      'Amethyst',
                      'Green Aventurine',
                      'Sphatik',
                      'Citrine',
                      'Rudraksha',
                      'Other Gemstones',
                    ].map((mat) => (
                      <button
                        key={mat}
                        type="button"
                        onClick={() => setMaterialFilter(mat)}
                        className={`text-xs px-2.5 py-1 rounded-full transition-colors cursor-pointer ${materialFilter === mat
                          ? 'bg-[#075B58] text-white font-bold shadow-xs'
                          : 'bg-white text-[#573323] border border-[#E9BD83]/60 hover:bg-[#FFF1DF]'
                          }`}
                      >
                        {mat === 'all' ? 'All Materials' : mat}
                      </button>
                    ))}
                  </div>
                </div>

              </div>

              {/* Mobile Sort By Group inside Filters Sheet */}
              <div className="md:hidden pt-4 border-t border-[#E9BD83]/60 space-y-2">
                <span className="text-xs font-bold text-[#64150E] uppercase tracking-wider block">
                  {t('Sort by', 'क्रमबद्ध करें')}
                </span>
                <div className="divide-y divide-stone-100">
                  {[
                    { id: 'featured', label: t('Featured', 'विशेष') },
                    { id: 'new-arrivals', label: t('New Arrivals', 'नवीन उत्पाद') },
                    { id: 'best-selling', label: t('Best Selling', 'सर्वाधिक लोकप्रिय') },
                    { id: 'price-low', label: t('Price: Low to High', 'मूल्य: कम से अधिक') },
                    { id: 'price-high', label: t('Price: High to Low', 'मूल्य: अधिक से कम') },
                    { id: 'alphabetical', label: t('Alphabetical', 'वर्णमाला (A-Z)') },
                  ].map((opt) => {
                    const isSelected = sortBy === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleSortChange(opt.id as any)}
                        className={`w-full min-h-[44px] px-2 py-1.5 text-left text-xs flex items-center justify-between cursor-pointer ${
                          isSelected ? 'text-[#7A1F3D] font-bold bg-[#79243b]/10 rounded-lg' : 'text-[#573323] font-medium'
                        }`}
                      >
                        <span>{opt.label}</span>
                        {isSelected && <Check className="w-4 h-4 text-[#7A1F3D]" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Actions Footer */}
              <div className="pt-4 border-t border-[#E9BD83] flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    resetAllFilters();
                    setMobileFilterOpen(false);
                  }}
                  className="flex-1 py-2.5 rounded-full border border-[#94170F] text-[#94170F] font-serif font-bold text-xs hover:bg-rose-50 transition-colors cursor-pointer"
                >
                  {t('Clear All', 'साफ़ करें')}
                </button>
                <button
                  type="button"
                  onClick={() => setMobileFilterOpen(false)}
                  className="shine shine-lg flex-1 py-2.5 rounded-full bg-[#94170F] hover:bg-[#64150E] text-white font-serif font-bold text-xs shadow-md transition-colors cursor-pointer"
                >
                  {t('Apply Filters', 'लागू करें')}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* 7. QUICK VIEW MODAL (Section 11)                               */}
        {/* ============================================================== */}
        {selectedProduct && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div
              onClick={() => setSelectedProduct(null)}
              className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
            />
            <div className="relative w-full max-w-3xl rounded-3xl bg-[#FFF8EE] border-2 border-[#E9BD83] shadow-2xl p-5 sm:p-7 z-10 overflow-hidden max-h-[90vh] overflow-y-auto">
              {/* Close Button */}
              <button
                onClick={() => setSelectedProduct(null)}
                className="absolute top-4 right-4 w-8 h-8 rounded-full bg-white border border-[#E9BD83] flex items-center justify-center text-[#573323] hover:text-[#94170F] shadow-xs cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                {/* Left: Product Image & Badges */}
                <div className="space-y-3">
                  <div className="relative w-full aspect-square rounded-2xl overflow-hidden bg-white border border-[#E9BD83]">
                    <Image
                      src={modalActiveImage || selectedProduct.image}
                      alt={selectedProduct.name}
                      fill
                      className="object-cover"
                    />
                  </div>

                  {/* Multiple Gallery Images Aligned Below Big Image - With Safe Padding */}
                  {selectedProduct && (
                    <div
                      className="flex items-center gap-2 overflow-x-auto p-1.5 -mx-1.5 no-scrollbar [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                      style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
                    >
                      {(selectedProduct.images && selectedProduct.images.length > 1
                        ? selectedProduct.images
                        : [selectedProduct.image, '/products/prod-tiger-eye-macro.jpg', '/products/tiger_eye_bracelet.jpg']
                      ).map((imgUrl, idx) => (
                        <button
                          key={`modal-thumb-${idx}`}
                          type="button"
                          onClick={() => setModalActiveImage(imgUrl)}
                          className={`relative w-12 h-12 rounded-xl overflow-hidden shrink-0 border-2 cursor-pointer transition-all ${(modalActiveImage || selectedProduct.image) === imgUrl
                              ? 'border-[#881337] ring-2 ring-[#881337]/35 shadow-xs ring-offset-1 ring-offset-white'
                              : 'border-stone-200 opacity-70 hover:opacity-100'
                            }`}
                        >
                          <Image src={imgUrl} alt={`Thumbnail ${idx + 1}`} fill className="object-cover" />
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="text-[11px] text-center text-[#573323]/80 italic">
                    {t('100% Lab Certified Natural Gemstone', '100% लैब प्रमाणित प्राकृतिक रत्न')}
                  </div>
                </div>

                {/* Right: Product Details */}
                <div className="space-y-3.5">
                  <div>
                    <span className="text-[10px] font-bold text-[#075B58] uppercase tracking-wider">
                      {PRODUCT_ENRICHMENTS[selectedProduct.id]?.parentCategoryLabel || 'Vedic Store'} / {PRODUCT_ENRICHMENTS[selectedProduct.id]?.subcategoryLabel || 'Talisman'}
                    </span>
                    <h3 className="font-serif text-xl sm:text-2xl font-bold text-[#64150E] mt-0.5">
                      {language === 'hi' && selectedProduct.nameHi ? selectedProduct.nameHi : formatTitleCase(selectedProduct.name)}
                    </h3>
                  </div>

                  {/* Rating */}
                  <div className="flex items-center gap-1.5">
                    <div className="flex items-center text-[#F4B943]">
                      {[...Array(5)].map((_, i) => (
                        <Star key={i} className="w-3.5 h-3.5 fill-[#F4B943] text-[#F4B943]" />
                      ))}
                    </div>
                    <span className="text-xs font-bold text-[#573323]">
                      {selectedProduct.rating} ({selectedProduct.reviewsCount} {t('verified seekers', 'सत्यापित समीक्षाएं')})
                    </span>
                  </div>

                  {/* Price */}
                  <div className="flex items-baseline gap-2">
                    <span className="font-serif text-2xl font-extrabold text-[#94170F]">
                      {selectedProduct.price}
                    </span>
                    {selectedProduct.originalPrice && (
                      <span className="text-sm text-[#573323]/50 line-through">
                        {selectedProduct.originalPrice}
                      </span>
                    )}
                    {PRODUCT_ENRICHMENTS[selectedProduct.id]?.discountPercent && (
                      <span className="text-[10px] font-black text-[#044E38] bg-[#A7F3D0] px-2.5 py-0.5 rounded-full border border-[#34D399] shadow-xs">
                        {PRODUCT_ENRICHMENTS[selectedProduct.id].discountPercent}% off
                      </span>
                    )}
                  </div>

                  {/* Stock Status */}
                  <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{t('In Stock — Ready for dispatch', 'उपलब्ध — प्रेषण हेतु तैयार')}</span>
                  </div>

                  {/* Description */}
                  <p className="text-xs text-[#573323] leading-relaxed">
                    {language === 'hi' && selectedProduct.descHi ? selectedProduct.descHi : selectedProduct.desc}
                  </p>

                  {/* Attributes Grid */}
                  <div className="grid grid-cols-2 gap-2 text-xs bg-[#FFF1DF] p-3 rounded-xl border border-[#E9BD83]">
                    <div>
                      <span className="text-[10px] text-stone-500 font-bold uppercase block">{t('Chakra', 'चक्र')}</span>
                      <span className="font-semibold text-[#64150E]">{selectedProduct.chakra}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-stone-500 font-bold uppercase block">{t('Ruling Planet', 'स्वामी ग्रह')}</span>
                      <span className="font-semibold text-[#64150E]">{selectedProduct.planet}</span>
                    </div>
                  </div>

                  {/* Quantity Selector */}
                  <div className="flex items-center gap-3 pt-1">
                    <span className="text-xs font-bold text-[#573323]">{t('Quantity:', 'मात्रा:')}</span>
                    <div className="flex items-center rounded-full border border-[#E9BD83] bg-white overflow-hidden shadow-2xs">
                      <button
                        type="button"
                        onClick={() => setModalQty((q) => Math.max(1, q - 1))}
                        className="px-2.5 py-1 text-stone-600 hover:text-[#94170F] hover:bg-stone-50"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-3 text-xs font-bold text-[#64150E]">{modalQty}</span>
                      <button
                        type="button"
                        onClick={() => setModalQty((q) => q + 1)}
                        className="px-2.5 py-1 text-stone-600 hover:text-[#94170F] hover:bg-stone-50"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Actions Row */}
                  <div className="flex items-center gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        handleAddToCart(selectedProduct, modalQty, e);
                        setSelectedProduct(null);
                      }}
                      className="shine shine-md flex-1 py-3 rounded-full bg-[#79243b] hover:bg-[#621b2e] border-[1.5px] border-[#F5C252] hover:border-[#FFEAA0] shadow-[0_0_12px_rgba(245,194,82,0.35)] hover:shadow-[0_0_18px_rgba(245,194,82,0.6)] cursor-pointer transition-all"
                    >
                      <span className="text-shiny-gold font-serif font-bold text-xs sm:text-sm tracking-wide">{t('Add to Cart', 'कार्ट में जोड़ें')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleBuyNow(selectedProduct, modalQty)}
                      className="shine shine-md shine-light flex-1 py-3 rounded-full bg-gradient-to-r from-[#FEE58F] via-[#FDC754] to-[#F59E0B] hover:from-[#fce080] hover:to-[#eb9405] text-[#7A1F3D] font-serif font-bold text-xs sm:text-sm shadow-md cursor-pointer transition-all"
                    >
                      {t('Buy Now', 'अभी खरीदें')}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Floating Bottom-Right Proceed To Checkout Button (as seen in mockup) */}
        {allowCheckoutBar && mounted && totalCount > 0 && (
          <Link
            href="/cart"
            aria-label={t('Proceed to Checkout', 'चेकआउट करें')}
            className="shine shine-md shine-light fixed bottom-5 right-5 sm:bottom-6 sm:right-8 z-50 px-5 py-2.5 rounded-full bg-[#F4B943] hover:bg-[#f2b02e] text-[#3B1E22] font-serif font-bold text-xs sm:text-sm shadow-[0_8px_24px_rgba(0,0,0,0.25)] hover:shadow-[0_12px_28px_rgba(0,0,0,0.35)] hover:scale-105 active:scale-95 transition-all flex items-center gap-2 cursor-pointer"
          >
            <ShoppingCart className="w-4 h-4 text-[#3B1E22] stroke-[2.2]" />
            <span>{t('Proceed To Checkout', 'चेकआउट करें')}</span>
            <ChevronRight className="w-4 h-4 text-[#3B1E22] stroke-[2.5]" />
          </Link>
        )}

      {/* Mobile-only Select Category Bottom Sheet */}
      {mobileCategorySheetOpen && (
        <div
          className="md:hidden fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-end justify-center"
          onClick={() => setMobileCategorySheetOpen(false)}
        >
          <div
            className="w-full max-h-[82vh] bg-[#FFFDF9] rounded-t-3xl shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-center pt-3 pb-1">
              <span className="w-9 h-1 rounded-full bg-stone-300" />
            </div>
            <div className="flex items-center justify-between px-5 py-3 border-b border-stone-100">
              <h3 className="font-serif text-[18px] font-bold text-[#4A1D24]">
                {t('Select Category', 'श्रेणी चुनें')}
              </h3>
              <button
                type="button"
                onClick={() => setMobileCategorySheetOpen(false)}
                className="w-9 h-9 rounded-full bg-[#FDF4ED] text-[#4A1D24] flex items-center justify-center text-lg font-medium cursor-pointer"
                aria-label="Close"
              >
                ×
              </button>
            </div>
            <div className="overflow-y-auto px-4 py-3 space-y-1 pb-8">
              {allCategories.map((cat) => {
                const isSelected = activeCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      handleCategoryChange(cat.id);
                      setMobileCategorySheetOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-4 py-3.5 rounded-xl text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#F5EBEE] text-[#6E192E] font-bold'
                        : 'text-stone-800 hover:bg-stone-50 font-medium border-b border-stone-100/80 last:border-b-0'
                    }`}
                  >
                    <span className="text-[14px]">{language === 'hi' ? cat.labelHi : cat.labelEn}</span>
                    <span className="flex items-center gap-2 text-[13px] text-stone-500">
                      <span>({(cat as any).count ?? 0})</span>
                      {isSelected && <span className="text-[#6E192E] font-bold">✓</span>}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      </div>
      {/* Mobile Category Bottom Sheet (< 768px) */}
      {mounted && mobileCategorySheetOpen && createPortal(
        <div className="md:hidden fixed inset-0 z-[1000] flex items-end justify-center">
          <div
            className="fixed inset-0 bg-[rgba(40,15,5,0.45)] transition-opacity duration-200 motion-reduce:transition-none"
            onClick={() => setMobileCategorySheetOpen(false)}
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label={t('Select Category', 'श्रेणी चुनें')}
            className="relative z-10 w-full bg-[#FFFDF9] rounded-t-[20px] shadow-2xl max-h-[75dvh] overflow-y-auto overscroll-contain p-4"
            style={{ paddingBottom: 'calc(16px + env(safe-area-inset-bottom))' }}
          >
            <div className="w-10 h-1 rounded-full bg-stone-300 mx-auto mb-3" aria-hidden="true" />
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-serif font-semibold text-base text-[#552E24]">
                {t('Select Category', 'श्रेणी चुनें')}
              </h3>
              <button
                type="button"
                onClick={() => setMobileCategorySheetOpen(false)}
                className="w-11 h-11 rounded-full bg-[#FFF3E8] text-[#6B4A55] flex items-center justify-center cursor-pointer"
                aria-label={t('Close', 'बंद करें')}
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="divide-y divide-stone-100">
              {PRODUCT_CATEGORIES_HIERARCHY.map((cat) => {
                const isSelected = activeCategory === cat.id;
                const catLabel = language === 'hi' ? cat.labelHi : cat.labelEn;
                const count =
                  cat.id === 'all'
                    ? products.length
                    : products.filter((p) => (p.category || '').toLowerCase() === cat.id).length;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setActiveCategory(cat.id);
                      setActiveSubcategory('all');
                      setMobileCategorySheetOpen(false);
                      document.getElementById('products-grid')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }}
                    className={`w-full min-h-[52px] px-3 py-2 text-left flex items-center justify-between transition-colors cursor-pointer ${
                      isSelected ? 'bg-[#79243b]/10 text-[#7A1F3D] font-bold rounded-xl' : 'text-[#342923] font-medium'
                    }`}
                  >
                    <span className="text-[15px]">{catLabel}</span>
                    <span className="flex items-center gap-2 text-xs font-semibold">
                      <span className="text-stone-500">({count})</span>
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
    </section>
  );
};
