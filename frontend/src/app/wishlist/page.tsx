'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { Navbar } from '../../components/Navbar';
import { Footer } from '../../components/Footer';
import { PRODUCTS_CATALOG, ProductItem, formatTitleCase } from '../../data/products';
import { useWishlist } from '../../context/WishlistContext';
import { useCart, parsePriceNumber } from '../../context/CartContext';
import { useLanguage } from '../../context/LanguageContext';
import { useSocketEvent } from '../../context/SocketContext';
import {
  Heart,
  ShoppingCart,
  Trash2,
  ArrowRight,
  Sparkles,
  ShieldCheck,
  Star,
  Check,
  ChevronRight,
  ArrowLeft,
  Gem,
  Award,
} from 'lucide-react';

export default function WishlistPage() {
  const router = useRouter();
  const { language, t } = useLanguage();
  const { wishlistIds, removeFromWishlist, clearWishlist, toggleWishlist, isInitialized } = useWishlist();
  const { addItem } = useCart();

  const [mounted, setMounted] = useState(false);
  const [catalogProducts, setCatalogProducts] = useState<ProductItem[]>(PRODUCTS_CATALOG);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [addedItemIds, setAddedItemIds] = useState<Set<string>>(new Set());
  const [addingAll, setAddingAll] = useState(false);

  const backendUrl = (process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5001/api').replace(
    /\/api\/?$/,
    ''
  );

  const fetchCatalogProducts = React.useCallback(async () => {
    try {
      const res = await fetch(`${backendUrl}/api/products?limit=200&lang=${language}`, {
        cache: 'no-store',
      });
      if (res.ok) {
        const json = await res.json();
        const rawItems: ProductItem[] = Array.isArray(json.data) ? json.data : [];
        if (rawItems.length > 0) {
          setCatalogProducts(rawItems);
        }
      }
    } catch {
      // Keep fallback PRODUCTS_CATALOG
    } finally {
      setCatalogLoading(false);
    }
  }, [backendUrl, language]);

  useEffect(() => {
    setMounted(true);
    fetchCatalogProducts();
  }, [fetchCatalogProducts]);

  useSocketEvent('products:changed', () => {
    fetchCatalogProducts();
  });

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((cur) => (cur === msg ? null : cur));
    }, 2800);
  };

  // Resolve full product items for all wishlisted IDs from live catalog
  const wishlistedProducts = useMemo(() => {
    if (!mounted || !isInitialized) return [];
    const liveMatched = catalogProducts.filter((prod) => wishlistIds.has(prod.id));
    const matchedIds = new Set(liveMatched.map((p) => p.id));
    const fallbackMatched = PRODUCTS_CATALOG.filter(
      (prod) => wishlistIds.has(prod.id) && !matchedIds.has(prod.id)
    );
    return [...liveMatched, ...fallbackMatched];
  }, [mounted, isInitialized, wishlistIds, catalogProducts]);

  // Handle single item add to cart
  const handleAddToCart = (product: ProductItem) => {
    const numericPrice = parsePriceNumber(product.price);
    addItem({
      id: product.id,
      name: product.name,
      nameHi: product.nameHi,
      tag: product.tag,
      tagHi: product.tagHi,
      price: numericPrice,
      priceFormatted: product.price,
      originalPriceFormatted: product.originalPrice,
      image: product.image,
      category: product.category,
      quantity: 1,
      stockCount: product.stock ?? 10,
    });

    setAddedItemIds((prev) => new Set(prev).add(product.id));
    setTimeout(() => {
      setAddedItemIds((prev) => {
        const next = new Set(prev);
        next.delete(product.id);
        return next;
      });
    }, 1800);

    const prodName = language === 'hi' && product.nameHi ? product.nameHi : product.name;
    showToast(t(`${prodName} added to your Cart.`, `${prodName} आपके कार्ट में जोड़ दिया गया।`));

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('astro_cart_item_added'));
    }
  };

  // Move all wishlisted items into cart
  const handleAddAllToCart = () => {
    if (wishlistedProducts.length === 0) return;
    setAddingAll(true);

    wishlistedProducts.forEach((product) => {
      const numericPrice = parsePriceNumber(product.price);
      addItem({
        id: product.id,
        name: product.name,
        nameHi: product.nameHi,
        tag: product.tag,
        tagHi: product.tagHi,
        price: numericPrice,
        priceFormatted: product.price,
        originalPriceFormatted: product.originalPrice,
        image: product.image,
        category: product.category,
        quantity: 1,
        stockCount: product.stock ?? 10,
      });
    });

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('astro_cart_item_added'));
    }

    setTimeout(() => {
      setAddingAll(false);
      showToast(
        t(
          `All ${wishlistedProducts.length} items moved to your Cart.`,
          `सभी ${wishlistedProducts.length} उत्पाद आपके कार्ट में जोड़ दिए गए।`
        )
      );
    }, 600);
  };

  // Popular recommended items when wishlist is empty or small
  const recommendedProducts = useMemo(() => {
    return catalogProducts.filter((p) => !wishlistIds.has(p.id)).slice(0, 4);
  }, [wishlistIds, catalogProducts]);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F2] text-[#3B1E22]">
      <Navbar />

      {/* Toast Feedback */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-24 left-1/2 -translate-x-1/2 z-[100] px-5 py-3 rounded-full bg-[#5B0D15] text-[#FFFDF9] text-xs sm:text-sm font-semibold shadow-2xl border border-amber-300/40 flex items-center gap-2.5 animate-fadeIn"
          style={{
            boxShadow: '0 16px 36px -4px rgba(91, 13, 21, 0.4), 0 4px 12px -2px rgba(0, 0, 0, 0.1)',
          }}
        >
          <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-28 sm:pt-32 pb-20">
        {/* Breadcrumb Navigation */}
        <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-2 text-xs text-stone-500">
          <Link href="/" className="hover:text-[#94170F] transition-colors">
            {t('Home', 'होम')}
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-stone-400" />
          <Link href="/products" className="hover:text-[#94170F] transition-colors">
            {t('Spiritual Store', 'अध्यात्म स्टोर')}
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-stone-400" />
          <span className="font-semibold text-[#94170F]">{t('Wishlist', 'विशलिस्ट')}</span>
        </nav>

        {/* Page Header Banner */}
        <header className="relative bg-gradient-to-br from-[#FFF9F2] via-[#FFF3E8] to-[#FCE8DC] rounded-3xl p-6 sm:p-10 border border-amber-200/80 shadow-md overflow-hidden mb-10">
          {/* Subtle background glow */}
          <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 rounded-full bg-amber-400/10 blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-0 -ml-16 -mb-16 w-64 h-64 rounded-full bg-rose-400/10 blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#94170F]/10 border border-[#94170F]/20 text-[#94170F] text-xs font-bold uppercase tracking-wider mb-3">
                <Heart className="w-3.5 h-3.5 fill-[#94170F]" />
                <span>{t('Devotee Sanctuary', 'भक्त विशलिस्ट')}</span>
              </div>
              <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-[#3B1E22] tracking-tight font-serif">
                {t('Your Sacred Wishlist', 'आपकी पवित्र विशलिस्ट')}
              </h1>
              <p className="mt-2 text-xs sm:text-sm text-stone-600 max-w-2xl leading-relaxed">
                {t(
                  'Curated collection of 100% authentic, lab-certified gemstones, sacred Rudraksha beads, and Vedic talismans energized with Vedic mantras in Varanasi.',
                  'वाराणसी में वैदिक मंत्रों से अभिमंत्रित 100% प्रामाणिक, लैब प्रमाणित रत्न, पवित्र रुद्राक्ष और वैदिक ताबीजों का आपका व्यक्तिगत संग्रह।'
                )}
              </p>
            </div>

            {/* Quick Summary Pill & Actions */}
            {mounted && wishlistedProducts.length > 0 && (
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <div className="px-4 py-2.5 rounded-2xl bg-white/90 border border-amber-300/80 shadow-xs text-xs font-bold text-[#5B0D15]">
                  <span>{wishlistedProducts.length}</span>{' '}
                  <span className="text-stone-500 font-normal">
                    {t(
                      wishlistedProducts.length === 1 ? 'Sacred Item' : 'Sacred Items',
                      'पवित्र वस्तुएं'
                    )}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleAddAllToCart}
                  disabled={addingAll}
                  className={`shine shine-md px-5 py-2.5 rounded-2xl bg-gradient-to-r from-[#94170F] to-[#78120B] hover:from-[#78120B] hover:to-[#5B0D15] text-white text-xs sm:text-sm font-bold shadow-md hover:shadow-lg transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50 ${addingAll ? 'shine--loading' : ''}`}
                >
                  <ShoppingCart className="w-4 h-4" />
                  <span>
                    {addingAll
                      ? t('Adding...', 'जोड़ रहे हैं...')
                      : t('Add All to Cart', 'सभी को कार्ट में डालें')}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (
                      window.confirm(
                        t(
                          'Are you sure you want to clear your wishlist?',
                          'क्या आप अपनी विशलिस्ट खाली करना चाहते हैं?'
                        )
                      )
                    ) {
                      clearWishlist();
                      showToast(t('Wishlist cleared.', 'विशलिस्ट खाली कर दी गई है।'));
                    }
                  }}
                  className="px-3.5 py-2.5 rounded-2xl bg-stone-100 hover:bg-rose-50 text-stone-600 hover:text-rose-700 text-xs font-semibold border border-stone-200 hover:border-rose-200 transition-colors flex items-center gap-1.5 cursor-pointer"
                  title={t('Clear all items', 'सभी हटाएं')}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{t('Clear All', 'सब हटाएं')}</span>
                </button>
              </div>
            )}
          </div>
        </header>

        {/* Content Section */}
        {!mounted || catalogLoading ? (
          <div className="py-20 flex justify-center items-center">
            <div className="w-8 h-8 rounded-full border-2 border-amber-600 border-t-transparent animate-spin" />
          </div>
        ) : wishlistedProducts.length === 0 ? (
          /* Empty State */
          <div className="bg-white/95 backdrop-blur-xl rounded-3xl border border-amber-200/90 shadow-sm p-8 sm:p-14 text-center max-w-2xl mx-auto my-8">
            <div className="w-20 h-20 rounded-full bg-gradient-to-br from-[#FFF0DB] to-[#FFE3D1] border border-amber-300/80 flex items-center justify-center mx-auto mb-6 shadow-sm">
              <Heart className="w-9 h-9 text-[#94170F] stroke-[1.8]" />
            </div>

            <h2 className="text-xl sm:text-2xl font-bold text-[#3B1E22] font-serif mb-3">
              {t('Your Sacred Wishlist is Empty', 'आपकी पवित्र विशलिस्ट अभी खाली है')}
            </h2>
            <p className="text-xs sm:text-sm text-stone-600 max-w-md mx-auto mb-8 leading-relaxed">
              {t(
                "You haven't saved any divine products to your wishlist yet. Explore our energised gemstones, consecrated Rudrakshas, and sacred Yantras to bring divine grace into your life.",
                'आपने अभी तक अपनी विशलिस्ट में कोई उत्पाद नहीं जोड़ा है। अपने जीवन में दैवीय कृपा लाने के लिए हमारे अभिमंत्रित रत्नों, पवित्र रुद्राक्ष और यंत्रों को देखें।'
              )}
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link
                href="/products"
                className="shine shine-lg w-full sm:w-auto px-6 py-3 rounded-2xl bg-gradient-to-r from-[#94170F] to-[#78120B] hover:from-[#78120B] hover:to-[#5B0D15] text-white font-bold text-xs sm:text-sm shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 group cursor-pointer"
              >
                <span>{t('Explore Consecrated Store', 'पवित्र स्टोर देखें')}</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </Link>
              <Link
                href="/services"
                className="shine shine-lg shine-light w-full sm:w-auto px-6 py-3 rounded-2xl bg-amber-50 hover:bg-amber-100 text-[#5B0D15] font-bold text-xs sm:text-sm border border-amber-300 transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>{t('Browse Vedic Poojas', 'वैदिक पूजा सेवाएं देखें')}</span>
              </Link>
            </div>
          </div>
        ) : (
          /* Products Grid matching Shop / Products card design */
          <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-6">
            {wishlistedProducts.map((product) => {
              const isAdded = addedItemIds.has(product.id);
              const prodName = language === 'hi' && product.nameHi ? product.nameHi : product.name;
              const prodDesc = (language === 'hi' && product.descHi ? product.descHi : product.desc) || product.tag || '';
              const itemPriceNum = parsePriceNumber(product.price);
              const formattedPrice = `₹${itemPriceNum.toLocaleString('en-IN')}`;

              return (
                <div
                  key={product.id}
                  className="stagger-card group relative pt-2 pb-2 h-full"
                >
                  <div className="astro-product-card w-full h-full rounded-2xl bg-[#FFF5EE] border border-stone-200/70 group-hover:border-stone-300 overflow-hidden flex flex-col justify-between shadow-xs">
                    {/* Top: Image Area */}
                    <div className="relative mx-2.5 mt-2.5 aspect-[6/5] rounded-xl bg-[#FFFDF9] overflow-hidden">
                      <Link href={`/products/${product.id}`} className="block w-full h-full rounded-xl">
                        <Image
                          src={product.image}
                          alt={prodName}
                          fill
                          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                          className="astro-product-card__img object-cover"
                          loading="lazy"
                        />
                      </Link>

                      {/* Top-Right Remove from Wishlist Heart */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          removeFromWishlist(product.id);
                          showToast(
                            t(
                              `${prodName} removed from Wishlist.`,
                              `${prodName} आपकी विशलिस्ट से हटा दिया गया।`
                            )
                          );
                        }}
                        className="astro-product-card__heart absolute top-2.5 right-2.5 z-10 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white/95 backdrop-blur-xs border border-[#94170F] flex items-center justify-center text-[#94170F] shadow-xs cursor-pointer"
                        aria-label={t('Remove from wishlist', 'विशलिस्ट से हटाएं')}
                        title={t('Remove from wishlist', 'विशलिस्ट से हटाएं')}
                      >
                        <Heart className="w-4 h-4 fill-[#94170F] text-[#94170F]" />
                      </button>
                    </div>

                    {/* Bottom: Product Information Area */}
                    <div className="px-2.5 pt-2 pb-2.5 md:px-3.5 md:pt-2.5 md:pb-3.5 flex flex-col flex-1 bg-[#FFF5EE]">
                      <div>
                        <Link href={`/products/${product.id}`} className="block">
                          <h4
                            className="font-sans font-semibold md:font-medium uppercase tracking-[0.04em] md:tracking-[0.09em] text-[12.5px] md:text-[14px] text-[#9E7B3E] transition-colors line-clamp-2 leading-[1.25] md:leading-snug"
                            style={{ fontFamily: '"Inter", -apple-system, BlinkMacSystemFont, sans-serif' }}
                          >
                            {formatTitleCase(prodName)}
                          </h4>
                        </Link>

                        <p className="text-[12px] md:text-[13px] text-[#6B4A55] line-clamp-2 mt-1 md:mt-0.5 leading-[1.4] md:leading-snug">
                          {prodDesc}
                        </p>
                      </div>

                      <div className="mt-auto pt-2 flex flex-col md:flex-row md:items-center md:justify-between gap-2">
                        <div className="flex items-baseline gap-1.5 font-ember">
                          <span className="font-ember text-[16px] font-bold md:text-[22px] md:font-medium leading-none [font-variant-numeric:lining-nums_tabular-nums] bg-gradient-to-r from-[#8A6114] via-[#D49B2A] to-[#9E7018] bg-clip-text text-transparent drop-shadow-[0_1px_1px_rgba(244,185,67,0.35)]">
                            {formattedPrice}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleAddToCart(product)}
                          aria-label={t('Buy now', 'अभी खरीदें')}
                          className={`astro-product-card__cart-btn shine inline-flex items-center justify-center rounded-full border-[1.5px] w-full md:w-[104px] h-[40px] md:h-[36px] cursor-pointer shrink-0 transition-all ${
                            isAdded
                              ? 'bg-emerald-600 border-emerald-500 text-white'
                              : 'bg-[#79243b] border-[#F5C252] hover:border-[#FFEAA0] text-[#F5C252] shadow-[0_0_10px_rgba(245,194,82,0.35)] hover:shadow-[0_0_16px_rgba(245,194,82,0.6)]'
                          }`}
                        >
                          {isAdded ? (
                            <span className="relative z-10 font-bold text-[13px] tracking-wide flex items-center gap-1">
                              <Check className="w-3.5 h-3.5" />
                              <span>{t('Added', 'जोड़ा')}</span>
                            </span>
                          ) : (
                            <span className="relative z-10 text-shiny-gold font-bold text-[14px] tracking-wide">
                              {t('Buy', 'खरीदें')}
                            </span>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Recommended Items Section (Appears when Wishlist has items or is empty) */}
        {mounted && recommendedProducts.length > 0 && (
          <section className="mt-16 pt-12 border-t border-amber-200/60">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-8">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#94170F]">
                  {t('Sacred Recommendations', 'पवित्र सुझाव')}
                </span>
                <h3 className="text-xl sm:text-2xl font-bold text-[#3B1E22] font-serif mt-1">
                  {t('Divine Talismans You May Seek', 'दैवीय वस्तुएं जो आपको प्रिय लग सकती हैं')}
                </h3>
              </div>
              <Link
                href="/products"
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#94170F] hover:text-[#5B0D15] group"
              >
                <span>{t('View Complete Sacred Store', 'पूरा पवित्र स्टोर देखें')}</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </Link>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
              {recommendedProducts.map((item) => {
                const prodName = language === 'hi' && item.nameHi ? item.nameHi : item.name;
                const prodDesc = (language === 'hi' && item.descHi ? item.descHi : item.desc) || item.tag || '';
                const itemPriceNum = parsePriceNumber(item.price);
                const formattedPrice = `₹${itemPriceNum.toLocaleString('en-IN')}`;
                const isWishlisted = wishlistIds.has(item.id);
                return (
                  <div
                    key={item.id}
                    className="stagger-card group relative pt-2 pb-2 h-full"
                  >
                    <div className="astro-product-card w-full h-full rounded-2xl bg-[#FFF5EE] border border-stone-200/70 group-hover:border-stone-300 overflow-hidden flex flex-col justify-between shadow-xs">
                      <div className="relative mx-2.5 mt-2.5 aspect-[6/5] rounded-xl bg-[#FFFDF9] overflow-hidden">
                        <Link href={`/products/${item.id}`} className="block w-full h-full rounded-xl">
                          <Image
                            src={item.image}
                            alt={prodName}
                            fill
                            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                            className="astro-product-card__img object-cover"
                          />
                        </Link>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            toggleWishlist(item.id, prodName);
                            showToast(
                              t(
                                `${prodName} added to your Wishlist.`,
                                `${prodName} आपकी विशलिस्ट में जोड़ दिया गया।`
                              )
                            );
                          }}
                          className={`astro-product-card__heart absolute top-2.5 right-2.5 z-10 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white/95 backdrop-blur-xs border border-[#E9BD83] flex items-center justify-center text-[#94170F] shadow-xs cursor-pointer ${
                            isWishlisted ? 'border-[#94170F] shadow-sm' : ''
                          }`}
                          aria-label="Add to Wishlist"
                          title="Add to Wishlist"
                        >
                          <Heart className={`w-4 h-4 transition-all duration-300 ${isWishlisted ? 'fill-[#94170F] text-[#94170F]' : 'text-[#94170F]'}`} />
                        </button>
                      </div>

                      <div className="px-2.5 pt-2 pb-2.5 md:px-3.5 md:pt-2.5 md:pb-3.5 flex flex-col flex-1 bg-[#FFF5EE]">
                        <div>
                          <Link href={`/products/${item.id}`} className="block">
                            <h4
                              className="font-sans font-semibold md:font-medium uppercase tracking-[0.04em] md:tracking-[0.09em] text-[12.5px] md:text-[14px] text-[#9E7B3E] transition-colors line-clamp-2 leading-[1.25] md:leading-snug"
                              style={{ fontFamily: '"Inter", -apple-system, BlinkMacSystemFont, sans-serif' }}
                            >
                              {formatTitleCase(prodName)}
                            </h4>
                          </Link>
                          <p className="text-[12px] md:text-[13px] text-[#6B4A55] line-clamp-2 mt-1 md:mt-0.5 leading-[1.4] md:leading-snug">
                            {prodDesc}
                          </p>
                        </div>

                        <div className="mt-auto pt-2 flex flex-col md:flex-row md:items-center md:justify-between gap-2">
                          <div className="flex items-baseline gap-1.5 font-ember">
                            <span className="font-ember text-[16px] font-bold md:text-[22px] md:font-medium leading-none [font-variant-numeric:lining-nums_tabular-nums] bg-gradient-to-r from-[#8A6114] via-[#D49B2A] to-[#9E7018] bg-clip-text text-transparent drop-shadow-[0_1px_1px_rgba(244,185,67,0.35)]">
                              {formattedPrice}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleAddToCart(item)}
                            aria-label={t('Buy now', 'अभी खरीदें')}
                            className="astro-product-card__cart-btn shine inline-flex items-center justify-center rounded-full bg-[#79243b] border-[1.5px] border-[#F5C252] md:hover:border-[#FFEAA0] w-full md:w-[104px] h-[40px] md:h-[36px] text-[#F5C252] shadow-[0_0_10px_rgba(245,194,82,0.35)] md:hover:shadow-[0_0_16px_rgba(245,194,82,0.6)] active:scale-95 cursor-pointer shrink-0"
                          >
                            <span className="relative z-10 text-shiny-gold font-bold text-[14px] tracking-wide">
                              {t('Buy', 'खरीदें')}
                            </span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </main>

      <Footer />
    </div>
  );
}
