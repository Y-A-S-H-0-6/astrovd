'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';

interface WishlistContextType {
  wishlistIds: Set<string>;
  wishlistCount: number;
  isInWishlist: (id: string) => boolean;
  toggleWishlist: (id: string, name?: string) => boolean;
  addToWishlist: (id: string, name?: string) => void;
  removeFromWishlist: (id: string, name?: string) => void;
  clearWishlist: () => void;
  isInitialized: boolean;
}

const WishlistContext = createContext<WishlistContextType | undefined>(undefined);

const WISHLIST_STORAGE_KEY = 'astrovd_wishlist';
const WISHLIST_EVENT = 'astrovd_wishlist_updated';

export const WishlistProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [wishlistIds, setWishlistIds] = useState<Set<string>>(new Set());
  const [isInitialized, setIsInitialized] = useState(false);

  // Sync state from localStorage
  const loadFromStorage = useCallback(() => {
    if (typeof window === 'undefined') return;
    try {
      const stored = localStorage.getItem(WISHLIST_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          setWishlistIds(new Set(parsed));
          return;
        }
      }
      setWishlistIds(new Set());
    } catch (e) {
      console.warn('Failed to parse wishlist from storage:', e);
    }
  }, []);

  useEffect(() => {
    loadFromStorage();
    setIsInitialized(true);

    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === WISHLIST_STORAGE_KEY) {
        loadFromStorage();
      }
    };

    window.addEventListener('storage', handleStorageChange);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [loadFromStorage]);

  // Persist to localStorage whenever wishlistIds changes
  useEffect(() => {
    if (!isInitialized || typeof window === 'undefined') return;
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify([...wishlistIds]));
      window.dispatchEvent(new CustomEvent(WISHLIST_EVENT, { detail: [...wishlistIds] }));
    } catch (e) {
      console.error('Failed to save wishlist:', e);
    }
  }, [wishlistIds, isInitialized]);

  const isInWishlist = useCallback((id: string) => {
    return wishlistIds.has(id);
  }, [wishlistIds]);

  const toggleWishlist = useCallback((id: string) => {
    let added = false;
    setWishlistIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
        added = false;
      } else {
        next.add(id);
        added = true;
      }
      return next;
    });
    return added;
  }, []);

  const addToWishlist = useCallback((id: string) => {
    setWishlistIds((prev) => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  }, []);

  const removeFromWishlist = useCallback((id: string) => {
    setWishlistIds((prev) => {
      if (!prev.has(id)) return prev;
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  }, []);

  const clearWishlist = useCallback(() => {
    setWishlistIds(new Set());
    if (typeof window !== 'undefined') {
      try {
        localStorage.removeItem(WISHLIST_STORAGE_KEY);
        window.dispatchEvent(new CustomEvent(WISHLIST_EVENT, { detail: [] }));
      } catch (e) {}
    }
  }, []);

  return (
    <WishlistContext.Provider
      value={{
        wishlistIds,
        wishlistCount: wishlistIds.size,
        isInWishlist,
        toggleWishlist,
        addToWishlist,
        removeFromWishlist,
        clearWishlist,
        isInitialized,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
};

export const useWishlist = (): WishlistContextType => {
  const context = useContext(WishlistContext);
  if (!context) {
    return {
      wishlistIds: new Set(),
      wishlistCount: 0,
      isInWishlist: () => false,
      toggleWishlist: () => false,
      addToWishlist: () => {},
      removeFromWishlist: () => {},
      clearWishlist: () => {},
      isInitialized: false,
    };
  }
  return context;
};
