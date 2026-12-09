'use client';

import React, { createContext, useContext, useEffect, useState, useRef, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';
import { getAuthToken, AUTH_CHANGE_EVENT } from '../lib/auth';

interface SocketContextType {
  socket: Socket | null;
  isConnected: boolean;
}

const SocketContext = createContext<SocketContextType>({
  socket: null,
  isConnected: false,
});

export const useSocket = () => useContext(SocketContext);

/**
 * Reusable hook to listen to real-time socket events with automatic cleanup.
 */
export function useSocketEvent<T = any>(
  eventName: string,
  handler: (data: T) => void,
  deps: any[] = []
) {
  const { socket } = useSocket();
  const handlerRef = useRef(handler);
  handlerRef.current = handler;

  useEffect(() => {
    if (!socket || !eventName) return;

    const listener = (data: T) => {
      handlerRef.current(data);
    };

    socket.on(eventName, listener);

    return () => {
      socket.off(eventName, listener);
    };
  }, [socket, eventName, ...deps]);
}

/**
 * Helper to determine backend Socket URL.
 */
function getSocketUrl(): string {
  if (typeof window === 'undefined') return 'http://localhost:5001';
  if (process.env.NEXT_PUBLIC_WS_URL) return process.env.NEXT_PUBLIC_WS_URL;
  if (process.env.NEXT_PUBLIC_BACKEND_URL) {
    return process.env.NEXT_PUBLIC_BACKEND_URL.replace(/\/api\/?$/, '');
  }
  const hostname = window.location.hostname || 'localhost';
  return `http://${hostname}:5001`;
}

export function SocketProvider({ children }: { children: React.ReactNode }) {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    const url = getSocketUrl();
    const token = getAuthToken();

    const socketInstance: Socket = io(url, {
      transports: ['websocket', 'polling'],
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      timeout: 10000,
      auth: {
        token: token || undefined,
      },
    });

    socketRef.current = socketInstance;
    setSocket(socketInstance);

    socketInstance.on('connect', () => {
      setIsConnected(true);
      // Re-authenticate on reconnect if token is available
      const currentToken = getAuthToken();
      if (currentToken) {
        socketInstance.emit('authenticate', { token: currentToken });
      }
      window.dispatchEvent(new CustomEvent('astro:socket_reconnected'));
    });

    socketInstance.on('disconnect', (reason: any) => {
      setIsConnected(false);
    });

    socketInstance.on('connect_error', (error: any) => {
      // Degrades gracefully, socket.io will auto-reconnect
    });

    // Centralized real-time event bridges:
    // When incoming socket events arrive, bridge to window CustomEvents
    // allowing both React components and vanilla subscribers to update instantly.
    
    // 1. Products
    socketInstance.on('products:changed', (data: any) => {
      window.dispatchEvent(new CustomEvent('astro:products_changed', { detail: data }));
    });

    // 2. Services
    socketInstance.on('services:changed', (data: any) => {
      window.dispatchEvent(new CustomEvent('astro:services_changed', { detail: data }));
    });

    // 3. Appointments & Slots
    socketInstance.on('slots:changed', (data: any) => {
      window.dispatchEvent(new CustomEvent('astro:slots_changed', { detail: data }));
    });

    // 4. Bookings
    socketInstance.on('bookings:changed', (data: any) => {
      window.dispatchEvent(new CustomEvent('astro:bookings_changed', { detail: data }));
      window.dispatchEvent(new CustomEvent('astrovd_notifs_updated', { detail: data }));
    });

    // 5. Orders
    socketInstance.on('orders:changed', (data: any) => {
      window.dispatchEvent(new CustomEvent('astro:orders_changed', { detail: data }));
      window.dispatchEvent(new CustomEvent('astrovd_notifs_updated', { detail: data }));
    });

    // 6. Notifications
    socketInstance.on('notifications:changed', (data: any) => {
      window.dispatchEvent(new CustomEvent('astrovd_notifs_updated', { detail: data }));
      window.dispatchEvent(new CustomEvent('astro:notifications_changed', { detail: data }));
    });

    // 7. Dynamic Content (Blogs, Gallery, Reviews)
    socketInstance.on('blogs:changed', (data: any) => {
      window.dispatchEvent(new CustomEvent('astro:blogs_changed', { detail: data }));
    });

    socketInstance.on('gallery:changed', (data: any) => {
      window.dispatchEvent(new CustomEvent('astro:gallery_changed', { detail: data }));
    });

    socketInstance.on('reviews:changed', (data: any) => {
      window.dispatchEvent(new CustomEvent('astro:reviews_changed', { detail: data }));
    });

    // 8. Dashboard Stats
    socketInstance.on('dashboard:stats_changed', (data: any) => {
      window.dispatchEvent(new CustomEvent('astro:dashboard_stats', { detail: data }));
    });

    // Handle user authentication changes (login/logout)
    const handleAuthChange = (event: Event) => {
      const customEvent = event as CustomEvent;
      const detailToken = customEvent.detail?.token;
      if (detailToken) {
        socketInstance.emit('authenticate', { token: detailToken });
      } else {
        socketInstance.emit('deauthenticate');
      }
    };

    window.addEventListener(AUTH_CHANGE_EVENT, handleAuthChange);

    return () => {
      window.removeEventListener(AUTH_CHANGE_EVENT, handleAuthChange);
      socketInstance.removeAllListeners();
      socketInstance.disconnect();
      socketRef.current = null;
    };
  }, []);

  return (
    <SocketContext.Provider value={{ socket, isConnected }}>
      {children}
    </SocketContext.Provider>
  );
}

