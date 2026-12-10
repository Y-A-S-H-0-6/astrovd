'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { Navbar } from '../../../components/Navbar';
import { Footer } from '../../../components/Footer';
import { MotionServiceCard } from '../../../components/MotionServiceCard';
import {
  SERVICES_CATALOGUE,
  getServiceById,
  ServiceItem,
} from '../../../data/servicesData';
import { SERVICES_TRANSLATIONS } from '../../../data/servicesTranslations';
import { useLanguage } from '../../../context/LanguageContext';
import { getAuthToken, getStoredUser } from '../../../lib/auth';
import {
  Sparkles,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Clock,
  Star,
  ArrowLeft,
  Flame,
  MessageSquare,
  X,
  Send,
  Calendar,
  Video,
  FileText,
  HelpCircle,
  ChevronDown,
  Award,
  BookOpen,
  Compass,
  Lock,
  AlertCircle,
} from 'lucide-react';

const BACKEND_URL = (process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5001/api').replace(/\/api\/?$/, '');

const resolveServiceImage = (img?: string) => {
  if (!img) return '/services/consultation.jpg';
  if (img.startsWith('http://') || img.startsWith('https://') || img.startsWith('data:')) return img;
  if (img.startsWith('/api/content/uploads/') || img.startsWith('/uploads/')) return `${BACKEND_URL}${img}`;
  return img;
};

interface ServiceDetailClientProps {
  serviceId: string;
  initialService?: ServiceItem | null;
}

interface ServiceReview {
  id: string;
  userName: string;
  city: string;
  rating: number;
  comment: string;
  date: string;
}

export function ServiceDetailClient({ serviceId, initialService }: ServiceDetailClientProps) {
  const router = useRouter();
  const { t, language } = useLanguage();

  const staticFallback: ServiceItem | undefined =
    getServiceById(serviceId) ||
    SERVICES_CATALOGUE.find(
      (s) =>
        s.id.toLowerCase() === serviceId.toLowerCase() ||
        s.title.toLowerCase().replace(/\s+/g, '_') === serviceId.toLowerCase()
    );

  const [service, setService] = useState<ServiceItem | undefined>(
    initialService || staticFallback
  );
  const [loadingService, setLoadingService] = useState<boolean>(!initialService && !staticFallback);
  const [allBackendServices, setAllBackendServices] = useState<ServiceItem[]>(SERVICES_CATALOGUE);

  useEffect(() => {
    if (initialService && initialService.id) {
      setService(initialService);
      setLoadingService(false);
    }
  }, [initialService]);

  useEffect(() => {
    let active = true;
    const fetchLiveService = async () => {
      try {
        const res = await fetch(
          `${BACKEND_URL}/api/appointments/services/${encodeURIComponent(serviceId)}?t=${Date.now()}`,
          { cache: 'no-store' }
        );
        if (res.ok && active) {
          const data = await res.json();
          if (data && data.id) {
            setService(data);
          }
        }
      } catch {
        // Keep initialService/fallback if network fails
      } finally {
        if (active) setLoadingService(false);
      }

      try {
        const listRes = await fetch(
          `${BACKEND_URL}/api/appointments/services?limit=100&t=${Date.now()}`,
          { cache: 'no-store' }
        );
        if (listRes.ok && active) {
          const listData = await listRes.json();
          if (Array.isArray(listData?.services) && listData.services.length > 0) {
            setAllBackendServices(listData.services);
          }
        }
      } catch {
        // Ignore
      }
    };

    fetchLiveService();
    return () => {
      active = false;
    };
  }, [serviceId]);

  // Review submission state
  const [reviews, setReviews] = useState<ServiceReview[]>([
    {
      id: 'rev-1',
      userName: 'Aarav Sharma',
      city: 'New Delhi',
      rating: 5,
      comment:
        'Dr. Pandit Vishal Dubey Ji provided extraordinarily accurate guidance. His patience and Vedic remedies brought immense peace to our family.',
      date: '2 days ago',
    },
    {
      id: 'rev-2',
      userName: 'Pooja Verma',
      city: 'Varanasi',
      rating: 5,
      comment:
        'The session was deeply insightful. No superficial advice — pure Shastric calculations and clear mantra recitation guidance.',
      date: '1 week ago',
    },
    {
      id: 'rev-3',
      userName: 'Rajesh K. Singhania',
      city: 'Mumbai',
      rating: 5,
      comment:
        'Got the exact dates and dasha explanations for my business transition. Feeling genuinely blessed and confident.',
      date: '2 weeks ago',
    },
  ]);

  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [reviewerName, setReviewerName] = useState('');
  const [reviewerCity, setReviewerCity] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewSubmitted, setReviewSubmitted] = useState(false);
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewError, setReviewError] = useState('');

  // Devotee Verification & Eligibility State
  const [eligibilityChecking, setEligibilityChecking] = useState(false);
  const [eligibilityNoticeOpen, setEligibilityNoticeOpen] = useState(false);
  const [eligibilityNoticeType, setEligibilityNoticeType] = useState<
    'unauthenticated' | 'no_purchases' | 'not_opted_this_service'
  >('unauthenticated');

  // FAQ Accordion State
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  // Check Devotee Eligibility to Review This Specific Service
  const handleOpenReviewModal = async () => {
    if (!service) return;
    const token = getAuthToken();
    const user = getStoredUser();

    // 1. Must be signed in to verify identity against bookings/purchases
    if (!token && !user) {
      setEligibilityNoticeType('unauthenticated');
      setEligibilityNoticeOpen(true);
      return;
    }

    if (user?.name && !reviewerName) {
      setReviewerName(user.name);
    }
    if (user?.city && !reviewerCity) {
      setReviewerCity(user.city);
    }

    setEligibilityChecking(true);
    setReviewError('');

    try {
      // Check local storage for instant offline/guest parity
      let hasLocalSpecificService = false;
      let hasAnyLocalPurchaseOrBooking = false;

      if (typeof window !== 'undefined') {
        try {
          const localApptsRaw =
            localStorage.getItem('astro_consultations') ||
            localStorage.getItem('astro_user_appointments');
          if (localApptsRaw) {
            const localAppts = JSON.parse(localApptsRaw);
            if (Array.isArray(localAppts) && localAppts.length > 0) {
              hasAnyLocalPurchaseOrBooking = true;
              for (const appt of localAppts) {
                const sId = (appt.serviceId || appt.id || '').toLowerCase();
                const sTitle = (appt.serviceTitle || appt.serviceName || '').toLowerCase();
                if (
                  sId === service.id.toLowerCase() ||
                  sTitle.includes(service.title.toLowerCase()) ||
                  service.title.toLowerCase().includes(sTitle)
                ) {
                  hasLocalSpecificService = true;
                  break;
                }
              }
            }
          }

          const localOrdersRaw = localStorage.getItem('astro_placed_orders');
          if (localOrdersRaw) {
            const localOrders = JSON.parse(localOrdersRaw);
            if (Array.isArray(localOrders) && localOrders.length > 0) {
              hasAnyLocalPurchaseOrBooking = true;
            }
          }
        } catch (e) {
          console.warn('Local verification parse error:', e);
        }
      }

      // Query backend eligibility check endpoint
      let backendCanReview = false;
      let backendHasAnyPurchase = false;
      let backendResponded = false;

      try {
        const headers: Record<string, string> = {};
        if (token) headers['Authorization'] = `Bearer ${token}`;
        const queryParams = new URLSearchParams({
          serviceId: service.id,
          serviceName: service.title,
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
        console.warn('Backend eligibility check network warning:', e);
      }

      const canReview = backendResponded
        ? backendCanReview || hasLocalSpecificService
        : hasLocalSpecificService;
      const hasAny = backendResponded
        ? backendHasAnyPurchase || hasAnyLocalPurchaseOrBooking
        : hasAnyLocalPurchaseOrBooking;

      if (canReview) {
        setReviewModalOpen(true);
      } else if (!hasAny) {
        setEligibilityNoticeType('no_purchases');
        setEligibilityNoticeOpen(true);
      } else {
        setEligibilityNoticeType('not_opted_this_service');
        setEligibilityNoticeOpen(true);
      }
    } finally {
      setEligibilityChecking(false);
    }
  };

  // Handle Review Submission with Verified Identity Enforcement
  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!service) return;
    if (!reviewerName.trim() || !reviewComment.trim()) return;

    const token = getAuthToken();
    const user = getStoredUser();

    setReviewSubmitting(true);
    setReviewError('');

    const newRev: ServiceReview = {
      id: `rev-${Date.now()}`,
      userName: reviewerName.trim(),
      city: reviewerCity.trim() || 'India',
      rating: reviewRating,
      comment: reviewComment.trim(),
      date: 'Just now',
    };

    const payload = {
      serviceId: service.id,
      serviceName: service.title,
      userName: reviewerName.trim(),
      city: reviewerCity.trim() || 'India',
      country: 'India',
      rating: reviewRating,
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
              'Only devotees who have booked and availed this specific service can submit a review.',
              'केवल वही श्रद्धालु समीक्षा लिख सकते हैं जिन्होंने यह सेवा व्यक्तिगत रूप से ली है।'
            )
          );
          setReviewSubmitting(false);
          return;
        }
      }
    } catch (err) {
      console.warn('Backend review submission network note:', err);
    }

    try {
      const stored = localStorage.getItem('astro_verified_reviews');
      const parsed = stored ? JSON.parse(stored) : [];
      parsed.unshift(payload);
      localStorage.setItem('astro_verified_reviews', JSON.stringify(parsed));
    } catch (err) { }

    setReviews([newRev, ...reviews]);
    setReviewSubmitting(false);
    setReviewSubmitted(true);
    setTimeout(() => {
      setReviewSubmitted(false);
      setReviewModalOpen(false);
      setReviewComment('');
    }, 1800);
  };

  if (loadingService) {
    return (
      <div className="min-h-screen bg-[#FFF8EE] flex flex-col">
        <Navbar />
        <main className="flex-1 flex flex-col items-center justify-center p-6 pt-32 text-center space-y-4">
          <div className="w-10 h-10 rounded-full border-4 border-amber-300 border-t-[#5B0D15] animate-spin" />
          <p className="text-sm text-stone-600">{t('Loading sacred service...', 'वैदिक सेवा लोड हो रही है...')}</p>
        </main>
        <Footer />
      </div>
    );
  }

  if (!service) {
    return (
      <div className="min-h-screen bg-[#FFF8EE] flex flex-col text-[#3B1E22]">
        <Navbar />
        <main className="flex-1 max-w-4xl mx-auto px-4 pt-32 pb-20 text-center space-y-6">
          <div className="w-16 h-16 rounded-full bg-rose-100 text-[#883344] flex items-center justify-center mx-auto shadow-md">
            <Sparkles className="w-8 h-8" />
          </div>
          <h2 className="font-serif text-3xl font-bold text-[#3B1E22]">
            {t('Sacred Service Not Found', 'वैदिक सेवा उपलब्ध नहीं है')}
          </h2>
          <p className="text-stone-600 text-sm max-w-md mx-auto">
            {t(
              'The requested authentic Vedic ritual or consultation could not be found.',
              'जिस वैदिक अनुष्ठान अथवा परामर्श की आप खोज कर रहे हैं, वह वर्तमान में उपलब्ध नहीं है।'
            )}
          </p>
          <Link
            href="/services"
            className="inline-flex items-center gap-2 px-7 py-3 rounded-full bg-[#79243b] hover:bg-[#621b2e] border-[1.5px] border-[#F5C252] hover:border-[#FFEAA0] shadow-[0_0_12px_rgba(245,194,82,0.35)] hover:shadow-[0_0_18px_rgba(245,194,82,0.6)] text-xs font-bold hover:scale-105 transition-all"
          >
            <ArrowLeft className="w-4 h-4 text-[#F5C252]" />
            <span className="text-shiny-gold">{t('Browse All Sacred Services', 'सभी सेवाएं देखें')}</span>
          </Link>
        </main>
        <Footer />
      </div>
    );
  }

  // Translations
  const tr = language === 'hi' ? SERVICES_TRANSLATIONS[service.id] : null;
  const title = tr ? tr.titleHi : service.displayTitle || service.title;
  const categoryTag = tr ? tr.categoryTagHi : service.categoryTag;
  const pandit = tr ? tr.panditHi : service.pandit;
  const desc = tr ? tr.descHi : service.displayDesc || service.desc;
  const badge = tr && tr.badgeHi ? tr.badgeHi : service.badge;
  const isFree = service.price.includes('FREE');

  // Related Services
  const relatedServices = allBackendServices.filter(
    (s) => s.id !== service.id && (s.categoryKey === service.categoryKey || s.isSpecial)
  ).slice(0, 3);

  const bookingHref = `/appointment?service=${service.id}`;

  const faqs = [
    {
      q: t(
        'What birth details are required for this consultation?',
        'इस परामर्श के लिए किन जन्म विवरणों की आवश्यकता होती है?'
      ),
      a: t(
        'You need your Date of Birth, Exact Time of Birth (with AM/PM), and Place of Birth (City/State). If you do not know the exact time, Guruji uses Prashna Kundli (Horary astrology) or Samudrik Shastra (face/palm reading) to provide accurate insights.',
        'आपको अपनी जन्म तिथि, जन्म का सटीक समय (प्रातः/सायं) और जन्म स्थान (शहर/राज्य) की आवश्यकता होती है। यदि सटीक समय ज्ञात नहीं है, तो गुरुजी प्रश्न कुंडली अथवा सामुद्रिक शास्त्र के आधार पर मार्गदर्शन प्रदान करते हैं।'
      ),
    },
    {
      q: t(
        'How does the 1-on-1 live video consultation take place?',
        '1-ऑन-1 लाइव वीडियो परामर्श कैसे आयोजित होता है?'
      ),
      a: t(
        'Upon booking, you receive an instant confirmation with an official Google Meet link and WhatsApp appointment card. At your reserved time, simply click the link to join directly with Dr. Pandit Vishal Dubey Ji.',
        'बुकिंग के तुरंत बाद आपको गूगल मीट लिंक एवं व्हाट्सएप पर पुष्टि संदेश प्राप्त होता है। निर्धारित समय पर आप सीधे उस लिंक से जुड़कर डॉ. पंडित विशाल दुबे जी से आमने-सामने बात कर सकते हैं।'
      ),
    },
    {
      q: t(
        'Are Vedic remedies (Upay) included in the session?',
        'क्या परामर्श में शास्त्रोक्त उपाय एवं मंत्र शामिल हैं?'
      ),
      a: t(
        'Yes, Guruji prescribes authentic Vedic remedies including specific Beej Mantras, Dana (auspicious charity), Yagya recommendations, and certified gemstone/Rudraksha prescriptions tailored exclusively to your natal chart.',
        'हां, गुरुजी आपकी जन्म पत्रिका के अनुसार अचूक वैदिक उपाय, बीज मंत्र, ग्रह शांति दान, आवश्यक यज्ञ एवं प्रामाणिक रत्न/रुद्राक्ष धारण विधि विस्तार से बताते हैं।'
      ),
    },
    {
      q: t(
        'Can family members join the live consultation call?',
        'क्या परिवार के अन्य सदस्य भी इस कॉल में शामिल हो सकते हैं?'
      ),
      a: t(
        'Yes, you are warmly welcome to include your spouse or immediate family members in the Google Meet consultation.',
        'हां, आप अपने जीवनसाथी या परिवार के सदस्यों को भी इस गूगल मीट परामर्श में सहर्ष सम्मिलित कर सकते हैं।'
      ),
    },
    {
      q: t(
        'Is my consultation and personal data completely confidential?',
        'क्या मेरी जन्म पत्रिका और व्यक्तिगत चर्चा पूर्णतः गोपनीय रहती है?'
      ),
      a: t(
        '100% yes. AstroVD follows strict Vedic sanctum privacy ethics. Your birth charts, audio/video discussions, and personal dilemmas are strictly confidential and never shared with any third party.',
        'पूर्णतः हां। एस्ट्रोवीडी वैदिक मर्यादा एवं पूर्ण गोपनीयता का पालन करता है। आपकी जन्म कुंडली एवं चर्चा कभी भी किसी तीसरे पक्ष से साझा नहीं की जाती।'
      ),
    },
  ];

  const coreMetricsStrip = (
    <div className="grid grid-cols-3 gap-3 p-3.5 rounded-2xl bg-[#6D1A33] border border-[#F5C252]/70 text-center shadow-sm">
      <div>
        <div className="text-[10px] text-[#FDE68A]/85 uppercase font-bold tracking-wider">
          {t('Session Duration', 'सत्र अवधि')}
        </div>
        <div className="text-sm font-bold text-shiny-gold mt-0.5">
          {service.durationMinutes} {t('Minutes', 'मिनट')}
        </div>
      </div>
      <div className="border-x border-[#F5C252]/35">
        <div className="text-[10px] text-[#FDE68A]/85 uppercase font-bold tracking-wider">
          {t('Languages', 'भाषा')}
        </div>
        <div className="text-sm font-bold text-shiny-gold mt-0.5">
          {service.languages || t('Hindi / English', 'हिंदी / अंग्रेजी')}
        </div>
      </div>
      <div>
        <div className="text-[10px] text-[#FDE68A]/85 uppercase font-bold tracking-wider">
          {t('Format', 'प्रारूप')}
        </div>
        <div className="text-sm font-bold text-shiny-gold mt-0.5">
          {service.format || t('1-on-1 Direct Call', 'प्रत्यक्ष संवाद')}
        </div>
      </div>
    </div>
  );

  return (
    <div className="relative min-h-screen bg-[#FFF8EE] flex flex-col text-stone-800 antialiased selection:bg-[#FBECEF] selection:text-[#883344] overflow-x-clip">
      <Navbar />

      {/* Saffron & Lotus Pink Tinted Rotating Mandala Watermarks */}
      <div className="absolute top-28 -left-36 w-96 h-96 mandala-saffron-pink animate-spin-slow pointer-events-none select-none z-0 opacity-45" />
      <div className="absolute top-[750px] -right-36 w-96 h-96 yantra-saffron-pink animate-spin-slow-reverse pointer-events-none select-none z-0 opacity-42" />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-24 sm:pt-28 lg:pt-32 pb-8 relative z-10">
        {/* ================= HERO SHOWCASE ================= */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* LEFT COLUMN: SERVICE MEDIA & AUTHENTICITY PILLARS */}
          <div className="lg:col-span-6 space-y-4">
            {/* Primary High-Resolution Service Image */}
            <div className="relative rounded-3xl overflow-hidden bg-white border-2 border-amber-300/80 shadow-xl group aspect-4/3 w-full">
              <img
                src={resolveServiceImage(service.image)}
                alt={title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
            </div>

            {coreMetricsStrip}
          </div>

          {/* RIGHT COLUMN: SERVICE HEADER, PRICING & BOOKING ACTION */}
          <div className="lg:col-span-6 space-y-6">
            <div className="space-y-3">

              <h1 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-extrabold leading-tight bg-gradient-to-r from-[#8A6114] via-[#D49B2A] to-[#9E7018] bg-clip-text text-transparent drop-shadow-[0_1px_1px_rgba(244,185,67,0.35)]">
                {title}
              </h1>

              {/* Rating Row (shown only when rating or reviewCount exists) */}
              {(service.rating || service.reviewCount) && (
                <div className="flex items-center gap-4 flex-wrap text-xs text-stone-600 border-b border-amber-200/70 pb-3">
                  <div className="flex items-center gap-1">
                    <div className="flex text-amber-500">
                      {[...Array(5)].map((_, i) => (
                        <Star key={i} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      ))}
                    </div>
                    {service.rating && (
                      <span className="font-bold text-stone-900 ml-1">{service.rating}</span>
                    )}
                    {service.reviewCount && (
                      <span className="text-stone-500">({service.reviewCount})</span>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Core Metrics Strip rendered below the service photo in the left column */}

            {/* Dakshina / Offering Box */}
            <div
              className={`p-5 rounded-3xl border-2 transition-all ${isFree
                ? 'bg-gradient-to-br from-emerald-50 via-white to-emerald-50/40 border-emerald-300 shadow-md'
                : 'bg-[#6D1A33] border-[#F5C252]/80 shadow-md'
                }`}
            >
              <div className="flex items-baseline justify-between gap-4">
                <div>
                  <span className={`text-[11px] uppercase font-bold tracking-wider block ${isFree ? 'text-stone-500' : 'text-[#FDE68A]/85'}`}>
                    {t('Dakshina / Ritual Offering', 'दक्षिणा / न्योछावर')}
                  </span>
                  <div className="flex items-baseline gap-2 mt-1">
                    <span
                      className={`text-3xl sm:text-4xl font-normal ${isFree ? 'text-emerald-700' : 'text-shiny-gold'
                        }`}
                    >
                      {language === 'hi' && isFree ? '100% निःशुल्क' : service.price}
                    </span>
                    {!isFree && (
                      <span className="text-xs text-[#FFF8EE]/85 font-medium">
                        {service.priceNote || t('(Inclusive of all Vedic materials)', '(सर्व कर एवं अनुष्ठान सामग्री सहित)')}
                      </span>
                    )}
                  </div>
                </div>

                {isFree && (
                  <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold uppercase tracking-wide border border-emerald-300">
                    {t('Kanya Seva Sankalp', 'कन्या सेवा संकल्प')}
                  </span>
                )}
              </div>

              {isFree ? (
                <div className="mt-3 p-3 rounded-2xl bg-emerald-500/10 border border-emerald-400/40 text-xs text-emerald-900 font-medium leading-relaxed">
                  {t(
                    'In honour of Maa Jagadamba, AstroVD charges zero dakshina for baby girls below 9 years old. No payment or credit card is ever required.',
                    'मां जगदंबा के पावन निमित्त, 9 वर्ष से कम उम्र की कन्याओं के लिए पूर्णतः निःशुल्क जन्म पत्रिका निर्माण एवं ग्रह विचार।'
                  )}
                </div>
              ) : (
                <div className="mt-3 p-3 rounded-2xl bg-[#5B0D15]/75 border border-[#F5C252]/40 text-xs text-[#FFF8EE]/90 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#F5C252] shrink-0" />
                  <span>
                    <strong className="text-shiny-gold">{t('Time Extension Available:', 'समय विस्तार उपलब्ध:')}</strong>{' '}
                    {service.timeExtensionNote ||
                      t(
                        'Live consultation extension is available at ₹50 / minute if you require extra personal time.',
                        'अतिरिक्त समय के लिए ₹50 / मिनट पर परामर्श विस्तार उपलब्ध है।'
                      )}
                  </span>
                </div>
              )}
            </div>

            {/* Book Appointment CTA below Dakshina Box */}
            <div>
              <Link
                href={bookingHref}
                onClick={() => {
                  if (typeof window !== 'undefined') {
                    window.dispatchEvent(
                      new CustomEvent('astro_reset_booking', {
                        detail: { serviceId: service.id },
                      })
                    );
                  }
                }}
                className="btn-shiny-gold-5s w-full py-3.5 px-6 rounded-full font-bold text-sm sm:text-base text-[#6D1A33] hover:scale-[1.01] active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <Calendar className="relative z-10 w-5 h-5 text-[#6D1A33]" />
                <span className="relative z-10 text-[#6D1A33]">
                  {isFree
                    ? t('Claim Free Consultation Now', 'निःशुल्क परामर्श बुक करें')
                    : t('Book Appointment Now', 'परामर्श समय आरक्षित करें')}
                </span>
                <ArrowRight className="relative z-10 w-4 h-4 text-[#6D1A33]" />
              </Link>
            </div>
          </div>
        </div>

        {/* ================= IN-DEPTH SACRED VIDHI & OVERVIEW ================= */}
        <section className="mt-14 sm:mt-18 pt-8 border-t border-amber-200/80 space-y-10">
          {/* Section 1: Detailed Service Overview Card */}
          <div className="p-6 sm:p-8 rounded-3xl bg-white border border-amber-300/80 shadow-sm space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold tracking-widest uppercase text-[#881337]">
              <BookOpen className="w-4 h-4 text-[#881337]" />
              <span>{t('Service Details & Shastric Significance', 'सेवा विवरण एवं शास्त्रोक्त महत्व')}</span>
            </div>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#2A1810]">
              {t('Service Details & Sacred Method', 'सेवा विवरण एवं वैदिक विधान')}
            </h2>
            <p className="text-sm sm:text-base text-stone-700 leading-relaxed font-sans">
              {desc}
            </p>

            {service.shastricSignificance && (
              <div className="pt-4 border-t border-amber-100 text-xs sm:text-sm text-stone-700 leading-relaxed space-y-2">
                <p className="font-semibold text-[#5B0D15] text-xs uppercase tracking-wider">
                  {t('What This Service Covers', 'इस सेवा में क्या सम्मिलित है')}
                </p>
                <p>{service.shastricSignificance}</p>
              </div>
            )}
          </div>

          {/* Section 3: 4-Step Consultation Journey */}
          <div className="p-6 sm:p-8 rounded-3xl bg-[#FFF3D6]/40 border border-amber-300/80 space-y-6">
            <div className="text-center max-w-xl mx-auto space-y-2">
              <span className="text-xs font-bold uppercase tracking-widest text-[#881337]">
                {t('Step-by-Step Experience', 'परामर्श प्रक्रिया')}
              </span>
              <h2 className="font-serif text-2xl sm:text-3xl font-bold text-stone-900">
                {t('How Your Consultation Unfolds', 'सरल 4 चरणों में मार्गदर्शन')}
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-4 rounded-2xl bg-white border border-amber-200/80 space-y-2 shadow-2xs">
                <div className="w-8 h-8 rounded-full bg-amber-500 text-white font-bold flex items-center justify-center text-xs">
                  01
                </div>
                <h4 className="font-serif font-bold text-sm text-stone-900">
                  {t('Enter Details', 'जन्म विवरण भरें')}
                </h4>
                <p className="text-xs text-stone-600 leading-relaxed">
                  {t(
                    'Provide your birth date, exact time, and birth city. Add any specific dilemmas or queries.',
                    'जन्म तिथि, सटीक समय एवं स्थान दर्ज करें। मुख्य प्रश्न भी लिख सकते हैं।'
                  )}
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-white border border-amber-200/80 space-y-2 shadow-2xs">
                <div className="w-8 h-8 rounded-full bg-amber-500 text-white font-bold flex items-center justify-center text-xs">
                  02
                </div>
                <h4 className="font-serif font-bold text-sm text-stone-900">
                  {t('Select Slot', 'समय चुनें')}
                </h4>
                <p className="text-xs text-stone-600 leading-relaxed">
                  {t(
                    'Choose your convenient date and live Google Meet time slot from the live calendar.',
                    'कैलेंडर से अपनी सुविधानुसार दिनांक एवं समय स्लॉट का चयन करें।'
                  )}
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-white border border-amber-200/80 space-y-2 shadow-2xs">
                <div className="w-8 h-8 rounded-full bg-amber-500 text-white font-bold flex items-center justify-center text-xs">
                  03
                </div>
                <h4 className="font-serif font-bold text-sm text-stone-900">
                  {t('Live 1-on-1 Video Session', 'लाइव वीडियो संवाद')}
                </h4>
                <p className="text-xs text-stone-600 leading-relaxed">
                  {t(
                    'Join the dedicated Google Meet call and speak directly with Dr. Pandit Vishal Dubey Ji.',
                    'गूगल मीट लिंक से जुड़कर गुरुजी से प्रत्यक्ष संवाद करें।'
                  )}
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-white border border-amber-200/80 space-y-2 shadow-2xs">
                <div className="w-8 h-8 rounded-full bg-amber-500 text-white font-bold flex items-center justify-center text-xs">
                  04
                </div>
                <h4 className="font-serif font-bold text-sm text-stone-900">
                  {t('Receive Remedies & Guidance', 'उपाय व आशीर्वाद प्राप्त करें')}
                </h4>
                <p className="text-xs text-stone-600 leading-relaxed">
                  {t(
                    'Receive your digital chart summary, mantra instructions, and lifetime remedial clarity.',
                    'परामर्श सारांश, मंत्र निर्देश एवं जीवनोपयोगी अचूक उपाय प्राप्त करें।'
                  )}
                </p>
              </div>
            </div>
          </div>

          {/* Section 4: Pandit Profile Card */}
          <div className="p-6 sm:p-8 rounded-3xl bg-white border border-amber-300/80 shadow-sm flex flex-col md:flex-row items-center gap-6">
            <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-3xl overflow-hidden bg-amber-100 border-2 border-amber-400 shrink-0 relative shadow-md">
              <Image
                src={
                  pandit.toLowerCase().includes('madhuri')
                    ? '/pandits/madhuri_dubey.jpg'
                    : '/images/guruji-namaste-card.webp'
                }
                alt={pandit || 'Dr. Pandit Vishal Dubey'}
                fill
                className="object-cover object-top"
              />
            </div>
            <div className="space-y-2 text-center md:text-left flex-1">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-bold uppercase tracking-wider">
                <Award className="w-3.5 h-3.5 text-amber-700" />
                <span>{t('Renowned Vedic Jyotish Scholar', 'प्रतिष्ठित वैदिक ज्योतिषाचार्य')}</span>
              </div>
              <h3 className="font-serif text-xl sm:text-2xl font-bold text-[#2A1810]">
                {pandit.replace(/,\s*Kashi\)/gi, ')').replace(/,\s*काशी\)/g, ')')}
              </h3>
              <p className="text-xs sm:text-sm text-stone-600 leading-relaxed font-sans">
                {t(
                  'Dr. Pandit Vishal Dubey Ji holds a Ph.D. in Jyotish & Rog from Maharishi College of Vedic Astrology, Rajasthan. With over 15 years of dedicated spiritual guidance, his consultations combine deep scriptural knowledge with practical, compassionate remedies.',
                  'डॉ. पंडित विशाल दुबे जी ने महर्षि कॉलेज ऑफ वैदिक एस्ट्रोलॉजी, राजस्थान से ज्योतिष एवं रोग विषय में पीएचडी प्राप्त की है। 15 से अधिक वर्षों के अनुभव के साथ उनका परामर्श गहन शास्त्रीय ज्ञान और व्यावहारिक, करुणामय वैदिक उपायों का संगम है।'
                )}
              </p>
            </div>
          </div>

          {/* Section 5: FAQ Accordion */}
          <div className="space-y-4">
            <div className="text-center max-w-xl mx-auto space-y-1">
              <span className="text-xs font-bold uppercase tracking-widest text-[#881337]">
                {t('Got Questions?', 'संशय निवारण')}
              </span>
              <h2 className="font-serif text-2xl sm:text-3xl font-bold text-stone-900">
                {t('Frequently Asked Questions', 'अक्सर पूछे जाने वाले प्रश्न')}
              </h2>
            </div>

            <div className="space-y-2.5 max-w-3xl mx-auto">
              {faqs.map((faq, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div
                    key={idx}
                    className="rounded-2xl border border-amber-200/80 bg-white overflow-hidden shadow-2xs transition-all"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="w-full p-4 sm:p-4.5 flex items-center justify-between text-left gap-4 font-serif font-bold text-sm sm:text-base text-stone-900 hover:text-[#881337] transition-colors cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <HelpCircle className="w-4 h-4 text-amber-600 shrink-0" />
                        <span>{faq.q}</span>
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 text-stone-400 transition-transform duration-300 shrink-0 ${isOpen ? 'rotate-180 text-[#881337]' : ''
                          }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-4 pb-4 pt-1 text-xs sm:text-sm text-stone-600 leading-relaxed border-t border-amber-100">
                        {faq.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Section 6: Verified Devotee Reviews */}
          <div className="p-6 sm:p-8 rounded-3xl bg-[#FFF3D6]/35 border border-amber-200/70 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold tracking-widest uppercase text-[#D97706] mb-1">
                  <Sparkles className="w-4 h-4 text-[#D97706]" />
                  <span>{t('Devotee Experiences & Reviews', 'श्रद्धालुओं के पावन अनुभव')}</span>
                </div>
                <h2 className="font-serif text-2xl sm:text-3xl font-bold text-stone-900">
                  {t('Ratings & Testimonials for', 'समीक्षाएं -')} {title}
                </h2>
              </div>

              <button
                type="button"
                onClick={handleOpenReviewModal}
                disabled={eligibilityChecking}
                className={`shine shine-md self-start sm:self-auto px-5 py-2.5 rounded-full bg-[#79243b] hover:bg-[#621b2e] border-[1.5px] border-[#F5C252] hover:border-[#FFEAA0] shadow-[0_0_10px_rgba(245,194,82,0.35)] hover:shadow-[0_0_16px_rgba(245,194,82,0.6)] text-xs font-bold transition-all flex items-center gap-2 cursor-pointer disabled:opacity-75 ${eligibilityChecking ? 'shine--loading' : ''}`}
              >
                <Star className="w-4 h-4 fill-[#F5C252] text-[#F5C252]" />
                <span className="text-shiny-gold">
                  {eligibilityChecking
                    ? t('Verifying Devotee...', 'सत्यापन हो रहा है...')
                    : t('Rate & Review This Service', 'इस सेवा की समीक्षा करें')}
                </span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="p-5 rounded-2xl bg-white border border-stone-200/80 shadow-2xs space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex text-amber-500">
                      {[...Array(rev.rating)].map((_, i) => (
                        <Star key={i} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      ))}
                    </div>
                    <span className="text-[10px] text-stone-400">{rev.date}</span>
                  </div>
                  <p className="text-xs text-stone-700 leading-relaxed font-sans italic">
                    "{rev.comment}"
                  </p>
                  <div className="flex items-center justify-between pt-2 border-t border-stone-100 text-xs">
                    <span className="font-bold text-stone-900">{rev.userName}</span>
                    <span className="text-stone-400 text-[11px]">{rev.city}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Section 7: Related Sacred Services */}
          {relatedServices.length > 0 && (
            <div className="space-y-6 pt-4">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold uppercase tracking-widest text-[#881337]">
                    {t('Sacred Alternatives', 'अन्य पावन सेवाएं')}
                  </span>
                  <h2 className="font-serif text-2xl font-bold text-stone-900">
                    {t('You May Also Explore', 'अन्य अनुशंसित सेवाएं')}
                  </h2>
                </div>
                <Link
                  href="/services"
                  className="text-xs font-bold text-[#881337] hover:underline flex items-center gap-1"
                >
                  <span>{t('View All Services', 'सभी सेवाएं')}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5 items-stretch">
                {relatedServices.map((rel) => {
                  const relTr = language === 'hi' ? SERVICES_TRANSLATIONS[rel.id] : null;
                  const relTitle = relTr ? relTr.titleHi : rel.displayTitle || rel.title;
                  const relCat = relTr ? relTr.categoryTagHi : rel.categoryTag;
                  const relPandit = relTr ? relTr.panditHi : rel.pandit;
                  const relDesc = relTr ? relTr.descHi : rel.desc;
                  const relBadge = relTr && relTr.badgeHi ? relTr.badgeHi : rel.badge;

                  return (
                    <MotionServiceCard
                      key={rel.id}
                      item={rel}
                      displayTitle={relTitle}
                      displayCatTag={relCat}
                      displayPandit={relPandit}
                      displayDesc={relDesc}
                      displayBadge={relBadge}
                      t={t}
                      language={language}
                    />
                  );
                })}
              </div>
            </div>
          )}
        </section>
      </main>

      {/* ================= REVIEW MODAL ================= */}
      {reviewModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="relative w-full max-w-lg bg-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-amber-300 space-y-4">
            <button
              type="button"
              onClick={() => {
                if (!reviewSubmitting) setReviewModalOpen(false);
              }}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-stone-600 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="space-y-1">
              <span className="text-xs font-bold uppercase tracking-widest text-amber-700">
                {t('Blessed Feedback', 'श्रद्धालु समीक्षा')}
              </span>
              <h3 className="font-serif text-xl font-bold text-stone-900">
                {t('Review This Sacred Service', 'इस सेवा पर अपने विचार साझा करें')}
              </h3>
            </div>

            {/* Verified Seeker Badge */}
            <div className="flex items-center gap-2 p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span className="font-medium">
                {t('Verified Devotee • Booking Confirmed for ', 'सत्यापित श्रद्धालु • परामर्श रिकॉर्ड उपलब्ध - ')}{title}
              </span>
            </div>

            {/* Error Message if rejected */}
            {reviewError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2 animate-fadeIn">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{reviewError}</span>
              </div>
            )}

            {reviewSubmitted ? (
              <div className="py-8 text-center space-y-2 text-emerald-800">
                <CheckCircle2 className="w-12 h-12 mx-auto text-emerald-600 animate-bounce" />
                <h4 className="font-serif font-bold text-lg">
                  {t('Har Har Mahadev! Review Received', 'हर हर महादेव! समीक्षा प्राप्त हुई')}
                </h4>
                <p className="text-xs text-stone-600">
                  {t(
                    'May Bhagwan Vishwanath bless you with peace and prosperity.',
                    'भगवान विश्वनाथ आप पर सदैव कृपा बनाए रखें।'
                  )}
                </p>
              </div>
            ) : (
              <form onSubmit={handleReviewSubmit} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-stone-700">
                    {t('Your Sacred Rating', 'आपकी रेटिंग')}
                  </label>
                  <div className="flex gap-1 text-amber-400">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        type="button"
                        key={star}
                        onClick={() => setReviewRating(star)}
                        className="p-1 hover:scale-110 transition-transform cursor-pointer"
                      >
                        <Star
                          className={`w-6 h-6 ${star <= reviewRating
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-stone-300'
                            }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-stone-700">
                      {t('Your Name', 'आपका नाम')} *
                    </label>
                    <input
                      type="text"
                      required
                      value={reviewerName}
                      onChange={(e) => setReviewerName(e.target.value)}
                      placeholder={t('e.g. Rameshwar Sharma', 'उदा. रामेश्वर शर्मा')}
                      className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-xs text-stone-800 focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-stone-700">
                      {t('City / State', 'शहर / राज्य')}
                    </label>
                    <input
                      type="text"
                      value={reviewerCity}
                      onChange={(e) => setReviewerCity(e.target.value)}
                      placeholder={t('e.g. Varanasi, UP', 'उदा. वाराणसी')}
                      className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-xs text-stone-800 focus:outline-none focus:border-amber-500"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-stone-700">
                    {t('Your Experience / Feedback', 'आपका अनुभव')} *
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    placeholder={t(
                      'Describe your experience with Guruji...',
                      'गुरुजी के परामर्श से आपको क्या लाभ हुआ...'
                    )}
                    className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-xs text-stone-800 focus:outline-none focus:border-amber-500 resize-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={reviewSubmitting}
                  className={`shine shine-lg w-full py-3 rounded-full bg-[#79243b] hover:bg-[#621b2e] border-[1.5px] border-[#F5C252] hover:border-[#FFEAA0] shadow-[0_0_12px_rgba(245,194,82,0.35)] hover:shadow-[0_0_18px_rgba(245,194,82,0.6)] text-xs font-bold hover:scale-101 transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-75 ${reviewSubmitting ? 'shine--loading' : ''}`}
                >
                  <Send className="w-4 h-4 text-[#F5C252]" />
                  <span className="text-shiny-gold">
                    {reviewSubmitting
                      ? t('Verifying & Submitting...', 'सत्यापन व प्रेषण जारी...')
                      : t('Submit Review', 'समीक्षा भेजें')}
                  </span>
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ================= DEVOTEE ELIGIBILITY NOTICE MODAL ================= */}
      {eligibilityNoticeOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="relative w-full max-w-md bg-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-amber-300 text-stone-800 space-y-5 text-center">
            <button
              type="button"
              onClick={() => setEligibilityNoticeOpen(false)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-stone-600 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="w-14 h-14 rounded-full bg-amber-50 border border-amber-200 flex items-center justify-center mx-auto text-[#881337] shadow-inner">
              {eligibilityNoticeType === 'unauthenticated' ? (
                <Lock className="w-7 h-7 text-[#881337]" />
              ) : (
                <ShieldCheck className="w-7 h-7 text-[#881337]" />
              )}
            </div>

            <div className="space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-widest text-amber-700 block">
                {t('Verified Devotee Policy', 'सत्यापित श्रद्धालु नीति')}
              </span>
              <h3 className="font-serif text-xl font-bold text-stone-900">
                {eligibilityNoticeType === 'unauthenticated'
                  ? t('Sign-In Required to Review', 'समीक्षा के लिए लॉगिन आवश्यक है')
                  : eligibilityNoticeType === 'no_purchases'
                    ? t('Verified Devotees Only', 'केवल सत्यापित श्रद्धालुओं हेतु')
                    : t('Service Not Availed Yet', 'यह सेवा अभी तक नहीं ली गई है')}
              </h3>
              <p className="text-xs text-stone-600 leading-relaxed max-w-sm mx-auto">
                {eligibilityNoticeType === 'unauthenticated'
                  ? t(
                    'To preserve sacred authenticity, only devotees who have availed this service or purchased consecrated items may share a review. Please sign in to verify your appointments.',
                    'वैदिक अनुभवों की पवित्रता और सत्यता बनाए रखने के लिए केवल वही श्रद्धालु समीक्षा लिख सकते हैं जिन्होंने यह सेवा ली हो। कृपया अपने परामर्श को सत्यापित करने के लिए लॉगिन करें।'
                  )
                  : eligibilityNoticeType === 'no_purchases'
                    ? t(
                      'Review submissions are strictly reserved for devotees who have personally availed our services or ordered sacred products. You have not booked any consultations or placed orders yet.',
                      'समीक्षाएं केवल उन श्रद्धालुओं के लिए हैं जिन्होंने हमारी सेवाओं या सिद्ध उत्पादों का लाभ लिया हो। आपके खाते में अभी तक कोई परामर्श या ऑर्डर नहीं है।'
                    )
                    : t(
                      `You can only write reviews for services or products that you have personally booked and received. Our records indicate you have not availed "${title}" yet.`,
                      `आप केवल उन्हीं सेवाओं या उत्पादों की समीक्षा लिख सकते हैं जो आपने व्यक्तिगत रूप से ली हों। हमारे रिकॉर्ड के अनुसार आपने अभी तक "${title}" का परामर्श नहीं लिया है।`
                    )}
              </p>
            </div>

            <div className="pt-2 flex flex-col gap-2.5">
              {eligibilityNoticeType === 'unauthenticated' ? (
                <Link
                  href={`/login?redirect=${encodeURIComponent('/services/' + service.id)}`}
                  className="shine shine-lg w-full py-3 rounded-full bg-[#79243b] hover:bg-[#621b2e] border-[1.5px] border-[#F5C252] hover:border-[#FFEAA0] shadow-[0_0_12px_rgba(245,194,82,0.35)] hover:shadow-[0_0_18px_rgba(245,194,82,0.6)] text-xs font-bold hover:scale-[1.01] transition-all flex items-center justify-center gap-2"
                >
                  <span className="text-shiny-gold">{t('Sign In to Verify Account', 'सत्यापन हेतु लॉगिन करें')}</span>
                  <ArrowRight className="w-4 h-4 text-[#F5C252]" />
                </Link>
              ) : eligibilityNoticeType === 'no_purchases' ? (
                <Link
                  href={bookingHref}
                  onClick={() => setEligibilityNoticeOpen(false)}
                  className="shine shine-lg w-full py-3 rounded-full bg-[#79243b] hover:bg-[#621b2e] border-[1.5px] border-[#F5C252] hover:border-[#FFEAA0] shadow-[0_0_12px_rgba(245,194,82,0.35)] hover:shadow-[0_0_18px_rgba(245,194,82,0.6)] text-xs font-bold hover:scale-[1.01] transition-all flex items-center justify-center gap-2"
                >
                  <span className="text-shiny-gold">{isFree ? t('Claim Free Slot Now', 'निःशुल्क परामर्श बुक करें') : t('Book Appointment Now', 'परामर्श अभी बुक करें')}</span>
                  <ArrowRight className="w-4 h-4 text-[#F5C252]" />
                </Link>
              ) : (
                <>
                  <Link
                    href={bookingHref}
                    onClick={() => setEligibilityNoticeOpen(false)}
                    className="shine shine-lg w-full py-3 rounded-full bg-[#79243b] hover:bg-[#621b2e] border-[1.5px] border-[#F5C252] hover:border-[#FFEAA0] shadow-[0_0_12px_rgba(245,194,82,0.35)] hover:shadow-[0_0_18px_rgba(245,194,82,0.6)] text-xs font-bold hover:scale-[1.01] transition-all flex items-center justify-center gap-2"
                  >
                    <span className="text-shiny-gold">{isFree ? t('Claim Free Slot for This Service', 'इस सेवा का निःशुल्क स्लॉट लें') : t('Book This Service Now', 'यह सेवा अभी बुक करें')}</span>
                    <ArrowRight className="w-4 h-4 text-[#F5C252]" />
                  </Link>
                  <Link
                    href="/dashboard?tab=consultations"
                    className="w-full py-2.5 rounded-full border border-stone-300 text-stone-700 hover:bg-stone-50 text-xs font-semibold transition-colors flex items-center justify-center gap-2"
                  >
                    <span>{t('View My Booked Consultations', 'मेरे बुक किए गए परामर्श देखें')}</span>
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================= STICKY MOBILE BOOKING BAR ================= */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-amber-200/80 px-4 py-3 shadow-xl flex items-center justify-between gap-3">
        <div>
          <span className="text-[10px] text-stone-500 uppercase font-bold block leading-none">
            {t('Dakshina', 'न्योछावर')}
          </span>
          <span
            className={`text-lg font-black ${isFree ? 'text-emerald-700' : 'text-[#881337]'}`}
          >
            {language === 'hi' && isFree ? '100% निःशुल्क' : service.price}
          </span>
        </div>

        <Link
          href={bookingHref}
          onClick={() => {
            if (typeof window !== 'undefined') {
              window.dispatchEvent(
                new CustomEvent('astro_reset_booking', {
                  detail: { serviceId: service.id },
                })
              );
            }
          }}
          className="flex-1 py-2.5 px-4 rounded-full bg-[#79243b] hover:bg-[#621b2e] border-[1.5px] border-[#F5C252] hover:border-[#FFEAA0] shadow-[0_0_12px_rgba(245,194,82,0.35)] hover:shadow-[0_0_18px_rgba(245,194,82,0.6)] text-xs font-bold flex items-center justify-center gap-1.5 active:scale-95 transition-all text-center"
        >
          <span className="text-shiny-gold">{isFree ? t('Claim Free Slot', 'निःशुल्क बुक करें') : t('Book Appointment', 'परामर्श बुक करें')}</span>
          <ArrowRight className="w-3.5 h-3.5 text-[#F5C252]" />
        </Link>
      </div>

      <Footer />
    </div>
  );
}
