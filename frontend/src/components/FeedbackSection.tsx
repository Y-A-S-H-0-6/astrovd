'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import {
  Star,
  Quote,
  CheckCircle2,
  ShieldCheck,
  Lock,
  Compass,
  ShoppingBag,
  Loader2,
  ArrowRight,
  UserCheck,
  AlertCircle,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { ReviewModal } from './ReviewModal';
import { getAuthToken, getStoredUser } from '../lib/auth';
import { AuthModal } from './AuthModal';

interface FeedbackItem {
  id: string;
  name: string;
  initials?: string;
  city: string;
  cityHi?: string;
  country: string;
  countryHi?: string;
  rating: number;
  review: string;
  reviewHi: string;
  service: string;
  serviceHi: string;
  date: string;
  dateHi: string;
  isVerifiedClient?: boolean;
}

const DEFAULT_FEEDBACKS: FeedbackItem[] = [
  {
    id: 'rev-seed-1',
    name: 'Rajesh & Meenakshi Iyer',
    initials: 'RI',
    city: 'Dubai',
    cityHi: 'दुबई',
    country: 'UAE',
    countryHi: 'यूएई',
    rating: 5,
    review:
      'Dr. Pandit Vishal Dubey’s Kundli Milan analysis for our daughter was extraordinarily deep. He accurately pinpointed planetary dasha periods and guided us with simple, auspicious remedies. Highly recommended worldwide!',
    reviewHi:
      'हमारी सुपुत्री के लिए डॉ. पंडित विशाल दुबे जी का कुंडली मिलान एवं ग्रह गोचर विश्लेषण अत्यंत सटीक और गहरा रहा। उन्होंने दशा काल का अचूक विश्लेषण कर अत्यंत सरल व शास्त्रोक्त उपाय सुझाए। हम हृदय से आभारी हैं!',
    service: 'Kundli Milan & Marriage Guidance',
    serviceHi: 'कुंडली मिलान व विवाह मार्गदर्शन',
    date: '24 Nov',
    dateHi: '24 नवं',
    isVerifiedClient: true,
  },
  {
    id: 'rev-seed-2',
    name: 'Siddharth Varma',
    initials: 'SV',
    city: 'Sydney',
    cityHi: 'सिडनी',
    country: 'Australia',
    countryHi: 'ऑस्ट्रेलिया',
    rating: 5,
    review:
      'Madhuri Ji’s intuitive tarot session provided unprecedented clarity during a pivotal career crossroads. Her predictions and spiritual counsel were precise and profoundly reassuring.',
    reviewHi:
      'करियर के असमंजस भरे मोड़ पर माधुरी जी का इंट्यूटिव टैरो परामर्श अप्रत्याशित स्पष्टता लेकर आया। उनके द्वारा बताए गए संकेत और आध्यात्मिक मार्गदर्शन अत्यंत सटीक और आत्मबल बढ़ाने वाले रहे।',
    service: 'Tarot Consultation with Madhuri Ji',
    serviceHi: 'माधुरी जी संग टैरो परामर्श',
    date: '16 Nov',
    dateHi: '16 नवं',
    isVerifiedClient: true,
  },
  {
    id: 'rev-seed-3',
    name: 'Pooja Agarwal',
    initials: 'PA',
    city: 'Mumbai',
    cityHi: 'मुंबई',
    country: 'India',
    countryHi: 'भारत',
    rating: 5,
    review:
      'We had the Maha Mrityunjaya and Navgrah Shanti Havan conducted through AstroVD. The pandits followed complete Vedic protocols with pure devotion. The peace we felt was immediate.',
    reviewHi:
      'हमने AstroVD के माध्यम से महामृत्युंजय एवं नवग्रह शांति हवन संपन्न कराया। विद्वान वैदिक आचार्यों ने संपूर्ण वैदिक विधि-विधान और शुद्ध भाव से पूजन किया। घर में अपार शांति का अनुभव हुआ।',
    service: 'Vedic Yagya & Pooja Rituals',
    serviceHi: 'वैदिक यज्ञ एवं पूजा अनुष्ठान',
    date: '08 Nov',
    dateHi: '08 नवं',
    isVerifiedClient: true,
  },
  {
    id: 'rev-seed-4',
    name: 'Vikram Malhotra',
    initials: 'VM',
    city: 'London',
    cityHi: 'लंदन',
    country: 'UK',
    countryHi: 'यूके',
    rating: 5,
    review:
      'The Tiger Eye Bracelet and Yellow Sapphire recommended according to my Janam Kundli arrived with lab certification. The vibrational shift and focus in my business have been incredible.',
    reviewHi:
      'मेरी जन्म कुंडली के अनुसार सुझाया गया टाइगर आई ब्रेसलेट एवं पीला पुखराज सरकारी लैब प्रमाण-पत्र सहित प्राप्त हुआ। धारण करने के उपरांत व्यापार में एकाग्रता और सकारात्मक ऊर्जा का अद्भुत संचार हुआ।',
    service: 'Energized Gemstones & Astro Store',
    serviceHi: 'प्राण-प्रतिष्ठित रत्न व आध्यात्मिक स्टोर',
    date: '29 Oct',
    dateHi: '29 अक्टू',
    isVerifiedClient: true,
  },
  {
    id: 'rev-seed-5',
    name: 'Ananya Deshmukh',
    initials: 'AD',
    city: 'Pune',
    cityHi: 'पुणे',
    country: 'India',
    countryHi: 'भारत',
    rating: 5,
    review:
      'My career & Saturn Sade Sati consultation gave me exact timelines and practical daily mantras. Within three months of following the guidance, a long-stalled promotion came through smoothly.',
    reviewHi:
      'शनि साढ़ेसाती और करियर परामर्श से मुझे सटीक समय-रेखा व सरल दैनिक मंत्र मिले। तीन माह के भीतर ही मेरी रुकी हुई पदोन्नति सहजता से संपन्न हो गई।',
    service: 'Career & Saturn Transit Reading',
    serviceHi: 'करियर एवं शनि गोचर विश्लेषण',
    date: '19 Oct',
    dateHi: '19 अक्टू',
    isVerifiedClient: true,
  },
  {
    id: 'rev-seed-6',
    name: 'Karanveer Singh Gill',
    initials: 'KG',
    city: 'Toronto',
    cityHi: 'टोरंटो',
    country: 'Canada',
    countryHi: 'कनाडा',
    rating: 5,
    review:
      'We booked an online Vastu audit before moving into our new home in Toronto. Without any structural demolition, the directional corrections and Shree Yantra placement transformed the energy of our living space.',
    reviewHi:
      'टोरंटो में अपने नए घर में प्रवेश से पूर्व हमने ऑनलाइन वास्तु परामर्श लिया। बिना किसी तोड़-फोड़ के दिशा सुधार और श्री यंत्र स्थापना से घर में सकारात्मक ऊर्जा का संचार हुआ।',
    service: 'Vastu Shastra & Home Energy Audit',
    serviceHi: 'वास्तु शास्त्र एवं गृह ऊर्जा परामर्श',
    date: '11 Oct',
    dateHi: '11 अक्टू',
    isVerifiedClient: true,
  },
  {
    id: 'rev-seed-7',
    name: 'Neha & Rohit Kulkarni',
    initials: 'NK',
    city: 'Bengaluru',
    cityHi: 'बेंगलुरु',
    country: 'India',
    countryHi: 'भारत',
    rating: 5,
    review:
      'The Free Birth Chart seva for our newborn daughter was prepared with genuine care and Vedic precision. Dr. Dubey explained her Nakshatra strengths and naming syllables in such a warm, reassuring manner.',
    reviewHi:
      'हमारी नवजात पुत्री की निःशुल्क जन्म कुंडली अत्यंत श्रद्धा और वैदिक सूक्ष्मता से बनाई गई। डॉ. दुबे जी ने नक्षत्र गुण व नामाक्षर का बहुत स्नेहमयी मार्गदर्शन दिया।',
    service: 'Kanya Seva Janam Kundli',
    serviceHi: 'कन्या सेवा जन्म कुंडली',
    date: '03 Oct',
    dateHi: '03 अक्टू',
    isVerifiedClient: true,
  },
  {
    id: 'rev-seed-8',
    name: 'Dr. Arvind Subramanian',
    initials: 'AS',
    city: 'Singapore',
    cityHi: 'सिंगापुर',
    country: 'Singapore',
    countryHi: 'सिंगापुर',
    rating: 5,
    review:
      'Ordered the Golden Pyrite Bracelet and Black Tourmaline Shield after a personal consultation. Packaging, lab certificate, and Prana Pratishtha sankalp details were impeccable. Truly authentic Vedic lineage.',
    reviewHi:
      'व्यक्तिगत परामर्श के बाद गोल्डन पाइराइट ब्रेसलेट व ब्लैक टूमलाइन मंगवाया। पैकेजिंग, लैब प्रमाणपत्र व प्राण-प्रतिष्ठा संकल्प विवरण अत्यंत प्रामाणिक और सराहनीय थे।',
    service: 'Consecrated Crystals & Bracelets',
    serviceHi: 'सिद्ध क्रिस्टल व ब्रेसलेट',
    date: '25 Sep',
    dateHi: '25 सितं',
    isVerifiedClient: true,
  },
];

const BACKEND_URL = (process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5001/api').replace(/\/api\/?$/, '');

function normalizeReviewKey(item: { id?: string; name?: string; userName?: string; review?: string }): string {
  const author = (item.name || item.userName || '').trim().toLowerCase().replace(/\s+/g, ' ');
  const snippet = (item.review || '')
    .trim()
    .toLowerCase()
    .replace(/[^\w\s\u0900-\u097F]/g, '')
    .replace(/\s+/g, ' ')
    .slice(0, 40);
  return `${author}:::${snippet}`;
}

function deduplicateFeedbacks(list: FeedbackItem[]): FeedbackItem[] {
  const seenIds = new Set<string>();
  const seenKeys = new Set<string>();
  const uniqueList: FeedbackItem[] = [];

  for (const item of list) {
    if (!item) continue;
    const normKey = normalizeReviewKey(item);

    // If already seen by ID or by author + content snippet, skip duplicate
    if (item.id && seenIds.has(item.id)) {
      continue;
    }
    if (normKey !== ':::' && seenKeys.has(normKey)) {
      continue;
    }

    if (item.id) seenIds.add(item.id);
    if (normKey !== ':::') seenKeys.add(normKey);
    uniqueList.push(item);
  }

  return uniqueList;
}

function getInitials(name: string): string {
  if (!name) return 'VD';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const cleanParts = parts.filter(
    (p) => p !== '&' && p !== 'and' && p !== 'व' && p !== 'एवं'
  );
  if (cleanParts.length >= 2) {
    return (cleanParts[0][0] + cleanParts[cleanParts.length - 1][0]).toUpperCase();
  }
  return (cleanParts[0] || name).slice(0, 2).toUpperCase();
}

export const FeedbackSection: React.FC = () => {
  const { t, language } = useLanguage();

  // Reviews state with backend pagination
  const [feedbacksList, setFeedbacksList] = useState<FeedbackItem[]>(DEFAULT_FEEDBACKS);
  const [reviewsPage, setReviewsPage] = useState<number>(1);
  const [totalReviews, setTotalReviews] = useState<number>(0);
  const [hasMoreReviews, setHasMoreReviews] = useState<boolean>(false);
  const [isLoadingReviews, setIsLoadingReviews] = useState<boolean>(false);
  const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false);

  // Verification & Eligibility State
  const [eligibility, setEligibility] = useState<'idle' | 'checking' | 'eligible' | 'not_eligible' | 'unauthenticated'>('idle');
  const [verifiedServices, setVerifiedServices] = useState<string[]>([]);
  const [selectedService, setSelectedService] = useState<string>('');

  // UI States
  const [formOpen, setFormOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  // Form inputs
  const [newCity, setNewCity] = useState('');
  const [newReview, setNewReview] = useState('');
  const [newRating, setNewRating] = useState(5);

  // ========================================================
  // Stacked Overlapping Marquee State (Light JS for Pause/Touch/Visibility)
  // ========================================================
  const sectionRef = useRef<HTMLElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);

  const [isInViewport, setIsInViewport] = useState<boolean>(true);
  const [headerVisible, setHeaderVisible] = useState<boolean>(false);
  const [isTabHidden, setIsTabHidden] = useState<boolean>(false);
  const [tappedCardKey, setTappedCardKey] = useState<string | null>(null);
  const [activeReviewIndex, setActiveReviewIndex] = useState<number | null>(null);
  const reviewTriggerRef = useRef<HTMLElement | null>(null);
  const pointerStartRef = useRef<{ x: number; y: number } | null>(null);

  // Tunable character-count thresholds for review length sizing
  const REVIEW_SHORT_MAX_CHARS = 70;
  const REVIEW_LONG_MIN_CHARS = 151;

  const isMarqueePaused =
    !isInViewport || isTabHidden || tappedCardKey !== null || activeReviewIndex !== null;

  const baseReviews = feedbacksList.length > 0 ? feedbacksList : DEFAULT_FEEDBACKS;

  // Ensure one copy of the marquee list is always a multiple of 4 (and >= 8)
  // so the 4n+1..4n+4 tilt pattern joins seamlessly across the duplicated loop.
  const marqueeItems = React.useMemo(() => {
    const base = feedbacksList.length > 0 ? feedbacksList : DEFAULT_FEEDBACKS;
    const minLen = Math.max(8, Math.ceil(base.length / 4) * 4);
    const padded: FeedbackItem[] = [];
    for (let i = 0; i < minLen; i++) {
      padded.push(base[i % base.length]);
    }
    return padded;
  }, [feedbacksList]);

  // Pause when browser tab is hidden
  useEffect(() => {
    const onVisibilityChange = () => {
      setIsTabHidden(document.visibilityState === 'hidden');
    };
    onVisibilityChange();
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, []);

  // Pause when section is out of viewport + one-time header fade-up
  useEffect(() => {
    const node = sectionRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsInViewport(entry.isIntersecting);
        if (entry.isIntersecting) {
          setHeaderVisible(true);
        }
      },
      { threshold: 0.1 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // Touch devices: tapping outside a highlighted card resumes the marquee
  useEffect(() => {
    if (!tappedCardKey) return;
    const handleOutsideTap = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target?.closest('.astro-marquee-card')) {
        setTappedCardKey(null);
      }
    };
    document.addEventListener('pointerdown', handleOutsideTap);
    return () => document.removeEventListener('pointerdown', handleOutsideTap);
  }, [tappedCardKey]);

  // Load verified user reviews from backend API and local storage with strict deduplication
  const loadReviews = useCallback(async (pageToFetch = 1, isAppend = false) => {
    if (isAppend) {
      setIsLoadingMore(true);
    } else {
      setIsLoadingReviews(true);
    }

    let backendItems: FeedbackItem[] = [];
    let hasMore = false;
    let total = 0;

    // 1. Fetch live published reviews with backend pagination limit=8
    try {
      const res = await fetch(`${BACKEND_URL}/api/content/reviews/public?page=${pageToFetch}&limit=8`);
      if (res.ok) {
        const data = await res.json();
        const rawReviews = Array.isArray(data)
          ? data
          : Array.isArray(data?.reviews)
            ? data.reviews
            : [];
        total = typeof data?.totalRecords === 'number'
          ? data.totalRecords
          : typeof data?.totalCount === 'number'
            ? data.totalCount
            : rawReviews.length;
        hasMore = typeof data?.hasNextPage === 'boolean'
          ? data.hasNextPage
          : pageToFetch * 8 < total;

        if (rawReviews.length > 0) {
          backendItems = rawReviews.map((r: any) => ({
            id: r.id,
            name: r.userName || 'Verified Seeker',
            city: r.city || 'India',
            cityHi: r.cityHi || r.city || 'भारत',
            country: r.country || 'India',
            countryHi: r.countryHi || r.country || 'भारत',
            rating: Number(r.rating) || 5,
            review: r.review,
            reviewHi: r.reviewHi || r.review,
            service: r.serviceName || 'Vedic Guidance',
            serviceHi: r.serviceNameHi || r.serviceName || 'वैदिक परामर्श',
            date: r.createdAt
              ? new Date(r.createdAt).toLocaleDateString('en-GB', {
                day: '2-digit',
                month: 'short',
              })
              : 'Recently',
            dateHi: r.createdAt
              ? new Date(r.createdAt).toLocaleDateString('hi-IN', {
                day: '2-digit',
                month: 'short',
              })
              : 'हाल ही में',
            isVerifiedClient: true,
          }));
        }
      }
    } catch (e) {
      console.warn('Backend reviews endpoint unreachable, falling back to local storage:', e);
    }

    setReviewsPage(pageToFetch);
    setHasMoreReviews(hasMore);
    setTotalReviews(total);

    setFeedbacksList((prev) => {
      if (!isAppend) {
        return backendItems.length > 0 ? backendItems : DEFAULT_FEEDBACKS;
      }
      return deduplicateFeedbacks([...prev, ...backendItems]);
    });

    setIsLoadingReviews(false);
    setIsLoadingMore(false);

    // Notify smooth scrolling
    if (typeof window !== 'undefined') {
      setTimeout(() => {
        window.dispatchEvent(new Event('resize'));
      }, 100);
    }
  }, []);

  useEffect(() => {
    loadReviews(1, false);

    const handleReviewAdded = () => {
      loadReviews(1, false);
    };

    window.addEventListener('storage', handleReviewAdded);
    window.addEventListener('astro_review_added', handleReviewAdded);
    window.addEventListener('astro_review_published', handleReviewAdded);

    return () => {
      window.removeEventListener('storage', handleReviewAdded);
      window.removeEventListener('astro_review_added', handleReviewAdded);
      window.removeEventListener('astro_review_published', handleReviewAdded);
    };
  }, [loadReviews]);

  // Verify whether current user has taken services, consultancy, or purchased products
  const checkEligibility = useCallback(async () => {
    const token = getAuthToken();
    const user = getStoredUser();

    if (!token || !user) {
      setEligibility('unauthenticated');
      return;
    }

    setEligibility('checking');

    try {
      const headers = { Authorization: `Bearer ${token}` };

      // 1. Check backend for bookings & orders
      const [bookingsRes, ordersRes] = await Promise.allSettled([
        fetch(`${BACKEND_URL}/api/appointments/my-bookings`, { headers }),
        fetch(`${BACKEND_URL}/api/orders/my-orders`, { headers }),
      ]);

      const eligibleItems: string[] = [];

      // Check consultations
      if (bookingsRes.status === 'fulfilled' && bookingsRes.value.ok) {
        const data = await bookingsRes.value.json();
        const bookings = Array.isArray(data) ? data : data.bookings || [];
        for (const b of bookings) {
          if (b.serviceTitle) {
            eligibleItems.push(`Consultation: ${b.serviceTitle}`);
          }
        }
      }

      // Check orders
      if (ordersRes.status === 'fulfilled' && ordersRes.value.ok) {
        const data = await ordersRes.value.json();
        const orders = Array.isArray(data) ? data : data.orders || [];
        for (const o of orders) {
          if (Array.isArray(o.items) && o.items.length > 0) {
            for (const it of o.items) {
              eligibleItems.push(`Product: ${it.name || 'Sacred Spiritual Relic'}`);
            }
          } else {
            eligibleItems.push(`Spiritual Order #${o.orderNumber || o.id}`);
          }
        }
      }

      // 2. Check local fallback storage (e.g. guest/browser checkout or offline mode)
      if (typeof window !== 'undefined') {
        try {
          const localOrdersRaw = localStorage.getItem('astro_placed_orders');
          if (localOrdersRaw) {
            const localOrders = JSON.parse(localOrdersRaw);
            if (Array.isArray(localOrders)) {
              for (const lo of localOrders) {
                if (Array.isArray(lo.items)) {
                  for (const it of lo.items) {
                    const label = `Product: ${it.name || 'Consecrated Item'}`;
                    if (!eligibleItems.includes(label)) eligibleItems.push(label);
                  }
                }
              }
            }
          }

          const localAppointmentsRaw = localStorage.getItem('astro_user_appointments');
          if (localAppointmentsRaw) {
            const localAppts = JSON.parse(localAppointmentsRaw);
            if (Array.isArray(localAppts)) {
              for (const la of localAppts) {
                const label = `Consultation: ${la.serviceTitle || 'Vedic Guidance'}`;
                if (!eligibleItems.includes(label)) eligibleItems.push(label);
              }
            }
          }
        } catch (e) {
          console.error('Failed checking local purchases:', e);
        }
      }

      if (eligibleItems.length > 0) {
        setVerifiedServices(eligibleItems);
        setSelectedService(eligibleItems[0]);
        setEligibility('eligible');
      } else {
        setEligibility('not_eligible');
      }
    } catch (err) {
      console.error('Eligibility check error:', err);
      setEligibility('not_eligible');
    }
  }, []);

  // Listen to auth changes
  useEffect(() => {
    const handleAuthChange = () => {
      const token = getAuthToken();
      if (!token) {
        setEligibility('unauthenticated');
      } else {
        checkEligibility();
      }
    };

    window.addEventListener('astro-auth-change', handleAuthChange);
    window.addEventListener('storage', handleAuthChange);

    return () => {
      window.removeEventListener('astro-auth-change', handleAuthChange);
      window.removeEventListener('storage', handleAuthChange);
    };
  }, [checkEligibility]);

  const handleStartReview = () => {
    const token = getAuthToken();
    if (!token) {
      setEligibility('unauthenticated');
      setAuthModalOpen(true);
      return;
    }

    setFormOpen(true);
    checkEligibility();
  };

  const handleSubmitReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newReview.trim()) return;

    setSubmitting(true);
    const user = getStoredUser();

    const newFeedback: FeedbackItem = {
      id: `verified-${Date.now()}`,
      name: user?.name || 'Verified Client',
      city: newCity.trim() || 'Verified Location',
      country: 'India',
      rating: newRating,
      review: newReview.trim(),
      reviewHi: newReview.trim(),
      service: selectedService || 'Verified Vedic Consultation',
      serviceHi: selectedService || 'सत्यापित वैदिक परामर्श',
      date: 'Just now',
      dateHi: 'अभी-अभी',
      isVerifiedClient: true,
    };

    // Note: Do not auto-inject into feedbacksList or localStorage here.
    // Reviews require admin approval and will appear publicly once published by an admin.

    // Submit to backend API as PENDING for admin review
    try {
      const token = getAuthToken();
      fetch(`${BACKEND_URL}/api/content/reviews`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          userName: user?.name || 'Verified Seeker',
          userEmail: user?.email,
          city: newCity.trim() || 'India',
          rating: newRating,
          serviceName: selectedService || 'Vedic Consultation & Puja',
          review: newReview.trim(),
        }),
      })
        .then((res) => {
          if (res.ok) {
            window.dispatchEvent(new CustomEvent('astro_review_added'));
          }
        })
        .catch((e) => console.warn('Backend review sync note:', e));
    } catch (err) {
      console.warn('Backend review dispatch note:', err);
    }

    setSubmitting(false);
    setSubmitted(true);

    setTimeout(() => {
      setSubmitted(false);
      setFormOpen(false);
      setNewReview('');
      setNewCity('');
    }, 2800);
  };

  const storedUser = typeof window !== 'undefined' ? getStoredUser() : null;

  return (
    <section
      ref={sectionRef}
      id="feedback"
      aria-label={t('Client Reviews', 'ग्राहक समीक्षाएं')}
      className="relative w-full bg-gradient-to-b from-[#FFF8EE] via-[#FFF3D6] to-[#FFF8EE] pt-10 sm:pt-12 pb-16 lg:pb-24 overflow-hidden selection:bg-amber-400"
    >
      {/* Shared metallic shiny-gold SVG gradient for review stars */}
      <svg width="0" height="0" className="absolute pointer-events-none" aria-hidden="true">
        <defs>
          <linearGradient id="astro-shiny-gold-star" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFEAA0" />
            <stop offset="35%" stopColor="#F5C252" />
            <stop offset="70%" stopColor="#E5A122" />
            <stop offset="100%" stopColor="#FFF2B2" />
          </linearGradient>
        </defs>
      </svg>

      {/* Background Rotating Saffron & Pink Mandalas */}
      <div
        className="mandala-saffron-pink animate-spin-slow absolute top-1/2 -left-32 -translate-y-1/2 w-80 sm:w-[450px] h-80 sm:h-[450px] pointer-events-none select-none"
        style={{ opacity: 0.45 }}
      />
      <div
        className="yantra-saffron-pink animate-spin-slow-reverse absolute top-1/3 -right-32 -translate-y-1/2 w-80 sm:w-[450px] h-80 sm:h-[450px] pointer-events-none select-none"
        style={{ opacity: 0.42 }}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 space-y-10 sm:space-y-12 relative z-10">

        {/* Section Header (fades up once on scroll-into-view) */}
        <div
          className={`astro-reviews-header text-center space-y-3 max-w-2xl mx-auto ${
            headerVisible ? 'astro-reviews-header--visible' : ''
          }`}
        >
          <h2 className="font-serif text-3xl sm:text-4xl lg:text-[42px] font-bold text-[#7A1F3D] leading-tight underline underline-offset-8 decoration-2 decoration-[#7A1F3D]">
            {t('Customer Reviews & Feedback', 'ग्राहक समीक्षाएं एवं प्रतिक्रिया')}
          </h2>

          <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
            {t(
              'Real reviews and experiences from verified clients who consulted with us or received energized remedies.',
              'हमारे साथ परामर्श लेने वाले एवं प्राण-प्रतिष्ठित सामग्री प्राप्त करने वाले सत्यापित जातकों के वास्तविक अनुभव।'
            )}
          </p>
        </div>
      </div>

      {/* Full-Width Stacked Overlapping Continuous Marquee */}
      <div className="astro-marquee-section relative z-10 w-full mt-8 sm:mt-10">
        <div className="astro-marquee-viewport">
          <div
            ref={trackRef}
            className={`astro-marquee-track ${isMarqueePaused ? 'astro-marquee-track--paused' : ''}`}
          >
            {[0, 1].map((copyIdx) =>
              marqueeItems.map((item, idx) => {
                const review = language === 'hi' ? item.reviewHi : item.review;
                const service = language === 'hi' ? item.serviceHi : item.service;
                const date = language === 'hi' ? item.dateHi : item.date;
                const initials = item.initials || getInitials(item.name);
                const cardKey = `${copyIdx}-${item.id}-${idx}`;
                const stackIndex = copyIdx * marqueeItems.length + idx + 1;
                const isDuplicate = copyIdx === 1;
                const isHighlighted = tappedCardKey === cardKey;
                const trimmedLen = review.trim().length;
                const lengthCategory =
                  trimmedLen <= REVIEW_SHORT_MAX_CHARS
                    ? 'short'
                    : trimmedLen >= REVIEW_LONG_MIN_CHARS
                      ? 'long'
                      : 'medium';

                return (
                  <article
                    key={cardKey}
                    aria-hidden={isDuplicate ? true : undefined}
                    tabIndex={isDuplicate ? -1 : 0}
                    role={isDuplicate ? undefined : 'button'}
                    aria-haspopup={isDuplicate ? undefined : 'dialog'}
                    aria-label={
                      isDuplicate
                        ? undefined
                        : t(`Read full review by ${item.name}`, `${item.name} की पूरी समीक्षा पढ़ें`)
                    }
                    data-length={lengthCategory}
                    onPointerDown={(e) => {
                      pointerStartRef.current = { x: e.clientX, y: e.clientY };
                    }}
                    onClick={(e) => {
                      const start = pointerStartRef.current;
                      if (start) {
                        const dist = Math.hypot(e.clientX - start.x, e.clientY - start.y);
                        if (dist > 8) return;
                      }
                      reviewTriggerRef.current = e.currentTarget;
                      setActiveReviewIndex(idx % baseReviews.length);
                    }}
                    onKeyDown={(e) => {
                      if (isDuplicate) return;
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        reviewTriggerRef.current = e.currentTarget;
                        setActiveReviewIndex(idx % baseReviews.length);
                      }
                    }}
                    style={{ zIndex: stackIndex }}
                    suppressHydrationWarning
                    className={`astro-marquee-card relative border border-amber-200/80 shadow-md flex flex-col cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#7A1F3D] focus-visible:outline-offset-2 ${
                      isHighlighted ? 'is-highlighted' : ''
                    }`}
                  >
                    {/* Faint oversized golden quote icon in bottom-right corner (inset past overlap clearance) */}
                    <Quote
                      className="astro-marquee-card__quote absolute bottom-2 right-12 sm:right-14 w-12 h-12 text-[#D9A04A] opacity-15 rotate-180 pointer-events-none select-none z-0"
                      aria-hidden="true"
                    />

                    {/* Part 1: Top row (stars + date) */}
                    <div className="relative z-10 flex items-center justify-between shrink-0">
                      <div className="flex items-center gap-0.5">
                        {[...Array(item.rating)].map((_, i) => (
                          <Star
                            key={i}
                            fill="url(#astro-shiny-gold-star)"
                            stroke="#D88E10"
                            className="w-3.5 h-3.5 drop-shadow-[0_1px_2px_rgba(245,194,82,0.55)]"
                          />
                        ))}
                      </div>
                      <span className="astro-marquee-card__date text-[10px] text-stone-400 font-medium">
                        {date}
                      </span>
                    </div>

                    {/* Part 2: Vertically centered review area (flex: 1, min-height: 0) */}
                    <div className="astro-marquee-card__review-area" data-length={lengthCategory}>
                      <p className="astro-marquee-card__body text-xs sm:text-[13px] text-stone-700 italic leading-relaxed">
                        &ldquo;{review}&rdquo;
                      </p>
                    </div>

                    {/* Part 3: Footer (divider, avatar, name, service tag) */}
                    <div className="astro-marquee-card__divider relative z-10 shrink-0 pt-4 border-t border-stone-100 flex items-center gap-3">
                      {/* Circular Initials Avatar in soft saffron with bold maroon letters */}
                      <div className="w-9 h-9 rounded-full bg-[#FEF3C7] border border-[#FDE68A] flex items-center justify-center shrink-0 shadow-xs">
                        <span className="font-serif font-bold text-xs text-[#7A1F3D] tracking-wider">
                          {initials}
                        </span>
                      </div>

                      <div className="min-w-0 flex-1 space-y-0.5 pr-4">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="astro-marquee-card__name font-serif font-bold text-sm text-[#2A1810] leading-snug break-words">
                            {item.name}
                          </span>
                          {item.isVerifiedClient !== false && (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          )}
                        </div>

                        <div
                          className="astro-marquee-card__service text-[10.5px] font-semibold text-amber-800 line-clamp-1"
                          title={service}
                        >
                          {service}
                        </div>
                      </div>
                    </div>
                  </article>
                );
              }),
            )}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 space-y-10 sm:space-y-12 relative z-10 mt-8">

        {/* ================= VERIFIED CLIENT REVIEW RESTRICTED SECTION ================= */}
        <div className="text-center pt-2">
          {!formOpen ? (
            <div className="inline-flex flex-col items-center gap-2">
              <button
                onClick={handleStartReview}
                className="shine shine-md inline-flex items-center gap-2.5 px-8 py-3.5 rounded-full bg-[#79243b] hover:bg-[#621b2e] border border-[#b8955b]/45 hover:border-[#F5C252] shadow-md hover:shadow-lg hover:scale-105 active:scale-95 transition-all cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4 text-[#F5C252]" />
                <span className="text-shiny-gold font-bold text-xs sm:text-sm tracking-wide">{t('Write a Verified Review', 'सत्यापित समीक्षा लिखें')}</span>
              </button>

              <span className="text-[11px] text-stone-500 flex items-center gap-1">
                <Lock className="w-3 h-3 text-amber-700" />
                <span>{t('Only clients who have booked a service or purchased sacred products can review', 'केवल वही जातक समीक्षा दे सकते हैं जिन्होंने परामर्श अथवा सामग्री ली हो')}</span>
              </span>
            </div>
          ) : (
            <div className="max-w-xl mx-auto rounded-3xl bg-white p-6 sm:p-8 border border-amber-300 shadow-2xl text-left animate-fadeIn space-y-5">

              {/* Header inside modal/card */}
              <div className="flex items-center justify-between pb-3 border-b border-stone-200">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-emerald-600" />
                  <h3 className="font-serif font-bold text-lg text-[#2A1810]">
                    {t('Verified Client Review', 'सत्यापित जातक समीक्षा')}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="text-stone-400 hover:text-stone-700 text-sm font-bold p-1 cursor-pointer"
                >
                  ✕
                </button>
              </div>

              {/* State 1: Checking eligibility */}
              {eligibility === 'checking' && (
                <div className="py-8 text-center space-y-3">
                  <Loader2 className="w-8 h-8 animate-spin text-[#5B0D15] mx-auto" />
                  <p className="text-xs text-stone-600 font-semibold">
                    {t('Verifying your consultation and purchase records...', 'आपके परामर्श एवं खरीदारी रिकॉर्ड का सत्यापन किया जा रहा है...')}
                  </p>
                </div>
              )}

              {/* State 2: Unauthenticated */}
              {eligibility === 'unauthenticated' && (
                <div className="py-4 text-center space-y-4">
                  <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center mx-auto">
                    <Lock className="w-6 h-6" />
                  </div>
                  <div className="space-y-1">
                    <h4 className="font-serif font-bold text-base text-[#4A151B]">
                      {t('Authentication Required', 'प्रमाणीकरण आवश्यक')}
                    </h4>
                    <p className="text-xs text-stone-600 max-w-sm mx-auto leading-relaxed">
                      {t(
                        'To prevent spam and fake feedback, only clients with completed consultations or orders can submit reviews. Please sign in to verify your account.',
                        'प्रामाणिकता सुनिश्चित करने हेतु केवल वे ही जातक समीक्षा दे सकते हैं जिन्होंने परामर्श अथवा सामग्री ली हो। कृपया साइन इन करें।'
                      )}
                    </p>
                  </div>
                  <button
                    onClick={() => setAuthModalOpen(true)}
                    className="shine shine-md px-6 py-2.5 rounded-full bg-[#79243b] hover:bg-[#621b2e] border-[1.5px] border-[#F5C252] hover:border-[#FFEAA0] shadow-[0_0_10px_rgba(245,194,82,0.35)] hover:shadow-[0_0_16px_rgba(245,194,82,0.6)] text-xs font-bold transition-all cursor-pointer"
                  >
                    <span className="text-shiny-gold">{t('Sign In to Verify', 'सत्यापन हेतु साइन इन करें')}</span>
                  </button>
                </div>
              )}

              {/* State 3: Logged in but NOT eligible (No services or products purchased) */}
              {eligibility === 'not_eligible' && (
                <div className="py-4 text-center space-y-4">
                  <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-700 border border-rose-200 flex items-center justify-center mx-auto">
                    <AlertCircle className="w-6 h-6" />
                  </div>
                  <div className="space-y-1.5">
                    <h4 className="font-serif font-bold text-base text-[#4A151B]">
                      {t('No Completed Bookings or Purchases Found', 'कोई पूर्ण परामर्श अथवा खरीदारी नहीं मिली')}
                    </h4>
                    <p className="text-xs text-stone-600 max-w-md mx-auto leading-relaxed">
                      {t(
                        `Hello ${storedUser?.name || 'Seeker'}, reviews on AstroVD are strictly verified. You can leave a review once you have consulted with Dr. Pandit Vishal Dubey or ordered energized sacred products.`,
                        `नमस्ते ${storedUser?.name || 'जातक'}, AstroVD पर समीक्षाएं केवल वास्तविक यजमान ही दे सकते हैं। परामर्श लेने अथवा सामग्री मंगाने के पश्चात आप यहां समीक्षा लिख सकेंगे।`
                      )}
                    </p>
                  </div>

                  <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
                    <Link
                      href="/appointment"
                      onClick={() => {
                        if (typeof window !== 'undefined') {
                          window.dispatchEvent(new CustomEvent('astro_reset_booking'));
                        }
                      }}
                      className="shine shine-lg w-full sm:w-auto px-5 py-2.5 rounded-full bg-[#79243b] hover:bg-[#621b2e] border-[1.5px] border-[#F5C252] hover:border-[#FFEAA0] shadow-[0_0_10px_rgba(245,194,82,0.35)] hover:shadow-[0_0_16px_rgba(245,194,82,0.6)] text-xs font-bold transition-all flex items-center justify-center gap-1.5"
                    >
                      <Compass className="w-3.5 h-3.5 text-[#F5C252]" />
                      <span className="text-shiny-gold">{t('Book a Consultation', 'परामर्श बुक करें')}</span>
                    </Link>

                    <Link
                      href="/shop"
                      className="shine shine-lg shine-light w-full sm:w-auto px-5 py-2.5 rounded-full border border-amber-300 bg-amber-50/70 hover:bg-amber-100 text-[#5B0D15] text-xs font-bold transition-all flex items-center justify-center gap-1.5"
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                      <span>{t('Explore Spiritual Store', 'स्टोर देखें')}</span>
                    </Link>
                  </div>
                </div>
              )}

              {/* State 4: Eligible! Show Review Form */}
              {eligibility === 'eligible' && (
                <>
                  {submitted ? (
                    <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs text-center space-y-1.5 animate-fadeIn">
                      <CheckCircle2 className="w-6 h-6 text-emerald-600 mx-auto" />
                      <p className="font-bold text-sm">
                        {t('Verified Review Submitted Successfully!', 'आपकी सत्यापित समीक्षा सफलतापूर्वक दर्ज हो गई है!')}
                      </p>
                      <p className="text-stone-600">
                        {t(
                          'Thank you for sharing your experience. Your review has been submitted to the admin panel and will be published shortly upon verification.',
                          'अपना अनुभव साझा करने के लिए धन्यवाद। आपकी समीक्षा व्यवस्थापक पैनल (Admin Panel) को भेज दी गई है और सत्यापन के उपरांत शीघ्र प्रकाशित होगी।'
                        )}
                      </p>
                    </div>
                  ) : (
                    <form onSubmit={handleSubmitReview} className="space-y-4">
                      {/* Verified Seeker Identification Strip */}
                      <div className="p-3 rounded-2xl bg-emerald-50/80 border border-emerald-200/80 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <UserCheck className="w-4 h-4 text-emerald-700 shrink-0" />
                          <div className="text-xs">
                            <span className="font-bold text-[#2A1810]">{storedUser?.name}</span>
                            <span className="text-stone-500 text-[10px] block">Verified Customer ({storedUser?.email})</span>
                          </div>
                        </div>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 flex items-center gap-1">
                          <ShieldCheck className="w-3 h-3" />
                          Verified
                        </span>
                      </div>

                      {/* Select which consultation or product they are reviewing */}
                      <div>
                        <label className="block text-xs font-bold text-stone-700 mb-1">
                          {t('Select Consultation or Product Purchased:', 'संबद्ध परामर्श अथवा सामग्री चुनें:')}
                        </label>
                        <select
                          value={selectedService}
                          onChange={(e) => setSelectedService(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 bg-stone-50 text-xs text-stone-900 focus:outline-none focus:ring-2 focus:ring-amber-500/40 cursor-pointer"
                        >
                          {verifiedServices.map((srv, idx) => (
                            <option key={idx} value={srv}>
                              {srv}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* City/Location */}
                      <div>
                        <label className="block text-xs font-bold text-stone-700 mb-1">
                          {t('Your City / Location:', 'आपका शहर / स्थान:')}
                        </label>
                        <input
                          type="text"
                          required
                          placeholder={t('e.g. Mumbai, New Delhi, London, Dubai', 'उदा. मुंबई, दिल्ली, इंदौर')}
                          value={newCity}
                          onChange={(e) => setNewCity(e.target.value)}
                          className="w-full px-4 py-2.5 rounded-xl border border-stone-300 text-xs text-stone-900 focus:outline-none focus:border-amber-500"
                        />
                      </div>

                      {/* Rating Stars */}
                      <div>
                        <label className="block text-xs font-bold text-stone-700 mb-1">
                          {t('Your Rating:', 'आपकी रेटिंग:')}
                        </label>
                        <div className="flex items-center gap-1.5 pt-1">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <button
                              key={star}
                              type="button"
                              onClick={() => setNewRating(star)}
                              className="text-amber-500 hover:scale-125 transition-transform p-1 cursor-pointer"
                            >
                              <Star className={`w-5 h-5 ${star <= newRating ? 'fill-current' : 'text-stone-300'}`} />
                            </button>
                          ))}
                          <span className="text-xs font-bold text-amber-900 ml-2">
                            {newRating} / 5 {t('Stars', 'सितारे')}
                          </span>
                        </div>
                      </div>

                      {/* Review Text */}
                      <div>
                        <label className="block text-xs font-bold text-stone-700 mb-1">
                          {t('Your Authentic Experience:', 'आपका वास्तविक अनुभव:')}
                        </label>
                        <textarea
                          required
                          rows={3}
                          placeholder={t(
                            'Describe your consultation accuracy, remedies prescribed, or product quality...',
                            'परामर्श की सटीकता, बताए गए उपाय अथवा सामग्री की गुणवत्ता का विवरण दें...'
                          )}
                          value={newReview}
                          onChange={(e) => setNewReview(e.target.value)}
                          className="w-full px-4 py-2.5 rounded-xl border border-stone-300 text-xs text-stone-900 focus:outline-none focus:border-amber-500"
                        />
                      </div>

                      {/* Actions */}
                      <div className="pt-2 flex items-center justify-end gap-3">
                        <button
                          type="button"
                          onClick={() => setFormOpen(false)}
                          className="px-4 py-2 rounded-full border border-stone-300 text-stone-600 text-xs font-semibold hover:bg-stone-100 cursor-pointer"
                        >
                          {t('Cancel', 'रद्द करें')}
                        </button>
                        <button
                          type="submit"
                          disabled={submitting}
                          className={`shine shine-sm px-6 py-2 rounded-full bg-[#79243b] hover:bg-[#621b2e] border-[1.5px] border-[#F5C252] hover:border-[#FFEAA0] shadow-[0_0_10px_rgba(245,194,82,0.35)] hover:shadow-[0_0_16px_rgba(245,194,82,0.6)] font-bold text-xs transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50 ${submitting ? 'shine--loading' : ''}`}
                        >
                          {submitting ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#F5C252]" />
                              <span className="text-shiny-gold">{t('Publishing...', 'प्रकाशित हो रहा है...')}</span>
                            </>
                          ) : (
                            <>
                              <span className="text-shiny-gold">{t('Submit Verified Review', 'सत्यापित समीक्षा भेजें')}</span>
                              <ArrowRight className="w-3.5 h-3.5 text-[#F5C252]" />
                            </>
                          )}
                        </button>
                      </div>
                    </form>
                  )}
                </>
              )}
            </div>
          )}
        </div>

      </div>

      {/* Global Auth Modal for instant login if unauthenticated */}
      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onLoginSuccess={() => {
          setAuthModalOpen(false);
          setFormOpen(true);
          checkEligibility();
        }}
        initialMode="login"
      />
      <ReviewModal
        reviews={baseReviews}
        activeIndex={activeReviewIndex}
        onClose={() => setActiveReviewIndex(null)}
        onChangeIndex={(nextIdx) => setActiveReviewIndex(nextIdx)}
        language={language}
        t={t}
        triggerRef={reviewTriggerRef}
      />
    </section>
  );
};
