'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { ArrowRight, Heart, History, Minus, Plus, ShoppingCart } from 'lucide-react';
import { ProductItem, getConciseProductDesc } from '../data/products';
import { useLanguage } from '../context/LanguageContext';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { fetchRecentlyViewed, getRecentlyViewedIdsClient, recordProductViewClient } from '../lib/productsApi';

function formatTitleCase(str: string): string {
  if (!str) return '';
  return str
    .toLowerCase()
    .split(' ')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

interface PreviouslyViewedSectionProps {
  excludeProductId?: string;
  limit?: number;
  className?: string;
  showIfEmpty?: boolean;
}

export const PreviouslyViewedSection: React.FC<PreviouslyViewedSectionProps> = ({
  excludeProductId,
  limit = 4,
  className = '',
  showIfEmpty = true,
}) => {
  const { t, language } = useLanguage();
  const router = useRouter();
  const { items: cartItems, addItem, updateQuantity, removeItem } = useCart();
  const { isInWishlist, toggleWishlist } = useWishlist();
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [burstingHeartId, setBurstingHeartId] = useState<string | null>(null);

  const loadViewedProducts = useCallback(async () => {
    try {
      const storedIds = getRecentlyViewedIdsClient();
      const filteredIds = excludeProductId
        ? storedIds.filter((id) => id !== excludeProductId)
        : storedIds;

      // Request a few extra items in case excludeProductId is in the results
      const items = await fetchRecentlyViewed(filteredIds, language as 'en' | 'hi', limit + 4);
      const finalItems = excludeProductId
        ? items.filter((item) => item.id !== excludeProductId && item.slug !== excludeProductId)
        : items;

      if (finalItems.length === 0 && !showIfEmpty) {
        setProducts([]);
        setLoading(false);
        return;
      }

      setProducts(finalItems.slice(0, limit));
    } catch (err) {
      console.warn('Failed to load previously viewed products:', err);
    } finally {
      setLoading(false);
    }
  }, [excludeProductId, limit, language, showIfEmpty]);

  useEffect(() => {
    loadViewedProducts();

    const handleUpdate = () => {
      loadViewedProducts();
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        loadViewedProducts();
      }
    };

    window.addEventListener('astro-recently-viewed-updated', handleUpdate);
    window.addEventListener('focus', handleUpdate);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('astro-recently-viewed-updated', handleUpdate);
      window.removeEventListener('focus', handleUpdate);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [loadViewedProducts]);

  const handleToggleWishlist = (productId: string, prodName: string) => {
    const wasInWishlist = isInWishlist(productId);
    toggleWishlist(productId, prodName);
    if (!wasInWishlist) {
      setBurstingHeartId(productId);
      setTimeout(() => {
        setBurstingHeartId((prev) => (prev === productId ? null : prev));
      }, 700);
    }
  };

  // If there's no actual browsing history and showIfEmpty is false, don't render empty container
  if (!loading && products.length === 0) {
    return null;
  }

  return (
    <section
      id="previously-viewed-products"
      className={`mt-8 md:mt-12 border-t border-amber-200/50 bg-[#FFE6EC]/25 -mx-3 md:-mx-6 px-4 md:px-6 rounded-3xl py-5 md:py-8 ${className}`}
    >
      <div className="flex items-center justify-between gap-3 mb-4 md:mb-6">
        <div className="min-w-0">
          <span className="text-[12px] md:text-[11px] font-bold uppercase tracking-wider text-[#D97706] flex items-center gap-1.5 mb-1">
            <History className="w-3.5 h-3.5 text-[#D97706] shrink-0" />
            <span>{t('YOUR SACRED BROWSING', 'आपकी पवित्र खोज')}</span>
          </span>
          <h2 className="font-serif text-[24px] leading-[1.2] md:text-3xl font-bold text-stone-900">
            {t('Previously Viewed Products', 'पहले देखे गए उत्पाद')}
          </h2>
        </div>
        <Link
          href="/products"
          className="text-[14px] md:text-xs font-bold text-[#E03E6B] md:hover:underline flex items-center gap-1 group whitespace-nowrap shrink-0 min-h-[44px] md:min-h-0"
        >
          <span>{t('View All', 'सभी देखें')}</span>
          <ArrowRight className="w-3.5 h-3.5 md:group-hover:translate-x-1 transition-transform" />
        </Link>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 lg:gap-5 animate-pulse">
          {[...Array(limit)].map((_, idx) => (
            <div key={idx} className="bg-stone-100 rounded-2xl aspect-square" />
          ))}
        </div>
      ) : (
        <div
          className="flex overflow-x-auto snap-x snap-mandatory gap-3 -mx-4 px-4 pb-1 no-scrollbar [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:grid md:grid-cols-4 md:gap-4 lg:gap-5 md:mx-0 md:px-0 md:overflow-visible"
          style={{ touchAction: 'pan-x pan-y' }}
        >
          {products.map((item, idx) => {
            const prodName = language === 'hi' && item.nameHi ? item.nameHi : formatTitleCase(item.name);
            const isWishlisted = isInWishlist(item.id);
            const cartItem = cartItems.find((ci) => ci.id === item.id);
            const inCartQty = cartItem ? cartItem.quantity : 0;

            const rawPrice = item.price as unknown;
            const formattedPrice =
              typeof rawPrice === 'number'
                ? `₹${(rawPrice as number).toLocaleString('en-IN')}`
                : String(item.price ?? '').startsWith('₹')
                  ? item.price
                  : !isNaN(Number(item.price))
                    ? `₹${Number(item.price).toLocaleString('en-IN')}`
                    : `₹${item.price ?? ''}`;

            const numericPrice =
              typeof rawPrice === 'number'
                ? (rawPrice as number)
                : Number(String(item.price ?? '').replace(/[^0-9.]/g, '')) || 0;

            return (
              <div key={item.id} className="stagger-card group relative shrink-0 snap-start w-[44vw] min-w-[150px] max-w-[190px] md:w-auto md:min-w-0 md:max-w-none py-0 md:py-2 h-full">
                <div className="astro-product-card box-border w-full h-full p-2.5 md:p-0 rounded-2xl bg-[#FFF5EE] border border-stone-200/70 md:group-hover:border-stone-300 overflow-hidden flex flex-col shadow-xs">
                  {/* Top: Image Area */}
                  <div className="relative mx-0 mt-0 md:mx-2.5 md:mt-2.5 aspect-square md:aspect-[6/5] rounded-xl bg-[#FFFDF9] overflow-hidden shrink-0">
                    <Link
                      href={`/products/${item.slug || item.id}`}
                      onClick={() => recordProductViewClient(item.id)}
                      className="block w-full h-full rounded-xl"
                    >
                      <Image
                        src={item.image}
                        alt={prodName}
                        fill
                        sizes="(max-width: 767px) 50vw, (max-width: 1024px) 33vw, 25vw"
                        loading={idx < 2 ? 'eager' : 'lazy'}
                        className="astro-product-card__img object-cover"
                      />
                    </Link>

                    {/* Top-Right Floating Wishlist Heart */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        handleToggleWishlist(item.id, prodName);
                      }}
                      className={`astro-product-card__heart absolute top-1.5 right-1.5 md:top-2.5 md:right-2.5 z-10 w-8 h-8 rounded-full bg-white/95 backdrop-blur-xs border border-[#E9BD83] flex items-center justify-center text-[#94170F] shadow-xs cursor-pointer before:content-[''] before:absolute before:-inset-1.5 ${
                        burstingHeartId === item.id ? 'border-[#94170F] shadow-sm' : ''
                      }`}
                      aria-label="Save to Wishlist"
                    >
                      {burstingHeartId === item.id && (
                        <span className="absolute inset-0 rounded-full border-2 border-[#94170F]/50 animate-heart-ring pointer-events-none" />
                      )}
                      <Heart
                        className={`w-4 h-4 transition-all duration-300 ${
                          isWishlisted ? 'fill-[#94170F] text-[#94170F]' : 'text-[#94170F]'
                        } ${burstingHeartId === item.id ? 'animate-heart-pop' : ''}`}
                      />
                      {burstingHeartId === item.id && (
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
                      <Link
                        href={`/products/${item.slug || item.id}`}
                        onClick={() => recordProductViewClient(item.id)}
                        className="block"
                      >
                        <h4
                          className="font-sans font-semibold md:font-medium uppercase tracking-[0.04em] md:tracking-[0.09em] text-[12.5px] md:text-[14px] text-[#9E7B3E] transition-colors line-clamp-2 leading-[1.25] md:leading-snug"
                          style={{ fontFamily: '"Inter", -apple-system, BlinkMacSystemFont, sans-serif' }}
                        >
                          {prodName}
                        </h4>
                      </Link>

                      <p className="text-[12px] md:text-[13px] text-[#6B4A55] line-clamp-2 mt-1 md:mt-0.5 leading-[1.4] md:leading-snug">
                        {getConciseProductDesc(item, undefined, language)}
                      </p>
                    </div>

                    {/* Price & Add to Cart Button */}
                    <div className="mt-auto pt-2 flex flex-col md:flex-row md:items-center md:justify-between gap-2">
                      <div className="flex items-baseline gap-1.5 font-ember">
                        <span className="font-ember text-[16px] font-bold md:text-[22px] md:font-medium leading-none [font-variant-numeric:lining-nums_tabular-nums] bg-gradient-to-r from-[#8A6114] via-[#D49B2A] to-[#9E7018] bg-clip-text text-transparent drop-shadow-[0_1px_1px_rgba(244,185,67,0.35)]">
                          {formattedPrice}
                        </span>
                      </div>

                      {inCartQty > 0 ? (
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
                                removeItem(item.id);
                              } else {
                                updateQuantity(item.id, inCartQty - 1);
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
                              updateQuantity(item.id, inCartQty + 1);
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
                            addItem(item);
                            router.push('/cart');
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
    </section>
  );
};
