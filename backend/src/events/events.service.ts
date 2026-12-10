import { Injectable, Logger } from '@nestjs/common';
import { EventsGateway } from './events.gateway.js';

export type SyncAction =
  | 'CREATED'
  | 'UPDATED'
  | 'DELETED'
  | 'STATUS_CHANGED'
  | 'STATUS_UPDATED'
  | 'STOCK_CHANGED'
  | 'CONFIRMED'
  | 'CANCELLED'
  | 'RESCHEDULED'
  | 'COMPLETED'
  | 'REFUNDED'
  | 'PUBLISHED'
  | 'UNPUBLISHED'
  | 'REFRESH'
  | string;

@Injectable()
export class EventsService {
  private readonly logger = new Logger(EventsService.name);

  constructor(private readonly gateway: EventsGateway) {}

  private get server() {
    return this.gateway.server;
  }

  // --- PRODUCTS ---
  emitProductsChanged(payload: {
    action: SyncAction;
    id?: string;
    product?: any;
    items?: any[];
  }) {
    if (!this.server) return;
    const eventData = { ...payload, timestamp: Date.now() };
    this.server.to('public').emit('products:changed', eventData);
    this.server.to('admin').emit('products:changed', eventData);
    this.logger.debug(`[WS] Emitted products:changed (${payload.action})`);
  }

  // --- SERVICES ---
  emitServicesChanged(payload: {
    action: SyncAction;
    id?: string;
    service?: any;
  }) {
    if (!this.server) return;
    const eventData = { ...payload, timestamp: Date.now() };
    this.server.to('public').emit('services:changed', eventData);
    this.server.to('admin').emit('services:changed', eventData);
    this.logger.debug(`[WS] Emitted services:changed (${payload.action})`);
  }

  // --- APPOINTMENTS & SLOTS ---
  emitSlotsChanged(payload: {
    action?: SyncAction;
    date?: string;
    serviceId?: string;
    reason?: string;
    slotId?: string;
  }) {
    if (!this.server) return;
    const eventData = { ...payload, timestamp: Date.now() };
    this.server.to('public').emit('slots:changed', eventData);
    this.server.to('admin').emit('slots:changed', eventData);
    this.logger.debug(`[WS] Emitted slots:changed for date=${payload.date || 'all'}`);
  }

  // --- BOOKINGS ---
  emitBookingChanged(payload: {
    action: SyncAction;
    bookingId: string;
    userId: string;
    booking?: any;
  }) {
    if (!this.server) return;
    const eventData = { ...payload, timestamp: Date.now() };
    if (payload.userId) {
      this.server.to(`user:${payload.userId}`).emit('bookings:changed', eventData);
    }
    this.server.to('admin').emit('bookings:changed', eventData);
    this.logger.debug(
      `[WS] Emitted bookings:changed (${payload.action}) for booking=${payload.bookingId}`
    );
  }

  // --- ORDERS ---
  emitOrderChanged(payload: {
    action: SyncAction;
    orderId: string;
    userId: string;
    order?: any;
  }) {
    if (!this.server) return;
    const eventData = { ...payload, timestamp: Date.now() };
    if (payload.userId) {
      this.server.to(`user:${payload.userId}`).emit('orders:changed', eventData);
    }
    this.server.to('admin').emit('orders:changed', eventData);
    this.logger.debug(
      `[WS] Emitted orders:changed (${payload.action}) for order=${payload.orderId}`
    );
  }

  // --- NOTIFICATIONS ---
  emitNotificationChanged(payload: {
    action: SyncAction;
    userId?: string;
    notification?: any;
  }) {
    if (!this.server) return;
    const eventData = { ...payload, timestamp: Date.now() };
    if (payload.userId) {
      this.server.to(`user:${payload.userId}`).emit('notifications:changed', eventData);
    }
    this.server.to('admin').emit('notifications:changed', eventData);
    this.logger.debug(`[WS] Emitted notifications:changed for user=${payload.userId || 'admin'}`);
  }

  // --- CONTENT: BLOGS, GALLERY, REVIEWS ---
  emitBlogsChanged(payload: { action: SyncAction; id?: string; post?: any }) {
    if (!this.server) return;
    const eventData = { ...payload, timestamp: Date.now() };
    this.server.emit('blogs:changed', eventData);
    this.server.to('public').emit('blogs:changed', eventData);
    this.server.to('admin').emit('blogs:changed', eventData);
    this.logger.debug(`[WS] Emitted blogs:changed (${payload.action})`);
  }

  emitGalleryChanged(payload: { action: SyncAction; id?: string; item?: any }) {
    if (!this.server) return;
    const eventData = { ...payload, timestamp: Date.now() };
    this.server.emit('gallery:changed', eventData);
    this.server.to('public').emit('gallery:changed', eventData);
    this.server.to('admin').emit('gallery:changed', eventData);
    this.logger.debug(`[WS] Emitted gallery:changed (${payload.action})`);
  }

  emitReviewsChanged(payload: { action: SyncAction; id?: string; review?: any }) {
    if (!this.server) return;
    const eventData = { ...payload, timestamp: Date.now() };
    this.server.emit('reviews:changed', eventData);
    this.logger.debug(`[WS] Emitted reviews:changed (${payload.action})`);
  }

  // --- ADMIN STATS / COUNTERS ---
  emitDashboardStatsChanged(payload?: any) {
    if (!this.server) return;
    const eventData = { ...payload, timestamp: Date.now() };
    this.server.to('admin').emit('dashboard:stats_changed', eventData);
    this.logger.debug(`[WS] Emitted dashboard:stats_changed to admin room`);
  }
}
