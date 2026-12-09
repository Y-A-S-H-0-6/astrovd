'use client';

import { useEffect, useRef } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';

// In-memory cache for ultra-fast, zero-delay scroll position lookups
const scrollPositionCache = new Map<string, number>();

// Storage key prefix for persistence across page refreshes and tab lifetime
const STORAGE_PREFIX = 'astrovd_scroll_pos_';

// Global flag tracking if the current navigation originated from browser Back / Forward (popstate)
let isPopstateNavigation = false;
let pendingPopstateUrl = '';

/**
 * Global History Shield
 * Ensures that any call to window.history.replaceState or pushState preserves Next.js internal
 * router state (__NA, tree, url) so browser Back navigation never panics and redirects to homepage.
 */
if (typeof window !== 'undefined') {
  try {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }

    const origReplaceState = window.history.replaceState;
    window.history.replaceState = function (state: any, unused: string, url?: string | URL | null) {
      const currentState = window.history.state;
      let safeState = state;

      // If state is null, undefined, or an empty/plain object without Next.js metadata,
      // preserve Next.js internal router state (__NA, tree, key)
      if (currentState && typeof currentState === 'object') {
        if (!state || (typeof state === 'object' && !('__NA' in state))) {
          safeState = { ...currentState, ...(state || {}) };
        }
      }

      return origReplaceState.apply(this, [safeState, unused, url]);
    };

    const origPushState = window.history.pushState;
    window.history.pushState = function (state: any, unused: string, url?: string | URL | null) {
      const currentState = window.history.state;
      let safeState = state;

      if (currentState && typeof currentState === 'object') {
        if (!state || (typeof state === 'object' && !('__NA' in state))) {
          safeState = { ...currentState, ...(state || {}) };
        }
      }

      return origPushState.apply(this, [safeState, unused, url]);
    };
  } catch (e) {
    // Graceful fallback for non-standard environments
  }
}

export function ScrollRestoration() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentUrlKeyRef = useRef<string>('');
  const retryTimeoutsRef = useRef<number[]>([]);
  const userInteractedRef = useRef<boolean>(false);

  // Helper to construct normalized URL key
  const getUrlKey = (path: string, search: string) => {
    return `${path}${search ? (search.startsWith('?') ? search : `?${search}`) : ''}`;
  };

  // 1. Listen for popstate events (browser Back and Forward buttons)
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handlePopState = () => {
      isPopstateNavigation = true;
      pendingPopstateUrl = getUrlKey(window.location.pathname, window.location.search);
      userInteractedRef.current = false;
    };

    window.addEventListener('popstate', handlePopState, { passive: true });

    // Cancel pending scroll restorations if user manually scrolls or touches the screen
    const handleUserInteraction = () => {
      userInteractedRef.current = true;
      if (retryTimeoutsRef.current.length > 0) {
        retryTimeoutsRef.current.forEach((t) => clearTimeout(t));
        retryTimeoutsRef.current = [];
      }
    };

    window.addEventListener('wheel', handleUserInteraction, { passive: true });
    window.addEventListener('touchstart', handleUserInteraction, { passive: true });
    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Space', 'Home', 'End'].includes(e.code)) {
        handleUserInteraction();
      }
    }, { passive: true });

    return () => {
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('wheel', handleUserInteraction);
      window.removeEventListener('touchstart', handleUserInteraction);
    };
  }, []);

  // 2. Continuous scroll position tracking for the current active page
  useEffect(() => {
    if (typeof window === 'undefined') return;

    let rafId: number | null = null;

    const handleScroll = () => {
      if (rafId !== null) return;

      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        const currentPath = window.location.pathname;
        const currentSearch = window.location.search;
        const key = getUrlKey(currentPath, currentSearch);
        const y = window.scrollY || document.documentElement.scrollTop || 0;

        scrollPositionCache.set(key, y);
        try {
          sessionStorage.setItem(`${STORAGE_PREFIX}${key}`, String(y));
        } catch (e) {}
      });
    };

    window.addEventListener('scroll', handleScroll, { passive: true });

    // Save on tab switch or before unload
    const handleBeforeUnload = () => {
      const key = getUrlKey(window.location.pathname, window.location.search);
      const y = window.scrollY || document.documentElement.scrollTop || 0;
      scrollPositionCache.set(key, y);
      try {
        sessionStorage.setItem(`${STORAGE_PREFIX}${key}`, String(y));
      } catch (e) {}
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    window.addEventListener('pagehide', handleBeforeUnload);

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('pagehide', handleBeforeUnload);
    };
  }, []);

  // 3. Coordinate navigation and scroll restoration whenever pathname or search params change
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const searchStr = searchParams ? searchParams.toString() : '';
    const currentKey = getUrlKey(pathname, searchStr);
    currentUrlKeyRef.current = currentKey;

    // Clear previous scheduled retries
    retryTimeoutsRef.current.forEach((t) => clearTimeout(t));
    retryTimeoutsRef.current = [];

    const isBackForward = isPopstateNavigation;
    isPopstateNavigation = false; // Reset flag

    if (isBackForward) {
      // BACK / FORWARD NAVIGATION: Restore saved scroll position
      const savedYStr = sessionStorage.getItem(`${STORAGE_PREFIX}${currentKey}`);
      const savedY = scrollPositionCache.get(currentKey) ?? (savedYStr ? Number(savedYStr) : 0);

      if (savedY > 0) {
        userInteractedRef.current = false;

        const performRestore = () => {
          if (userInteractedRef.current) return;

          // Native instant scroll restoration
          window.scrollTo({
            top: savedY,
            left: 0,
            behavior: 'instant' as ScrollBehavior,
          });

          // Lenis smooth scroll restoration if active on desktop
          if ((window as any).__lenis) {
            try {
              (window as any).__lenis.scrollTo(savedY, { immediate: true, force: true });
            } catch (e) {}
          }
        };

        // Multi-frame progressive retry loop: handles async rendering of dynamic data,
        // products, services, carousels, and images that expand page height over 50-800ms
        performRestore();

        const retryDelays = [20, 60, 120, 200, 350, 500, 750, 1000];
        retryDelays.forEach((delay) => {
          const timeoutId = window.setTimeout(() => {
            if (!userInteractedRef.current) {
              const currentDocHeight = document.documentElement.scrollHeight;
              const maxScrollable = currentDocHeight - window.innerHeight;
              if (maxScrollable > 0) {
                performRestore();
              }
            }
          }, delay);
          retryTimeoutsRef.current.push(timeoutId);
        });
      }
    } else {
      // FORWARD / LINK NAVIGATION: If anchor exists, let anchor scroll; otherwise reset to top
      const hash = window.location.hash;
      if (!hash) {
        window.scrollTo({
          top: 0,
          left: 0,
          behavior: 'instant' as ScrollBehavior,
        });
        if ((window as any).__lenis) {
          try {
            (window as any).__lenis.scrollTo(0, { immediate: true, force: true });
          } catch (e) {}
        }
      }
    }

    return () => {
      retryTimeoutsRef.current.forEach((t) => clearTimeout(t));
      retryTimeoutsRef.current = [];
    };
  }, [pathname, searchParams]);

  return null;
}

