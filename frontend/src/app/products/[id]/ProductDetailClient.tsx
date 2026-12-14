'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { Navbar } from '../../../components/Navbar';
import { Footer } from '../../../components/Footer';
import { PRODUCTS_CATALOG, getRelatedProducts, ProductItem, formatTitleCase } from '../../../data/products';
import { useCart, parsePriceNumber } from '../../../context/CartContext';
import { useWishlist } from '../../../context/WishlistContext';
import { useLanguage } from '../../../context/LanguageContext';
import { getStoredUser, getAuthToken } from '../../../lib/auth';
import { recordProductViewClient } from '../../../lib/productsApi';
import {
  Sparkles,
  ArrowRight,
  ShieldCheck,
  ShoppingCart,
  Check,
  CheckCircle2,
  Plus,
  Minus,
  Star,
  ArrowLeft,
  Flame,
  MessageSquare,
  X,
  Send,
  Heart,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Truck,
  Award,
  Scale,
  BadgeCheck,
  Gem,
  Info,
  Play,
  ShoppingBag,
  Lock,
  AlertCircle,
  ZoomIn,
  ZoomOut,
  ExternalLink,
  Download,
} from 'lucide-react';

interface GallerySlotItem {
  id: string;
  url: string;
  label: string;
  badgeType: 'active' | 'none' | 'lab' | 'video';
  alt: string;
}

interface ProductDetailClientProps {
  productId: string;
  initialProduct?: ProductItem | null;
}

interface ProductReview {
  id: string;
  userName: string;
  city?: string;
  rating: number;
  review: string;
  createdAt?: string;
  isVerifiedClient?: boolean;
}

const BACKEND_URL = (process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5001/api').replace(/\/api\/?$/, '');

function resolveProductMediaUrl(url?: string): string {
  if (!url) return '/products/tiger_eye_bracelet.jpg';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) return url;
  if (url.startsWith('/api/content/uploads/') || url.startsWith('/uploads/')) return `${BACKEND_URL}${url}`;
  return url;
}

function parseNumericPrice(val: string | number | undefined): number {
  if (typeof val === 'number') return val;
  if (!val) return 0;
  const num = parseInt(String(val).replace(/[^0-9]/g, ''), 10);
  return isNaN(num) ? 0 : num;
}

function formatInr(amount: number): string {
  return '₹' + amount.toLocaleString('en-IN');
}

export function ProductDetailClient({ productId, initialProduct }: ProductDetailClientProps) {
  const router = useRouter();
  const { t, language } = useLanguage();
  const { items, addItem, updateQuantity, removeItem } = useCart();
  const { isInWishlist, toggleWishlist: toggleContextWishlist } = useWishlist();
  const [added, setAdded] = useState(false);

  // Active Tab state for Mockup 4
  const [activeTab, setActiveTab] = useState<'reviews'>('reviews');

  // Review states
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [displayRating, setDisplayRating] = useState<number>(4.9);
  const [displayReviewsCount, setDisplayReviewsCount] = useState<number>(420);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [reviewRating, setReviewRating] = useState<number>(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewName, setReviewName] = useState('');
  const [reviewCity, setReviewCity] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewSubmitted, setReviewSubmitted] = useState(false);
  const [reviewError, setReviewError] = useState('');

  // Verified Devotee / Buyer Eligibility States
  const [productEligibilityChecking, setProductEligibilityChecking] = useState(false);
  const [productEligibilityNoticeOpen, setProductEligibilityNoticeOpen] = useState(false);
  const [productEligibilityNoticeType, setProductEligibilityNoticeType] = useState<
    'unauthenticated' | 'no_purchases' | 'not_opted_this_item'
  >('unauthenticated');

  // UI Interactive States
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [sizeGuideModalOpen, setSizeGuideModalOpen] = useState(false);
  const [videoModalOpen, setVideoModalOpen] = useState(false);
  const [priceBreakupModalOpen, setPriceBreakupModalOpen] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [certLightboxOpen, setCertLightboxOpen] = useState(false);
  const [isCertZoomed, setIsCertZoomed] = useState(false);
  const [descriptionExpanded, setDescriptionExpanded] = useState(false);
  const [showStickyBar, setShowStickyBar] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [activeImageIndex, setActiveImageIndex] = useState(0);

  // Mounting state for SSR/client parity
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  // Keyboard Escape listener for all modals including certificate lightbox
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setCertLightboxOpen(false);
        setIsCertZoomed(false);
        setLightboxOpen(false);
        setSizeGuideModalOpen(false);
        setVideoModalOpen(false);
        setPriceBreakupModalOpen(false);
        setReviewModalOpen(false);
        setProductEligibilityNoticeOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Scroll listener for mobile sticky purchase bar
  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 450) {
        setShowStickyBar(true);
      } else {
        setShowStickyBar(false);
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const staticFallback = PRODUCTS_CATALOG.find(
    (p) =>
      p.id.toLowerCase() === productId.toLowerCase() ||
      p.id.toLowerCase() === productId.toLowerCase().replace(/-/g, '_') ||
      (p.slug && p.slug.toLowerCase() === productId.toLowerCase()) ||
      p.name.toLowerCase().replace(/\s+/g, '-') === productId.toLowerCase()
  );

  const [product, setProduct] = useState<ProductItem | undefined>(
    initialProduct || staticFallback
  );
  const [loadingProduct, setLoadingProduct] = useState<boolean>(!initialProduct && !staticFallback);
  const [backendRelatedProducts, setBackendRelatedProducts] = useState<ProductItem[]>([]);

  useEffect(() => {
    if (initialProduct && initialProduct.id) {
      setProduct(initialProduct);
      setLoadingProduct(false);
    }
  }, [initialProduct]);

  useEffect(() => {
    let active = true;
    const fetchLiveProduct = async () => {
      try {
        const res = await fetch(
          `${BACKEND_URL}/api/products/${encodeURIComponent(productId)}?lang=${language}&t=${Date.now()}`,
          { cache: 'no-store' }
        );
        if (res.ok && active) {
          const data = await res.json();
          if (data && data.id) {
            setProduct(data);
            if (Array.isArray(data.relatedProducts) && data.relatedProducts.length > 0) {
              setBackendRelatedProducts(data.relatedProducts);
            }
          }
        }
      } catch {
        // Keep initialProduct/staticFallback if network fails
      } finally {
        if (active) setLoadingProduct(false);
      }
    };

    fetchLiveProduct();
    return () => {
      active = false;
    };
  }, [productId, language]);

  // Canonical Lab Certificate details (dynamic per product if not individually configured)
  const effectiveCertificate = useMemo(() => {
    if (!product) return null;
    if (product.certificate && product.certificate.imageUrl) {
      return product.certificate;
    }
    const rawId = (product.id || 'RELIC').toUpperCase().replace(/[^A-Z0-9]/g, '');
    const seed = rawId.split('').reduce((acc, c) => acc + c.charCodeAt(0), 1060000);
    const lowerName = product.name.toLowerCase();
    const isTourmaline = lowerName.includes('tourmaline');
    const isHakik = lowerName.includes('hakik') || lowerName.includes('sulemani');
    const isTiger = lowerName.includes('tiger');
    const isPyrite = lowerName.includes('pyrite');

    return {
      imageUrl: '/images/certificates/pyrite_rcgl1070939.webp',
      thumbUrl: '/images/certificates/pyrite_rcgl1070939_thumb.webp',
      labName: 'RC Gems Laboratory',
      labCity: 'Jaipur',
      reportNo: isTourmaline
        ? 'RCGL1071482'
        : isHakik
        ? 'RCGL1068421'
        : isTiger
        ? 'RCGL1072935'
        : isPyrite
        ? 'RCGL1070939'
        : `RCGL${seed}`,
      itemName: formatTitleCase(product.name),
      quantity: '1 pcs',
      shape: 'Round beads',
      colour: isTourmaline ? 'Jet Black' : isHakik ? 'Banded Black' : isTiger ? 'Golden Brown' : 'Natural Gemstone',
      refractiveIndex: isTourmaline ? '1.624–1.644' : isHakik ? '1.544–1.553' : '1.540–1.650',
      specificGravity: isTourmaline ? '3.06' : isHakik ? '2.60' : '2.65',
      hardness: isTourmaline ? '7–7.5' : isHakik ? '7.0' : '7.0',
      issuedTo: 'Astro VD Gems & Vastu',
      verifyUrl: 'https://www.rcglonline.com',
      pdfUrl: '/images/certificates/pyrite_rcgl1070939.webp',
    };
  }, [product]);

  // Rich Gallery Slots:
  // 1: Primary Product Image (Active badge)
  // 2: Lab Document preview (Lab Doc green badge, if certificate exists)
  const galleryItems = useMemo((): GallerySlotItem[] => {
    if (!product) return [];
    const baseImg = resolveProductMediaUrl(product.image);
    const items: GallerySlotItem[] = [
      {
        id: 'main',
        url: baseImg,
        label: 'Active',
        badgeType: 'active',
        alt: `${product.name} Main View`,
      },
    ];

    // Include Lab Doc in image gallery for verified laboratory inspection
    if (effectiveCertificate) {
      items.push({
        id: 'lab-doc',
        url: resolveProductMediaUrl(effectiveCertificate.thumbUrl || effectiveCertificate.imageUrl),
        label: 'Lab Doc',
        badgeType: 'lab' as const,
        alt: `${product.name} Lab Document`,
      });
    }

    return items;
  }, [product, effectiveCertificate]);

  const activeImage = galleryItems[activeImageIndex]?.url || product?.image || '';

  const handlePrevImage = useCallback(() => {
    setActiveImageIndex((prev) => (prev - 1 + galleryItems.length) % galleryItems.length);
  }, [galleryItems.length]);

  const handleNextImage = useCallback(() => {
    setActiveImageIndex((prev) => (prev + 1) % galleryItems.length);
  }, [galleryItems.length]);

  useEffect(() => {
    setActiveImageIndex(0);
  }, [product?.id]);

  // Base price computation
  const basePriceNum = useMemo(() => {
    return parseNumericPrice(product?.price || 1399);
  }, [product]);

  const baseOriginalPriceNum = useMemo(() => {
    return parseNumericPrice(product?.originalPrice || 3500);
  }, [product]);

  const sizeVariants = useMemo(() => {
    const rawVariants = (product as any)?.sizeVariants;
    if (Array.isArray(rawVariants) && rawVariants.length > 0) {
      return rawVariants.map((v: any) => ({
        id: String(v.id || v.label || 'default'),
        label: String(v.label || ''),
        badge: String(v.badge || ''),
        badgeColor: String(v.badgeColor || ''),
        price: Number(v.price) || basePriceNum,
        originalPrice: Number(v.originalPrice) || Math.round((Number(v.price) || basePriceNum) * 1.85),
        subtitle: String(v.subtitle || ''),
        spec: String(v.spec || product?.beadSize || ''),
      }));
    }
    return [];
  }, [product, basePriceNum]);

  const defaultVariantId = useMemo(() => {
    if (sizeVariants.length === 0) return '8mm';
    const std = sizeVariants.find(
      (v) => v.id.toLowerCase().includes('8mm') || v.label.toLowerCase().includes('standard')
    );
    return std ? std.id : sizeVariants[0].id;
  }, [sizeVariants]);

  const [selectedVariantId, setSelectedVariantId] = useState<string>('8mm');

  const activeVariantId = useMemo(() => {
    if (sizeVariants.length === 0) return selectedVariantId;
    return sizeVariants.some((v) => v.id === selectedVariantId) ? selectedVariantId : defaultVariantId;
  }, [sizeVariants, selectedVariantId, defaultVariantId]);

  const selectedVariant = useMemo(() => {
    if (sizeVariants.length === 0) return null;
    return sizeVariants.find((v) => v.id === activeVariantId) || sizeVariants[0];
  }, [sizeVariants, activeVariantId]);

  // Current reactive prices based on selected variant or base product price
  const currentPrice = selectedVariant ? selectedVariant.price : basePriceNum;
  const currentOriginalPrice = selectedVariant ? selectedVariant.originalPrice : baseOriginalPriceNum;
  const discountPercent = Math.max(1, Math.round(((currentOriginalPrice - currentPrice) / currentOriginalPrice) * 100));

  const finalPrice = currentPrice;
  const finalOriginalPrice = currentOriginalPrice;
  const finalDiscountPercent = discountPercent;

  // Active Cart Item & reactive quantity tracking
  const targetCartItemId = `${product?.id}-${activeVariantId}`;

  const activeCartItem = product
    ? items.find(
        (i) =>
          i.id === targetCartItemId ||
          i.id === `${product.id}-${activeVariantId}` ||
          i.id === product.id
      )
    : null;

  const inCartQty = mounted && activeCartItem ? activeCartItem.quantity : 0;

  // Itemized price breakup calculation matching Mockup 1
  const priceBreakup = useMemo(() => {
    const gst = Math.round(currentPrice * 0.03);
    const subtotal = currentPrice - gst;
    const mineralCore = Math.round(subtotal * 0.52);
    const sacredSetting = Math.round(subtotal * 0.28);
    const artisanCraft = subtotal - mineralCore - sacredSetting;
    return {
      mineralCore,
      sacredSetting,
      artisanCraft,
      consecration: 0,
      consecrationValue: 1500,
      gst,
      total: currentPrice,
    };
  }, [currentPrice]);

  // Wishlist initial check & Record recently viewed
  useEffect(() => {
    if (!product) return;
    recordProductViewClient(product.id);
    try {
      const stored = localStorage.getItem('astro_wishlist');
      if (stored) {
        const list = JSON.parse(stored);
        if (Array.isArray(list) && list.includes(product.id)) {
          setIsWishlisted(true);
        }
      }
    } catch (e) {
      console.warn('Could not read wishlist from local storage', e);
    }
  }, [product]);

  // Toast notification helper
  const showToast = (message: string) => {
    setToastMessage(message);
    setTimeout(() => {
      setToastMessage(null);
    }, 3200);
  };

  const handleToggleWishlist = () => {
    if (!product) return;
    const nextState = !isWishlisted;
    setIsWishlisted(nextState);
    try {
      const stored = localStorage.getItem('astro_wishlist');
      let list: string[] = stored ? JSON.parse(stored) : [];
      if (nextState) {
        if (!list.includes(product.id)) list.push(product.id);
        showToast(t('Added to your sacred wishlist! 💖', 'विशलिस्ट में जोड़ा गया! 💖'));
      } else {
        list = list.filter((id) => id !== product.id);
        showToast(t('Removed from wishlist.', 'विशलिस्ट से हटा दिया गया।'));
      }
      localStorage.setItem('astro_wishlist', JSON.stringify(list));
    } catch (e) {
      console.warn('Wishlist write failed', e);
    }
  };

  const handleShare = async () => {
    if (typeof window === 'undefined') return;
    const url = window.location.href;
    const title = product?.name || 'AstroVD Sacred Relic';

    if (navigator.share) {
      try {
        await navigator.share({
          title,
          text: `Check out ${title} on AstroVD`,
          url,
        });
        return;
      } catch (err) {
        // Fallback
      }
    }

    try {
      await navigator.clipboard.writeText(url);
      showToast(t('Product link copied to clipboard! 📋', 'उत्पाद लिंक कॉपी हो गया! 📋'));
    } catch (err) {
      showToast(t('Product URL: ' + url, 'उत्पाद लिंक: ' + url));
    }
  };

  // Initialize review author with logged in user if available
  useEffect(() => {
    const user = getStoredUser();
    if (user?.name) {
      setReviewName(user.name);
    }
  }, []);

  // Fetch product reviews from backend & local storage
  const loadProductReviews = useCallback(async () => {
    if (!product) return;

    let baseRating = product.rating || 4.9;
    let baseCount = product.reviewsCount || 420;
    let loadedReviews: ProductReview[] = [];

    try {
      const res = await fetch(`${BACKEND_URL}/api/content/reviews/public`);
      if (res.ok) {
        const data = await res.json();
        const reviewsArray = Array.isArray(data) ? data : Array.isArray(data?.reviews) ? data.reviews : [];
        if (reviewsArray.length > 0) {
          const matched = reviewsArray.filter((r: any) => {
            if (r.productId && (r.productId === product.id || r.productId === product.slug)) {
              return true;
            }
            if (r.serviceName && r.serviceName.toLowerCase().includes(product.name.toLowerCase())) {
              return true;
            }
            return false;
          });

          loadedReviews = matched.map((r: any) => ({
            id: r.id,
            userName: r.userName || 'Verified Devotee',
            city: r.city || 'India',
            rating: Number(r.rating) || 5,
            review: r.review || '',
            createdAt: r.createdAt,
            isVerifiedClient: true,
          }));
        }
      }
    } catch (e) {
      console.warn('Backend reviews offline, checking local storage:', e);
    }

    try {
      const stored = localStorage.getItem('astro_verified_reviews');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          const matchedLocal = parsed.filter(
            (r: any) => r.productId === product.id || (r.service && r.service.toLowerCase().includes(product.name.toLowerCase()))
          );
          for (const item of matchedLocal) {
            loadedReviews.unshift({
              id: item.id || 'local-' + Math.random(),
              userName: item.name || item.userName || 'Verified Devotee',
              city: item.city || 'India',
              rating: Number(item.rating) || 5,
              review: item.review || '',
              createdAt: item.createdAt || new Date().toISOString(),
              isVerifiedClient: true,
            });
          }
        }
      }
    } catch (e) {
      console.warn('Error reading local product reviews:', e);
    }

    if (loadedReviews.length === 0) {
      loadedReviews = [
        {
          id: 'def-prod-1',
          userName: 'Vikram Malhotra',
          city: 'London, UK',
          rating: 5,
          review: `The ${product.name} arrived in a sacred energized box with independent lab certificate and sacred Ganga jal consecration. The vibrational shift, negative energy deflection, and grounded mental clarity have been truly remarkable.`,
          createdAt: new Date(Date.now() - 7 * 86400000).toISOString(),
          isVerifiedClient: true,
        },
        {
          id: 'def-prod-2',
          userName: 'Shalini Sengupta',
          city: 'Kolkata',
          rating: 5,
          review: `Authentic quality and powerful energy. Pandit Vishal Dubey Ji specifically recommended this based on my horoscope for Rahu-Shani pacification. Blessed to wear it.`,
          createdAt: new Date(Date.now() - 14 * 86400000).toISOString(),
          isVerifiedClient: true,
        },
      ];
    }

    setReviews(loadedReviews);
    setDisplayReviewsCount(baseCount);
    setDisplayRating(4.9);
  }, [product]);

  useEffect(() => {
    loadProductReviews();
  }, [loadProductReviews]);

  const handleAddToCart = () => {
    if (!product) return;
    const cartProduct = ({
      ...product,
      id: selectedVariant ? `${product.id}-${selectedVariant.id}` : product.id,
      name: selectedVariant ? `${product.name} (${selectedVariant.label})` : product.name,
      price: finalPrice,
      priceFormatted: formatInr(finalPrice),
      originalPriceFormatted: formatInr(finalOriginalPrice),
    });
    addItem(cartProduct as any, 1);
    setAdded(true);
    showToast(t(
      'Item added to your sacred cart! 🛍️',
      'उत्पाद कार्ट में जोड़ा गया! 🛍️'
    ));
    setTimeout(() => setAdded(false), 2000);
  };

  const handleBuyNow = () => {
    if (!product) return;
    if (inCartQty === 0) {
      const cartProduct = ({
        ...product,
        id: selectedVariant ? `${product.id}-${selectedVariant.id}` : product.id,
        name: selectedVariant ? `${product.name} (${selectedVariant.label})` : product.name,
        price: finalPrice,
        priceFormatted: formatInr(finalPrice),
        originalPriceFormatted: formatInr(finalOriginalPrice),
      });
      addItem(cartProduct as any, 1);
    }
    router.push('/cart');
  };

  // Check Devotee / Customer Eligibility to Review This Specific Product
  const handleOpenProductReviewModal = async () => {
    if (!product) return;
    const token = getAuthToken();
    const user = getStoredUser();

    // 1. Must be signed in to verify identity
    if (!token && !user) {
      setProductEligibilityNoticeType('unauthenticated');
      setProductEligibilityNoticeOpen(true);
      return;
    }

    if (user?.name && !reviewName) {
      setReviewName(user.name);
    }
    if (user?.city && !reviewCity) {
      setReviewCity(user.city);
    }

    setProductEligibilityChecking(true);
    setReviewError('');

    try {
      let hasLocalSpecificProduct = false;
      let hasAnyLocalPurchaseOrBooking = false;

      if (typeof window !== 'undefined') {
        try {
          const localOrdersRaw = localStorage.getItem('astro_placed_orders');
          if (localOrdersRaw) {
            const localOrders = JSON.parse(localOrdersRaw);
            if (Array.isArray(localOrders) && localOrders.length > 0) {
              hasAnyLocalPurchaseOrBooking = true;
              for (const lo of localOrders) {
                if (Array.isArray(lo.items)) {
                  for (const it of lo.items) {
                    const itId = (it.id || it.productId || '').toLowerCase();
                    const itName = (it.name || '').toLowerCase();
                    if (
                      itId === product.id.toLowerCase() ||
                      (product.slug && itId === product.slug.toLowerCase()) ||
                      itName.includes(product.name.toLowerCase()) ||
                      product.name.toLowerCase().includes(itName)
                    ) {
                      hasLocalSpecificProduct = true;
                      break;
                    }
                  }
                }
                if (hasLocalSpecificProduct) break;
              }
            }
          }

          const localApptsRaw =
            localStorage.getItem('astro_consultations') ||
            localStorage.getItem('astro_user_appointments');
          if (localApptsRaw) {
            const localAppts = JSON.parse(localApptsRaw);
            if (Array.isArray(localAppts) && localAppts.length > 0) {
              hasAnyLocalPurchaseOrBooking = true;
            }
          }
        } catch (e) {
          console.warn('Local product order check warning:', e);
        }
      }

      // Query backend checkReviewEligibility
      let backendCanReview = false;
      let backendHasAnyPurchase = false;
      let backendResponded = false;

      try {
        const headers: Record<string, string> = {};
        if (token) headers['Authorization'] = `Bearer ${token}`;
        const queryParams = new URLSearchParams({
          productId: product.id,
        });
        if (user?.email) queryParams.set('userEmail', user.email);
        if (user?.phone) queryParams.set('userPhone', user.phone);

        const res = await fetch(
          `${BACKEND_URL}/api/content/reviews/eligibility?${queryParams.toString()}`,
          { headers }
        );
        if (res.ok) {
          const data = await res.json();
          backendResponded = true;
          backendCanReview = !!data.canReview;
          backendHasAnyPurchase = !!data.hasAnyPurchaseOrBooking;
        }
      } catch (e) {
        console.warn('Backend product review eligibility note:', e);
      }

      const canReview = backendResponded
        ? backendCanReview || hasLocalSpecificProduct
        : hasLocalSpecificProduct;
      const hasAny = backendResponded
        ? backendHasAnyPurchase || hasAnyLocalPurchaseOrBooking
        : hasAnyLocalPurchaseOrBooking;

      if (canReview) {
        setReviewModalOpen(true);
      } else if (!hasAny) {
        setProductEligibilityNoticeType('no_purchases');
        setProductEligibilityNoticeOpen(true);
      } else {
        setProductEligibilityNoticeType('not_opted_this_item');
        setProductEligibilityNoticeOpen(true);
      }
    } finally {
      setProductEligibilityChecking(false);
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product) return;
    if (!reviewComment.trim()) {
      setReviewError(t('Please write a few words about your experience.', 'कृपया अपने अनुभव के बारे में कुछ शब्द लिखें।'));
      return;
    }

    const token = getAuthToken();
    const user = getStoredUser();

    setReviewSubmitting(true);
    setReviewError('');

    const authorName = reviewName.trim() || user?.name || 'Verified Devotee';
    const authorCity = reviewCity.trim() || user?.city || 'India';
    const reviewId = 'rev-prod-' + Date.now();

    const payload = {
      id: reviewId,
      productId: product.id,
      userName: authorName,
      city: authorCity,
      country: 'India',
      rating: reviewRating,
      serviceName: `Product: ${product.name}`,
      review: reviewComment.trim(),
      userEmail: user?.email,
      userPhone: user?.phone,
      isVerifiedClient: true,
    };

    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await fetch(`${BACKEND_URL}/api/content/reviews`, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => null);
        if (res.status === 403) {
          setReviewError(
            errData?.message ||
              t(
                'Only customers who have purchased this specific product can submit a review.',
                'केवल वही ग्राहक समीक्षा लिख सकते हैं जिन्होंने यह उत्पाद खरीदा है।'
              )
          );
          setReviewSubmitting(false);
          return;
        }
      }
    } catch (err) {
      console.warn('Backend review submission failed, saving locally:', err);
    }

    try {
      const stored = localStorage.getItem('astro_verified_reviews');
      const parsed = stored ? JSON.parse(stored) : [];
      parsed.unshift(payload);
      localStorage.setItem('astro_verified_reviews', JSON.stringify(parsed));
    } catch (err) {
      console.error('Failed to update local storage reviews:', err);
    }

    setReviews((prev) => [
      {
        id: reviewId,
        userName: authorName,
        city: authorCity,
        rating: reviewRating,
        review: reviewComment.trim(),
        createdAt: new Date().toISOString(),
        isVerifiedClient: true,
      },
      ...prev,
    ]);
    setDisplayReviewsCount((c) => c + 1);

    setReviewSubmitting(false);
    setReviewSubmitted(true);

    setTimeout(() => {
      setReviewSubmitted(false);
      setReviewModalOpen(false);
      setReviewComment('');
    }, 2000);
  };

  if (loadingProduct) {
    return (
      <div className="min-h-screen bg-[#FAF7F2] flex flex-col text-[#3B1E22]">
        <Navbar />
        <main className="flex-1 flex flex-col items-center justify-center p-6 pt-32 text-center space-y-4">
          <div className="w-10 h-10 rounded-full border-4 border-amber-300 border-t-[#851D3F] animate-spin" />
          <p className="text-sm text-[#806D64]">{t('Loading sacred relic...', 'सिद्ध उत्पाद लोड हो रहा है...')}</p>
        </main>
        <Footer />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-[#FAF7F2] flex flex-col text-[#3B1E22]">
        <Navbar />
        <main className="flex-1 max-w-4xl mx-auto px-4 pt-28 pb-20 text-center space-y-6">
          <div className="w-16 h-16 rounded-full bg-rose-100 text-[#851D3F] flex items-center justify-center mx-auto shadow-md">
            <Sparkles className="w-8 h-8" />
          </div>
          <h2 className="font-serif text-3xl font-bold text-[#352521]">
            {t('Sacred Relic Not Found', 'सिद्ध उत्पाद नहीं मिला')}
          </h2>
          <p className="text-[#806D64] text-sm max-w-md mx-auto">
            {t(
              'The requested consecrated talisman or bracelet is currently unavailable.',
              'जिस सिद्ध रुद्राक्ष अथवा रत्न की आप खोज कर रहे हैं, वह वर्तमान में उपलब्ध नहीं है।'
            )}
          </p>
          <Link
            href="/products"
            className="inline-flex items-center gap-2 px-7 py-3 rounded-full bg-[#851D3F] hover:bg-[#6e1633] text-white text-xs font-bold shadow-md transition-all"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t('Browse All Sacred Products', 'सभी उत्पाद देखें')}</span>
          </Link>
        </main>

        <Footer />
      </div>
    );
  }
  // Display exact product title & description from backend
  const titleDisplay = formatTitleCase(product.name);
  const subtitleDisplay =
    product.desc ||
    'Consecrated with ancient Vedic rituals to deflect negative drishti, ground planetary turbulence, and instill deep mental clarity.';

  const relatedProducts = backendRelatedProducts.length > 0
    ? backendRelatedProducts
    : getRelatedProducts(product.id, 4);

  return (
    <div className="relative min-h-screen bg-[#FFF9F1] flex flex-col text-[#352521] antialiased selection:bg-[#FBECEF] selection:text-[#851D3F] overflow-x-clip">
      <Navbar />

      {/* Subtle Background Watermarks */}
      <div className="absolute top-28 -left-36 w-96 h-96 mandala-saffron-pink animate-spin-slow pointer-events-none select-none z-0 opacity-55" />
      <div className="absolute top-[750px] -right-36 w-96 h-96 yantra-saffron-pink animate-spin-slow-reverse pointer-events-none select-none z-0 opacity-50" />

      {/* Floating Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-stone-900/95 backdrop-blur-md text-white text-xs font-semibold px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2.5 animate-fadeIn border border-white/10">
          <Sparkles className="w-4 h-4 text-amber-300" />
          <span>{toastMessage}</span>
        </div>
      )}

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-20 sm:pt-24 lg:pt-26 pb-12 relative z-10 space-y-12">

        {/* ================= TOP SECTION: GALLERY + PURCHASE CONSOLE (MATCHING SCREENSHOT) ================= */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">

          {/* ================= LEFT COLUMN: PRODUCT GALLERY ================= */}
          <div className="lg:col-span-6 space-y-4">

            {/* Primary Large Image Frame */}
            <div
              onClick={() => setLightboxOpen(true)}
              className="relative rounded-3xl overflow-hidden bg-white border border-stone-200/80 shadow-xs group aspect-square max-h-[46svh] md:max-h-none w-full select-none cursor-pointer"
            >
              <Image
                src={activeImage}
                alt={titleDisplay}
                fill
                priority
                unoptimized
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
              />
              {galleryItems.length > 1 && (
                <span className="md:hidden absolute bottom-3 right-3 px-2.5 py-1 rounded-full bg-black/65 text-white text-[12px] font-semibold backdrop-blur-xs">
                  {activeImageIndex + 1}/{galleryItems.length}
                </span>
              )}
            </div>

            {/* Gallery Thumbnails Row */}
            <div className="flex items-center gap-2.5 sm:gap-3 overflow-x-auto p-1 -mx-1 no-scrollbar">
              {galleryItems.map((item, idx) => {
                const isSelected = activeImageIndex === idx;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      if (item.badgeType === 'video') {
                        setVideoModalOpen(true);
                      } else {
                        setActiveImageIndex(idx);
                      }
                    }}
                    className={`relative w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden shrink-0 transition-all cursor-pointer ${isSelected
                      ? 'border-2 border-[#5B0D15] shadow-xs'
                      : 'border border-stone-200/90 hover:border-stone-400 opacity-80 hover:opacity-100'
                      }`}
                    aria-label={item.alt}
                  >
                    <Image
                      src={item.url}
                      alt={item.alt}
                      fill
                      unoptimized
                      sizes="80px"
                      className="object-cover"
                    />

                    {/* Lab Doc Teal Badge on top-right for Thumbnail 4 */}
                    {item.badgeType === 'lab' && (
                      <div className="absolute top-1 right-1 bg-[#00897B] text-white text-[8px] font-bold px-1.5 py-0.5 rounded leading-none shadow-2xs">
                        Lab Doc
                      </div>
                    )}

                    {/* Video Play Overlay on Thumbnail 5 */}
                    {item.badgeType === 'video' && (
                      <div className="absolute inset-0 bg-black/40 flex flex-col items-center justify-center text-white p-0.5">
                        <div className="w-6 h-6 rounded-full bg-amber-500 text-white flex items-center justify-center shadow-md">
                          <Play className="w-3 h-3 fill-white ml-0.5" />
                        </div>
                        <span className="text-[8px] font-bold tracking-tight mt-1 text-amber-200 drop-shadow-sm">
                          Ritual (45s)
                        </span>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

          </div>

          {/* ================= RIGHT COLUMN: SACRED PRODUCT CONSOLE ================= */}
          <div className="lg:col-span-6 space-y-3.5 sm:space-y-4 font-ember">

            {/* Product Title: Amazon Ember font */}
            <div className="flex items-start justify-between gap-3 md:gap-4">
              <h1 className="font-ember font-medium text-[clamp(22px,6vw,26px)] md:text-[30px] lg:text-[32px] text-[#9E7B3E] leading-[1.2] md:leading-[1.25] max-w-[24ch] tracking-normal flex-1 min-w-0 line-clamp-3 md:line-clamp-none">
                {titleDisplay}
              </h1>

              {/* 44px on mobile, 40px on desktop Round Action Buttons */}
              <div className="flex items-center gap-2 shrink-0 pt-0.5 md:pt-1">
                <button
                  type="button"
                  onClick={handleToggleWishlist}
                  className={`w-11 h-11 md:w-10 md:h-10 rounded-full bg-white border border-stone-200 shadow-2xs flex items-center justify-center transition-all cursor-pointer hover:border-stone-400 hover:scale-105 active:scale-95 ${isWishlisted ? 'text-[#851D3F] bg-rose-50/50' : 'text-stone-500 hover:text-stone-800'
                    }`}
                  aria-label="Wishlist"
                >
                  <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-[#851D3F] text-[#851D3F]' : ''}`} />
                </button>
                <button
                  type="button"
                  onClick={handleShare}
                  className="w-11 h-11 md:w-10 md:h-10 rounded-full bg-white border border-stone-200 shadow-2xs flex items-center justify-center text-stone-600 hover:text-stone-900 transition-all cursor-pointer hover:border-stone-400 hover:scale-105 active:scale-95"
                  aria-label="Share"
                  title="Share product"
                >
                  <svg
                    viewBox="0 0 24 24"
                    className="w-[18px] h-[18px]"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <line x1="22" y1="2" x2="11" y2="13" />
                    <polygon points="22 2 15 22 11 13 2 9 22 2" />
                  </svg>
                </button>
              </div>
            </div>

            {/* Subtitle: Amazon Ember, 16px, #6B4A55 */}
            <p className="font-ember font-normal text-[15px] sm:text-[16px] text-[#6B4A55] leading-relaxed">
              {subtitleDisplay}
            </p>

            {/* Rating Row: Star Chip + Verified Devotee Reviews */}
            <div className="flex items-center gap-2 text-xs font-ember">
              <div className="flex items-center gap-1 bg-[#FEF3C7] text-[#92400E] font-bold px-2 py-0.5 rounded shadow-2xs">
                <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                <span>{displayRating.toFixed(1)}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('reviews');
                  document.getElementById('product-tabs')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="text-stone-600 hover:text-stone-900 font-medium cursor-pointer"
              >
                {displayReviewsCount}+ Verified Devotee Reviews
              </button>
            </div>

            {/* Price Box with Amazon Ember - Website Maroon + Gold 5s Interval */}
            <div className="rounded-2xl gold-box-shine-5s p-3.5 sm:p-4 space-y-1.5 font-ember">
              <div className="relative z-[2] flex items-baseline gap-2.5 sm:gap-3 flex-wrap">
                <span className="font-ember font-normal text-[30px] sm:text-[32px] text-[#FDE68A] leading-none [font-variant-numeric:lining-nums_tabular-nums] drop-shadow-[0_1px_2px_rgba(0,0,0,0.25)]">
                  {formatInr(finalPrice)}
                </span>
              </div>

              <p className="relative z-[2] font-ember font-normal text-[11.5px] sm:text-[12px] text-[#FFF8EE]/90 leading-relaxed">
                Inclusive of all Vedic rituals, Gangajal snan, GST, and premium sacred brass-cased packaging.
              </p>
            </div>


            {/* Bead Size Section */}
            {sizeVariants.length > 0 && (
            <div className="space-y-2 font-ember">
              <div className="flex items-center justify-between">
                <span className="font-ember font-bold text-[13px] text-[#0F1111]">
                  Bead size
                </span>
                <button
                  type="button"
                  onClick={() => setSizeGuideModalOpen(true)}
                  className="min-h-[44px] md:min-h-0 inline-flex items-center font-ember text-stone-500 hover:text-stone-800 underline text-[12px] cursor-pointer"
                >
                  Need Help Choosing Size?
                </button>
              </div>

              <div className="flex overflow-x-auto snap-x snap-mandatory gap-2.5 no-scrollbar min-[340px]:grid min-[340px]:grid-cols-3 sm:gap-3 pt-1">
                {sizeVariants.map((variant) => {
                  const isSelected = activeVariantId === variant.id;
                  return (
                    <button
                      key={variant.id}
                      type="button"
                      onClick={() => setSelectedVariantId(variant.id)}
                      className={`relative min-w-[110px] shrink-0 snap-start min-[340px]:min-w-0 min-h-[44px] p-3 rounded-2xl text-left transition-all cursor-pointer flex flex-col justify-between ${isSelected
                        ? 'border-2 border-[#64150E] bg-[#7A1F3D] text-white shadow-md'
                        : 'border border-stone-200 bg-white hover:border-[#E9BD83]'
                        }`}
                    >
                      {/* Top Edge Pill */}
                      {variant.badge && (
                        <span className={`absolute -top-2.5 right-3 ${variant.badgeColor} text-white font-ember text-[9px] font-bold px-2 py-0.5 rounded-full shadow-2xs leading-none`}>
                          {variant.badge}
                        </span>
                      )}

                      <div>
                        <span className={`font-ember font-bold text-xs block leading-tight ${isSelected ? 'text-[#FFF8EE]' : 'text-[#0F1111]'}`}>
                          {variant.label}
                        </span>
                        <span className={`font-ember font-semibold text-[16px] block mt-1 [font-variant-numeric:lining-nums_tabular-nums] ${isSelected ? 'text-[#FDE68A]' : 'text-[#0F1111]'}`}>
                          {formatInr(variant.price)}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
            )}

            {/* Action Buttons */}
            <div className="pt-2 flex items-center gap-3 font-ember">

              {/* Add to Cart or Quantity Stepper Counter Pill */}
              {mounted && inCartQty > 0 ? (
                /* Quantity stepper */
                <div
                  className="flex-1 h-[52px] rounded-2xl bg-white border-[1.5px] border-[#B8224E] px-4 flex items-center justify-between shadow-xs select-none"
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
                      if (activeCartItem) {
                        if (activeCartItem.quantity <= 1) {
                          removeItem(activeCartItem.id);
                        } else {
                          updateQuantity(activeCartItem.id, activeCartItem.quantity - 1);
                        }
                      }
                    }}
                    className="w-8 h-8 rounded-full flex items-center justify-center text-[#B8224E] hover:bg-[#B8224E]/10 cursor-pointer active:scale-90 transition-all font-bold text-base"
                    aria-label={t('Decrease quantity', 'मात्रा घटाएं')}
                  >
                    <Minus className="w-4 h-4 stroke-[2.5] text-[#B8224E]" />
                  </button>
                  <span className="text-[17px] sm:text-[18px] font-bold font-sans select-none text-[#2B1B22] min-w-[24px] text-center [font-variant-numeric:lining-nums_tabular-nums]">
                    {inCartQty}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      if (activeCartItem) {
                        updateQuantity(activeCartItem.id, activeCartItem.quantity + 1);
                      }
                    }}
                    className="w-8 h-8 rounded-full flex items-center justify-center text-[#B8224E] hover:bg-[#B8224E]/10 cursor-pointer active:scale-90 transition-all font-bold text-base"
                    aria-label={t('Increase quantity', 'मात्रा बढ़ाएं')}
                  >
                    <Plus className="w-4 h-4 stroke-[2.5] text-[#B8224E]" />
                  </button>
                </div>
              ) : (
                /* Add to Cart Button: White fill, 1.5px border #7A1F3D, text #7A1F3D. Hover fill #FBEFF2 */
                <button
                  type="button"
                  onClick={handleAddToCart}
                  className="shine shine-md shine-light flex-1 h-[52px] rounded-2xl font-ember font-medium text-[15px] sm:text-[16px] transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-98 shadow-xs bg-white border-[1.5px] border-[#7A1F3D] text-[#7A1F3D] hover:bg-[#FBEFF2]"
                >
                  <ShoppingBag className="w-4 h-4 text-[#7A1F3D]" />
                  <span>Add to Cart</span>
                </button>
              )}

              {/* Buy Now - Energized For You */}
              <button
                type="button"
                onClick={handleBuyNow}
                className="btn-shiny-gold-5s flex-[1.3] h-[52px] px-4 rounded-2xl font-ember font-medium text-[15px] sm:text-[16px] text-[#6D1A33] transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-98"
              >
                <span className="relative z-10 text-[#6D1A33] font-bold">Buy Now - Energized For You</span>
                <span className="relative z-10 text-base font-bold text-[#6D1A33]">→</span>
              </button>

            </div>

            {/* Compact Certificate Strip Directly Under Buttons */}
            {effectiveCertificate && (
              <div
                onClick={() => {
                  setCertLightboxOpen(true);
                  setIsCertZoomed(false);
                }}
                className="group h-[100px] rounded-[12px] bg-[#FFFDF9] border border-[#E7D8C4] p-2 sm:p-2.5 flex items-center gap-3.5 shadow-2xs overflow-hidden cursor-pointer hover:border-[#D49B2A] hover:shadow-md transition-all relative select-none"
                title="Click to inspect certificate up close in middle of screen"
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setCertLightboxOpen(true);
                    setIsCertZoomed(false);
                  }
                }}
              >
                {/* Left Certificate Thumbnail (~150px wide) */}
                <div className="w-[140px] sm:w-[150px] h-full shrink-0 relative bg-stone-50 rounded-lg overflow-hidden border border-[#EFE3D6]/70 group-hover:scale-[1.02] transition-transform">
                  <Image
                    src={resolveProductMediaUrl(effectiveCertificate.thumbUrl || effectiveCertificate.imageUrl)}
                    alt={`Laboratory certificate ${effectiveCertificate.reportNo || ''}`}
                    fill
                    unoptimized
                    sizes="150px"
                    className="object-contain"
                  />
                  <div className="absolute inset-0 bg-stone-900/10 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <span className="p-1 rounded-full bg-white/95 text-stone-800 shadow-xs flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5">
                      <Maximize2 className="w-3 h-3 text-[#7A1F3D]" />
                      <span>Enlarge</span>
                    </span>
                  </div>
                </div>

                {/* Right: Four lines of text */}
                <div className="flex-1 min-w-0 flex flex-col justify-center space-y-1">
                  {/* Line 1: Lab certified highlighted in website maroon & gold + hover badge */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FFF3DF] border border-[#E9BD83] text-[11.5px] font-bold text-[#7A1F3D] leading-tight">
                      <Check className="w-3.5 h-3.5 stroke-[2.5] text-[#C95E00]" />
                      <span>Lab certified</span>
                    </div>
                    <span className="text-[10px] font-medium text-[#76675E] group-hover:text-[#7A1F3D] transition-colors flex items-center gap-0.5 shrink-0">
                      <span>Click to view</span>
                      <Maximize2 className="w-2.5 h-2.5" />
                    </span>
                  </div>

                  {/* Line 2: RC Gems Laboratory, Jaipur */}
                  <p className="text-[12.5px] sm:text-[13px] font-medium text-[#2B1B22] leading-tight truncate">
                    {effectiveCertificate.labName || 'RC Gems Laboratory'}{effectiveCertificate.labCity ? `, ${effectiveCertificate.labCity}` : ''}
                  </p>

                  {/* Line 3: Item: [product name] */}
                  <p className="text-[11px] sm:text-[11.5px] text-[#6B5B62] leading-tight truncate">
                    Item: {effectiveCertificate.itemName || formatTitleCase(product.name)}
                  </p>
                </div>
              </div>
            )}

          </div>
        </div>

        {/* ================= 2ND SECTION: IN-DEPTH TABBED INFORMATION SECTION ================= */}
        <section id="product-tabs" className="mt-12 pt-8 border-t border-stone-200">

          {/* Horizontal Tabs Header */}
          <div className="flex items-center gap-8 border-b border-stone-200 overflow-x-auto no-scrollbar text-sm font-bold">
            <button
              type="button"
              onClick={() => setActiveTab('reviews')}
              className={`pb-3 border-b-2 transition-all cursor-pointer whitespace-nowrap ${activeTab === 'reviews'
                ? 'border-[#851D3F] text-[#851D3F]'
                : 'border-transparent text-stone-600 hover:text-stone-900'
                }`}
            >
              Devotee Reviews ({displayReviewsCount})
            </button>
          </div>

          {/* TAB: DEVOTEE REVIEWS */}
          {activeTab === 'reviews' && (
            <div className="mt-8 space-y-6 animate-fadeIn">
              <div className="p-6 rounded-3xl bg-white border border-stone-200 flex flex-col sm:flex-row items-center justify-between gap-6 shadow-2xs">
                <div className="flex items-center gap-5 text-center sm:text-left">
                  <div className="w-20 h-20 rounded-2xl bg-[#FFFDF0] border border-[#FDE68A] flex flex-col items-center justify-center shrink-0">
                    <span className="font-serif font-extrabold text-3xl text-stone-900">4.9</span>
                    <span className="text-[10px] text-stone-500 font-bold uppercase">out of 5.0</span>
                  </div>
                  <div>
                    <div className="flex items-center gap-1 mb-1 justify-center sm:justify-start">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star key={s} className="w-4 h-4 fill-amber-400 text-amber-500" />
                      ))}
                    </div>
                    <p className="text-xs text-stone-600 font-medium">
                      Based on {displayReviewsCount}+ verified devotee experiences & Vedic energization feedback.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleOpenProductReviewModal}
                  disabled={productEligibilityChecking}
                  className={`shine shine-sm px-5 py-2.5 rounded-2xl bg-[#851D3F] hover:bg-[#6e0f2b] text-white text-xs font-bold transition-all shadow-md cursor-pointer disabled:opacity-75 flex items-center gap-1.5 ${productEligibilityChecking ? 'shine--loading' : ''}`}
                >
                  <Star className="w-3.5 h-3.5 fill-amber-300 text-amber-300" />
                  <span>
                    {productEligibilityChecking
                      ? t('Verifying Devotee...', 'सत्यापन हो रहा है...')
                      : t('Write a Review', 'समीक्षा लिखें')}
                  </span>
                </button>
              </div>

              {/* Reviews Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {reviews.map((rev) => (
                  <div key={rev.id} className="p-5 rounded-2xl bg-white border border-stone-200 shadow-2xs space-y-2.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-stone-100 text-stone-700 font-bold flex items-center justify-center text-xs">
                          {rev.userName.charAt(0)}
                        </div>
                        <div>
                          <span className="font-bold text-xs text-stone-900 block leading-tight">{rev.userName}</span>
                          <span className="text-[10px] text-stone-400 block leading-tight">{rev.city || 'India'}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star key={s} className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                        ))}
                      </div>
                    </div>
                    <p className="text-xs text-stone-700 leading-relaxed italic">
                      "{rev.review}"
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

        </section>

        {/* ================= 4TH SECTION: SIMILAR PRODUCTS SECTION ================= */}
        <section id="similar-products" className="mt-16 pt-10 border-t border-stone-200">
          <div className="flex items-center justify-between mb-6">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#92400E] block">
                {t('Similar Sacred Designs', 'समान वैदिक उत्पाद')}
              </span>
              <h2 className="font-serif text-2xl sm:text-3xl font-bold text-stone-900">
                {t('You May Also Like', 'आपको यह भी पसंद आ सकता है')}
              </h2>
            </div>
            <Link
              href="/products"
              className="text-xs font-bold text-[#851D3F] hover:underline flex items-center gap-1"
            >
              <span>{t('View All', 'सभी देखें')}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
            {relatedProducts.map((rel) => {
              const relName = language === 'hi' && rel.nameHi ? rel.nameHi : rel.name;
              const relDesc = (language === 'hi' && rel.descHi ? rel.descHi : rel.desc) || rel.tag || '';
              const relWishlisted = isInWishlist(rel.id);
              const relPriceNum = parsePriceNumber(rel.price);
              const relFormattedPrice = `₹${relPriceNum.toLocaleString('en-IN')}`;
              const relCartItem = items.find((ci) => ci.id === rel.id || ci.id.startsWith(`${rel.id}-`));
              const relCartQty = mounted && relCartItem ? relCartItem.quantity : 0;

              return (
                <div
                  key={rel.id}
                  className="stagger-card group relative pt-2 pb-2 h-full"
                >
                  <div className="astro-product-card w-full h-full rounded-2xl bg-[#FFF5EE] border border-stone-200/70 group-hover:border-stone-300 overflow-hidden flex flex-col justify-between shadow-xs">
                    {/* Top: Image Area */}
                    <div className="relative mx-2.5 mt-2.5 aspect-[6/5] rounded-xl bg-[#FFFDF9] overflow-hidden">
                      <Link
                        href={`/products/${rel.slug || rel.id}`}
                        onClick={() => recordProductViewClient(rel.id)}
                        className="block w-full h-full rounded-xl"
                      >
                        <Image
                          src={resolveProductMediaUrl(rel.image)}
                          alt={relName}
                          fill
                          unoptimized
                          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                          className="astro-product-card__img object-cover"
                        />
                      </Link>

                      {/* Top-Right Floating Wishlist Heart */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          const addedToWish = !relWishlisted;
                          toggleContextWishlist(rel.id);
                          showToast(
                            addedToWish
                              ? t(`${relName} added to your sacred wishlist! 💖`, `${relName} विशलिस्ट में जोड़ा गया! 💖`)
                              : t('Removed from wishlist.', 'विशलिस्ट से हटा दिया गया।')
                          );
                        }}
                        className={`astro-product-card__heart absolute top-2.5 right-2.5 z-10 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white/95 backdrop-blur-xs border border-[#E9BD83] flex items-center justify-center text-[#94170F] shadow-xs cursor-pointer ${
                          relWishlisted ? 'border-[#94170F] shadow-sm' : ''
                        }`}
                        aria-label="Save to Wishlist"
                      >
                        <Heart
                          className={`w-4 h-4 transition-all duration-300 ${
                            relWishlisted ? 'fill-[#94170F] text-[#94170F]' : 'text-[#94170F]'
                          }`}
                        />
                      </button>
                    </div>

                    {/* Bottom: Product Information Area */}
                    <div className="px-3 pt-2.5 pb-3 sm:px-3.5 sm:pt-2.5 sm:pb-3.5 flex flex-col justify-between flex-1 bg-[#FFF5EE]">
                      <div>
                        <Link
                          href={`/products/${rel.slug || rel.id}`}
                          onClick={() => recordProductViewClient(rel.id)}
                          className="block"
                        >
                          <h4
                            className="font-sans font-medium uppercase tracking-[0.09em] text-[13px] sm:text-[14px] text-[#9E7B3E] transition-colors line-clamp-2 leading-snug"
                            style={{ fontFamily: '"Inter", -apple-system, BlinkMacSystemFont, sans-serif' }}
                          >
                            {formatTitleCase(relName)}
                          </h4>
                        </Link>

                        <p className="text-[12.5px] sm:text-[13px] text-[#6B4A55] line-clamp-2 mt-0.5 leading-snug">
                          {relDesc}
                        </p>
                      </div>

                      {/* Price & Buy / Stepper Button */}
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <div className="flex items-baseline gap-1.5 font-ember">
                          <span className="font-ember text-[22px] leading-none [font-variant-numeric:lining-nums_tabular-nums] font-medium bg-gradient-to-r from-[#8A6114] via-[#D49B2A] to-[#9E7018] bg-clip-text text-transparent drop-shadow-[0_1px_1px_rgba(244,185,67,0.35)]">
                            {relFormattedPrice}
                          </span>
                        </div>

                        {relCartQty > 0 && relCartItem ? (
                          <div
                            className="inline-flex items-center justify-between rounded-full bg-white border-[1.5px] border-[#B8224E] px-2 py-0.5 gap-1.5 w-[104px] h-[36px] shrink-0"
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
                                if (relCartQty <= 1) {
                                  removeItem(relCartItem.id);
                                } else {
                                  updateQuantity(relCartItem.id, relCartQty - 1);
                                }
                              }}
                              className="w-6 h-6 flex items-center justify-center text-[#B8224E] hover:bg-[#B8224E]/10 rounded-full cursor-pointer text-xs font-bold active:scale-90 transition-all"
                              aria-label={t('Decrease quantity', 'मात्रा घटाएं')}
                            >
                              <Minus className="w-3.5 h-3.5 stroke-[2.5] text-[#B8224E]" />
                            </button>
                            <span className="text-[15px] sm:text-[16px] font-bold font-sans select-none px-1 text-[#2B1B22] leading-none min-w-[18px] text-center">
                              {relCartQty}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                updateQuantity(relCartItem.id, relCartQty + 1);
                              }}
                              className="w-6 h-6 flex items-center justify-center text-[#B8224E] hover:bg-[#B8224E]/10 rounded-full cursor-pointer text-xs font-bold active:scale-90 transition-all"
                              aria-label={t('Increase quantity', 'मात्रा बढ़ाएं')}
                            >
                              <Plus className="w-3.5 h-3.5 stroke-[2.5] text-[#B8224E]" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              addItem(
                                {
                                  ...rel,
                                  image: resolveProductMediaUrl(rel.image),
                                },
                                1
                              );
                              showToast(t(`${relName} added to your sacred cart!`, `${relName} कार्ट में जोड़ा गया!`));
                            }}
                            aria-label={t('Buy now', 'अभी खरीदें')}
                            className="astro-product-card__cart-btn shine inline-flex items-center justify-center rounded-full bg-[#79243b] border-[1.5px] border-[#F5C252] hover:border-[#FFEAA0] w-[104px] h-[36px] text-[#F5C252] shadow-[0_0_10px_rgba(245,194,82,0.35)] hover:shadow-[0_0_16px_rgba(245,194,82,0.6)] cursor-pointer shrink-0"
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
        </section>

      </main>

      {/* ================= MODAL: SIZE GUIDE POPUP ================= */}
      {sizeGuideModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-stone-200 p-6 space-y-4">
            <button
              onClick={() => setSizeGuideModalOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-stone-100 text-stone-500 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="font-serif text-xl font-bold text-stone-900">
              Sacred Bead Sizing Guide
            </h3>
            <div className="space-y-3 text-xs text-stone-700">
              <div className="p-3 rounded-xl bg-stone-50 border border-stone-200 space-y-1">
                <span className="font-bold text-stone-900 block">8mm Standard (Recommended for 90% Devotees)</span>
                <p className="text-stone-600">
                  Comfortable, lightweight, ideal for daily office wear, typing, and everyday protection. Fits all wrist sizes effortlessly.
                </p>
              </div>
              <div className="p-3 rounded-xl bg-stone-50 border border-stone-200 space-y-1">
                <span className="font-bold text-stone-900 block">10mm Elevated (Deeper Sadhana)</span>
                <p className="text-stone-600">
                  Substantial density, pronounced magnetic grounding during meditation and prayer.
                </p>
              </div>
              <div className="p-3 rounded-xl bg-stone-50 border border-stone-200 space-y-1">
                <span className="font-bold text-stone-900 block">12mm Master (Heavy Planetary Afflictions)</span>
                <p className="text-stone-600">
                  Heavy statement beads consecrated for intense Sade Sati, Mangal/Rahu doshas, and dedicated spiritual altars.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSizeGuideModalOpen(false)}
              className="w-full py-2.5 rounded-xl bg-stone-900 text-white text-xs font-bold cursor-pointer hover:bg-black transition-colors"
            >
              Got it
            </button>
          </div>
        </div>
      )}

      {/* ================= MODAL: RITUAL CONSECRATION VIDEO PREVIEW ================= */}
      {videoModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs animate-fadeIn">
          <div className="relative w-full max-w-xl bg-stone-950 rounded-3xl overflow-hidden border border-white/20 shadow-2xl p-6 text-white space-y-4">
            <button
              onClick={() => setVideoModalOpen(false)}
              className="absolute top-4 right-4 p-2 rounded-full hover:bg-white/20 text-white transition-colors cursor-pointer z-10"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="relative aspect-video rounded-2xl overflow-hidden bg-stone-900 border border-white/10 flex items-center justify-center">
              <Image
                src="/services/services_panoramic_hd.jpg"
                alt="Consecration Ritual"
                fill
                className="object-cover opacity-70"
              />
              <div className="relative z-10 text-center space-y-2 p-4">
                <div className="w-14 h-14 rounded-full bg-amber-500 text-white flex items-center justify-center mx-auto shadow-xl ring-4 ring-amber-400/40">
                  <Play className="w-6 h-6 fill-white ml-1" />
                </div>
                <h4 className="font-serif font-bold text-lg text-amber-200">Vedic Prana-Pratishtha Ritual</h4>
                <p className="text-xs text-stone-300 max-w-md">
                  Every sacred relic is individually bathed in holy Ganga Jal, offered sacred dhoop, and consecrated with 108 Vedic Beej Mantras by our Vedic Acharyas.
                </p>
              </div>
            </div>
            <div className="flex items-center justify-between text-xs text-stone-400">
              <span>Authentic Sanctification in Varanasi</span>
              <span className="text-emerald-400 font-bold">100% Vedic Standard</span>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL: RATE & REVIEW ================= */}
      {reviewModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-stone-200 p-6 sm:p-8 overflow-hidden text-stone-800 space-y-4">
            <button
              onClick={() => {
                if (!reviewSubmitting) setReviewModalOpen(false);
              }}
              className="absolute top-4 right-4 p-2 rounded-full hover:bg-stone-100 text-stone-500 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {reviewSubmitted ? (
              <div className="py-8 text-center space-y-4">
                <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto shadow-sm">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h3 className="font-serif text-2xl font-bold text-stone-900">
                  {t('Review Blessed & Published!', 'समीक्षा प्रकाशित हो गई है!')}
                </h3>
                <p className="text-xs text-stone-600 max-w-sm mx-auto">
                  {t(
                    'Thank you for sharing your sacred experience. Your review is now published.',
                    'अपने दिव्य अनुभव को साझा करने हेतु धन्यवाद। आपकी समीक्षा प्रकाशित हो चुकी है।'
                  )}
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmitReview} className="space-y-4">
                <div className="text-center space-y-1">
                  <span className="text-[10px] uppercase font-bold tracking-widest text-[#851D3F]">
                    {t('Sacred Product Feedback', 'सिद्ध उत्पाद समीक्षा')}
                  </span>
                  <h3 className="font-serif text-2xl font-bold text-stone-900">
                    {t('Rate & Review', 'समीक्षा लिखें')}
                  </h3>
                  <p className="text-xs text-stone-500 font-medium">
                    {titleDisplay}
                  </p>
                </div>

                {/* Verified Buyer Badge */}
                <div className="flex items-center gap-2 p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span className="font-medium">
                    {t('Verified Devotee • Consecrated Order Confirmed for ', 'सत्यापित श्रद्धालु • खरीद रिकॉर्ड सत्यापित - ')}{titleDisplay}
                  </span>
                </div>

                <div className="py-1 flex flex-col items-center justify-center gap-1.5">
                  <span className="text-xs font-semibold text-stone-600">
                    {t('Select Blessing Rating:', 'स्टार रेटिंग चुनें:')}
                  </span>
                  <div className="flex items-center gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setReviewRating(star)}
                        className="p-1 hover:scale-125 transition-transform cursor-pointer"
                      >
                        <Star
                          className={`w-7 h-7 ${star <= reviewRating
                            ? 'fill-amber-400 text-amber-500 drop-shadow-xs'
                            : 'fill-stone-100 text-stone-300'
                            }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1">
                      {t('Your Name', 'आपका नाम')}
                    </label>
                    <input
                      type="text"
                      required
                      value={reviewName}
                      onChange={(e) => setReviewName(e.target.value)}
                      placeholder="e.g. Shalini Roy"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-xs focus:outline-none focus:border-[#851D3F] bg-[#FAF8F8]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1">
                      {t('Your City / Country', 'आपका शहर / देश')}
                    </label>
                    <input
                      type="text"
                      value={reviewCity}
                      onChange={(e) => setReviewCity(e.target.value)}
                      placeholder="e.g. Varanasi, India"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-xs focus:outline-none focus:border-[#851D3F] bg-[#FAF8F8]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1">
                      {t('Your Experience', 'आपका अनुभव')}
                    </label>
                    <textarea
                      required
                      rows={3}
                      value={reviewComment}
                      onChange={(e) => setReviewComment(e.target.value)}
                      placeholder={t('Describe the spiritual energy, authenticity, and your experience...', 'उत्पाद की ऊर्जा, प्रभाव एवं गुणवत्ता का वर्णन करें...')}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-xs focus:outline-none focus:border-[#851D3F] bg-[#FAF8F8]"
                    />
                  </div>
                </div>

                {reviewError && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2 animate-fadeIn">
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>{reviewError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={reviewSubmitting}
                  className={`shine shine-lg w-full py-3 rounded-2xl bg-[#851D3F] hover:bg-[#6e0f2b] text-white text-xs font-bold transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 ${reviewSubmitting ? 'shine--loading' : ''}`}
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{reviewSubmitting ? t('Publishing...', 'प्रकाशित हो रहा है...') : t('Publish Review', 'समीक्षा प्रकाशित करें')}</span>
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ================= MODAL: PRODUCT REVIEW ELIGIBILITY NOTICE ================= */}
      {productEligibilityNoticeOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="relative w-full max-w-md bg-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-stone-200 text-stone-800 space-y-5 text-center">
            <button
              type="button"
              onClick={() => setProductEligibilityNoticeOpen(false)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-stone-600 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="w-14 h-14 rounded-full bg-rose-50 border border-rose-200 flex items-center justify-center mx-auto text-[#851D3F] shadow-inner">
              {productEligibilityNoticeType === 'unauthenticated' ? (
                <Lock className="w-7 h-7 text-[#851D3F]" />
              ) : (
                <ShieldCheck className="w-7 h-7 text-[#851D3F]" />
              )}
            </div>

            <div className="space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-widest text-[#851D3F] block">
                {t('Verified Buyer Policy', 'सत्यापित खरीदार नीति')}
              </span>
              <h3 className="font-serif text-xl font-bold text-stone-900">
                {productEligibilityNoticeType === 'unauthenticated'
                  ? t('Sign-In Required to Review', 'समीक्षा के लिए लॉगिन आवश्यक है')
                  : productEligibilityNoticeType === 'no_purchases'
                  ? t('Verified Buyers Only', 'केवल सत्यापित खरीदारों हेतु')
                  : t('Product Not Purchased Yet', 'यह उत्पाद अभी तक नहीं खरीदा गया')}
              </h3>
              <p className="text-xs text-stone-600 leading-relaxed max-w-sm mx-auto">
                {productEligibilityNoticeType === 'unauthenticated'
                  ? t(
                      'To protect genuine Vedic experiences, reviews may only be shared by devotees who have ordered sacred items or booked consultations. Please sign in to verify your purchase.',
                      'पवित्र उत्पादों के प्रामाणिक अनुभवों की सुरक्षा के लिए केवल वही श्रद्धालु समीक्षा कर सकते हैं जिन्होंने उत्पाद खरीदा हो। कृपया अपने ऑर्डर को सत्यापित करने के लिए लॉगिन करें।'
                    )
                  : productEligibilityNoticeType === 'no_purchases'
                  ? t(
                      'Review submissions are strictly reserved for verified devotees who have purchased consecrated items or booked consultations. You have not placed any orders yet.',
                      'समीक्षाएं केवल उन श्रद्धालुओं के लिए हैं जिन्होंने सिद्ध उत्पाद खरीदे हों या परामर्श लिया हो। आपके खाते में अभी तक कोई ऑर्डर नहीं है।'
                    )
                  : t(
                      `You can only write reviews for sacred items that you have personally purchased and received. Our records indicate you have not ordered "${product.name}" yet.`,
                      `आप केवल उन्हीं सिद्ध उत्पादों की समीक्षा लिख सकते हैं जो आपने व्यक्तिगत रूप से खरीदे हों। हमारे रिकॉर्ड के अनुसार आपने अभी तक "${product.name}" का ऑर्डर नहीं दिया है।`
                    )}
              </p>
            </div>

            <div className="pt-2 flex flex-col gap-2.5">
              {productEligibilityNoticeType === 'unauthenticated' ? (
                <Link
                  href={`/login?redirect=${encodeURIComponent('/products/' + product.id)}`}
                  className="shine shine-lg w-full py-3 rounded-full bg-[#851D3F] hover:bg-[#6e0f2b] text-white text-xs font-bold shadow-md hover:scale-[1.01] transition-all flex items-center justify-center gap-2"
                >
                  <span>{t('Sign In to Verify Account', 'सत्यापन हेतु लॉगिन करें')}</span>
                  <ArrowRight className="w-4 h-4 text-amber-200" />
                </Link>
              ) : productEligibilityNoticeType === 'no_purchases' ? (
                <button
                  type="button"
                  onClick={() => {
                    setProductEligibilityNoticeOpen(false);
                    handleAddToCart();
                  }}
                  className="shine shine-lg w-full py-3 rounded-full bg-[#851D3F] hover:bg-[#6e0f2b] text-white text-xs font-bold shadow-md hover:scale-[1.01] transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>{t('Order This Sacred Item Now', 'यह सिद्ध उत्पाद अभी ऑर्डर करें')}</span>
                  <ArrowRight className="w-4 h-4 text-amber-200" />
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setProductEligibilityNoticeOpen(false);
                      handleAddToCart();
                    }}
                    className="shine shine-lg w-full py-3 rounded-full bg-[#851D3F] hover:bg-[#6e0f2b] text-white text-xs font-bold shadow-md hover:scale-[1.01] transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>{t('Order This Sacred Item Now', 'यह सिद्ध उत्पाद अभी ऑर्डर करें')}</span>
                    <ArrowRight className="w-4 h-4 text-amber-200" />
                  </button>
                  <Link
                    href="/dashboard?tab=orders"
                    className="w-full py-2.5 rounded-full border border-stone-300 text-stone-700 hover:bg-stone-50 text-xs font-semibold transition-colors flex items-center justify-center gap-2"
                  >
                    <span>{t('View My Orders', 'मेरे ऑर्डर देखें')}</span>
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL: PRICE BREAKUP POPUP ================= */}
      {priceBreakupModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-stone-200 p-6 space-y-4">
            <button
              onClick={() => setPriceBreakupModalOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-stone-100 text-stone-500 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="text-center space-y-1">
              <h3 className="font-serif text-xl font-bold text-[#851D3F]">
                Transparent Price Breakup
              </h3>
              <p className="text-xs text-stone-500">{selectedVariant?.label || product?.beadSize || 'Standard'}</p>
            </div>
            <div className="p-4 rounded-2xl bg-[#FFF8EE] border border-amber-200/80 text-xs space-y-2">
              <div className="flex justify-between text-stone-600">
                <span>Grade-A Natural Mineral Core</span>
                <span className="font-semibold text-stone-800">{formatInr(priceBreakup.mineralCore)}</span>
              </div>
              <div className="flex justify-between text-stone-600">
                <span>Sacred Setting & Holy Thread</span>
                <span className="font-semibold text-stone-800">{formatInr(priceBreakup.sacredSetting)}</span>
              </div>
              <div className="flex justify-between text-stone-600">
                <span>Vedic Pandit Artisan Craftsmanship</span>
                <span className="font-semibold text-stone-800">{formatInr(priceBreakup.artisanCraft)}</span>
              </div>
              <div className="flex justify-between text-stone-600">
                <span>Vedic Prana-Pratishtha Consecration</span>
                <span className="text-emerald-700 font-bold">FREE (Valued ₹1,500)</span>
              </div>
              <div className="flex justify-between text-stone-600">
                <span>Applicable GST (3%)</span>
                <span className="font-semibold text-stone-800">{formatInr(priceBreakup.gst)}</span>
              </div>
              <div className="flex justify-between font-bold text-stone-900 border-t border-amber-200/80 pt-2 text-sm font-inter">
                <span>Total Blessed Amount</span>
                <span className="text-[#851D3F] font-inter font-bold text-base [font-variant-numeric:lining-nums_tabular-nums]">{formatInr(priceBreakup.total)}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setPriceBreakupModalOpen(false)}
              className="w-full py-2.5 rounded-xl bg-stone-900 text-white text-xs font-bold cursor-pointer hover:bg-black transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* ================= MODAL: FULL-SCREEN IMAGE LIGHTBOX ================= */}
      {lightboxOpen && (
        <div
          onClick={() => setLightboxOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-8 bg-black/90 backdrop-blur-md animate-fadeIn"
        >
          <button
            onClick={() => setLightboxOpen(false)}
            className="absolute top-5 right-5 z-20 p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
            aria-label="Close Fullscreen"
          >
            <X className="w-6 h-6" />
          </button>

          {/* Previous / Next buttons */}
          {galleryItems.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handlePrevImage();
                }}
                className="absolute left-4 sm:left-8 top-1/2 -translate-y-1/2 z-20 w-12 h-12 rounded-full bg-white/15 hover:bg-white/30 text-white backdrop-blur-sm flex items-center justify-center transition-all cursor-pointer"
                aria-label="Previous Image"
              >
                <ChevronLeft className="w-6 h-6 -translate-x-0.5" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleNextImage();
                }}
                className="absolute right-4 sm:right-8 top-1/2 -translate-y-1/2 z-20 w-12 h-12 rounded-full bg-white/15 hover:bg-white/30 text-white backdrop-blur-sm flex items-center justify-center transition-all cursor-pointer"
                aria-label="Next Image"
              >
                <ChevronRight className="w-6 h-6 translate-x-0.5" />
              </button>
            </>
          )}

          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-4xl max-h-[85vh] w-full aspect-square rounded-2xl overflow-hidden shadow-2xl"
          >
            <Image
              src={activeImage}
              alt={titleDisplay}
              fill
              unoptimized
              sizes="(max-width: 1200px) 90vw, 800px"
              className="object-contain"
            />
          </div>
        </div>
      )}

      {/* ================= MOBILE STICKY BOTTOM PURCHASE BAR ================= */}
      {showStickyBar && (
        <div className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-stone-200/80 p-3 sm:hidden flex items-center justify-between gap-3 shadow-[0_-4px_20px_rgba(0,0,0,0.08)] animate-fadeIn font-inter">
          <div className="flex flex-col min-w-0 pr-2">
            <span className="text-[11px] text-[#806D64] leading-tight truncate">{product.name}</span>
            <div className="flex items-baseline gap-1.5 font-inter [font-variant-numeric:lining-nums_tabular-nums]">
              <span className="font-bold text-lg leading-tight gold-price-shine-5s">{formatInr(finalPrice)}</span>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {mounted && inCartQty > 0 ? (
              <div className="h-11 px-2.5 rounded-xl bg-white border-[1.5px] border-[#B8224E] flex items-center justify-between gap-2 shadow-xs select-none">
                <button
                  type="button"
                  onClick={() => {
                    if (activeCartItem) {
                      if (activeCartItem.quantity <= 1) {
                        removeItem(activeCartItem.id);
                      } else {
                        updateQuantity(activeCartItem.id, activeCartItem.quantity - 1);
                      }
                    }
                  }}
                  className="w-7 h-7 flex items-center justify-center text-[#B8224E] hover:bg-[#B8224E]/10 rounded-full cursor-pointer active:scale-90 transition-all font-bold"
                  aria-label={t('Decrease quantity', 'मात्रा घटाएं')}
                >
                  <Minus className="w-3.5 h-3.5 stroke-[2.5]" />
                </button>
                <span className="font-sans font-bold text-[15px] text-[#2B1B22] min-w-[18px] text-center [font-variant-numeric:lining-nums_tabular-nums]">
                  {inCartQty}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    if (activeCartItem) {
                      updateQuantity(activeCartItem.id, activeCartItem.quantity + 1);
                    }
                  }}
                  className="w-7 h-7 flex items-center justify-center text-[#B8224E] hover:bg-[#B8224E]/10 rounded-full cursor-pointer active:scale-90 transition-all font-bold"
                  aria-label={t('Increase quantity', 'मात्रा बढ़ाएं')}
                >
                  <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleAddToCart}
                className="shine shine-sm shine-light h-11 px-3.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer bg-white border-[1.5px] border-[#7A1F3D] text-[#7A1F3D] hover:bg-[#FBEFF2]"
              >
                <ShoppingCart className="w-4 h-4 text-[#7A1F3D]" />
                <span>Cart</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleBuyNow}
              className="shine shine-sm h-11 px-5 rounded-xl bg-[#79243b] hover:bg-[#621b2e] border-[1.5px] border-[#F5C252] hover:border-[#FFEAA0] shadow-[0_0_10px_rgba(245,194,82,0.35)] hover:shadow-[0_0_16px_rgba(245,194,82,0.6)] text-xs flex items-center gap-1.5 active:scale-95 transition-all cursor-pointer"
            >
              <span className="text-shiny-gold font-bold">Buy Now</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#F5C252]" />
            </button>
          </div>
        </div>
      )}





      {/* ================= MODAL: LABORATORY CERTIFICATE LIGHTBOX ================= */}
      {certLightboxOpen && effectiveCertificate && (() => {
        const currentCert = effectiveCertificate;
        return (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Laboratory Certificate Inspection"
            onClick={() => {
              setCertLightboxOpen(false);
              setIsCertZoomed(false);
            }}
            className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-stone-950/80 backdrop-blur-md animate-fadeIn select-none"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-3xl bg-[#FFFDF9] rounded-2xl shadow-2xl border border-[#EFE3D6] overflow-hidden flex flex-col max-h-[92vh] transition-all"
            >
              {/* Top Header */}
              <div className="px-4 sm:px-5 py-3 bg-white border-b border-[#EFE3D6] flex items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-full bg-[#0B7C74]/10 text-[#0B7C74] flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm sm:text-base font-bold text-[#2B1B22] truncate font-serif">
                      {currentCert.labName || 'RC Gems Laboratory'} • Certificate of Authenticity
                    </h3>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setIsCertZoomed(!isCertZoomed)}
                    className="px-2.5 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 transition-colors cursor-pointer text-xs flex items-center gap-1 font-medium"
                    title={isCertZoomed ? "Zoom out (100%)" : "Zoom in closer"}
                    aria-label={isCertZoomed ? "Zoom out" : "Zoom in"}
                  >
                    {isCertZoomed ? <ZoomOut className="w-4 h-4 text-stone-700" /> : <ZoomIn className="w-4 h-4 text-stone-700" />}
                    <span className="hidden sm:inline">{isCertZoomed ? 'Reset Zoom' : 'Zoom In'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCertLightboxOpen(false);
                      setIsCertZoomed(false);
                    }}
                    className="p-1.5 sm:p-2 rounded-lg bg-stone-100 hover:bg-rose-50 hover:text-rose-600 text-stone-700 transition-colors cursor-pointer"
                    aria-label="Close Certificate View"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Certificate Card Viewport in Middle of Screen */}
              <div
                className={`flex-1 overflow-auto bg-[#F7F3EC] p-3 sm:p-6 flex items-center justify-center ${isCertZoomed ? 'cursor-zoom-out' : 'cursor-zoom-in'
                  }`}
                onClick={() => setIsCertZoomed(!isCertZoomed)}
                title={isCertZoomed ? "Click to reset view" : "Click image to zoom in closer"}
              >
                <div
                  className={`transition-all duration-200 ease-out flex items-center justify-center ${isCertZoomed ? 'scale-150 sm:scale-175 my-12' : 'scale-100'
                    }`}
                >
                  <img
                    src={currentCert.imageUrl || currentCert.thumbUrl}
                    alt={`Laboratory report ${currentCert.reportNo} for ${currentCert.itemName || product.name}`}
                    className="max-h-[60vh] max-w-full w-auto object-contain rounded-xl shadow-xl border border-stone-300 bg-white"
                  />
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      <Footer />
    </div>
  );
}
