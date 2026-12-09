import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ProductsService } from './products.service.js';
import { AppointmentsService } from '../appointments/appointments.service.js';
import { ContentService } from '../content/content.service.js';
import { OrdersService } from '../orders/orders.service.js';

describe('Pagination Input Validation & Metadata Consistency Suite', () => {
  let productsService: ProductsService;
  let appointmentsService: AppointmentsService;
  let contentService: ContentService;
  let ordersService: OrdersService;
  let mockPrisma: any;

  beforeEach(() => {
    mockPrisma = {
      isDatabaseConnected: true,
      product: {
        findMany: vi.fn().mockResolvedValue([]),     
        count: vi.fn().mockResolvedValue(0),
      },
      order: {
        findMany: vi.fn().mockResolvedValue([]),
        count: vi.fn().mockResolvedValue(0),
      },
      booking: {
        findMany: vi.fn().mockResolvedValue([]),
        count: vi.fn().mockResolvedValue(0),
      },
      user: {
        findUnique: vi.fn().mockResolvedValue({ id: 'u1', walletBalance: 1000 }),
      },
      auditLog: {
        create: vi.fn().mockResolvedValue({ id: 'aud1' }),
      },
    };

    productsService = new ProductsService(mockPrisma);
    appointmentsService = new AppointmentsService(mockPrisma, { sendEmail: vi.fn() } as any);
    contentService = new ContentService();
    ordersService = new OrdersService(mockPrisma);
  });

  describe('1. Products Pagination Metadata & Input Normalization', () => {
    it('returns both standardized hasPreviousPage and backward-compatible hasPrevPage with identical values', () => {
      const page1 = productsService.findAll({ page: 1, limit: 5 });
      expect(page1.hasPreviousPage).toBe(false);
      expect(page1.hasPrevPage).toBe(false);

      const page2 = productsService.findAll({ page: 2, limit: 5 });
      expect(page2.hasPreviousPage).toBe(true);
      expect(page2.hasPrevPage).toBe(true);
    });

    it('safely normalizes page=-1 and page=abc to page 1', () => {
      const resNeg = productsService.findAll({ page: -1 as any, limit: 5 });
      expect(resNeg.page).toBe(1);

      const resAbc = productsService.findAll({ page: 'abc' as any, limit: 5 });
      expect(resAbc.page).toBe(1);
    });

    it('safely normalizes limit=0 to minimum 1 (or default) and caps limit=999999 to 100', () => {
      const resZero = productsService.findAll({ page: 1, limit: 0 as any });
      expect(resZero.limit).toBeGreaterThanOrEqual(1);

      const resMax = productsService.findAll({ page: 1, limit: 999999 as any });
      expect(resMax.limit).toBe(100);
      expect(resMax.data.length).toBeLessThanOrEqual(100);
    });
  });

  describe('2. Public Services Pagination Validation', () => {
    it('safely normalizes page=-1, page=abc, limit=0, and limit=999999', () => {
      const resNeg = appointmentsService.getServices({ page: -1 as any, limit: 5 });
      expect(resNeg.page).toBe(1);

      const resAbc = appointmentsService.getServices({ page: 'abc' as any, limit: 5 });
      expect(resAbc.page).toBe(1);

      const resZero = appointmentsService.getServices({ page: 1, limit: 0 as any });
      expect(resZero.limit).toBeGreaterThanOrEqual(1);

      const resMax = appointmentsService.getServices({ page: 1, limit: 999999 as any });
      expect(resMax.limit).toBe(100);
    });
  });

  describe('3. Content (Blogs, Gallery, Reviews) Pagination Validation', () => {
    it('safely normalizes blog pagination inputs', () => {
      const resNeg = contentService.getBlogPostsPaginated({ page: -1 as any, limit: 5 });
      expect(resNeg.page).toBe(1);

      const resAbc = contentService.getBlogPostsPaginated({ page: 'abc' as any, limit: 5 });
      expect(resAbc.page).toBe(1);

      const resMax = contentService.getBlogPostsPaginated({ page: 1, limit: 999999 as any });
      expect(resMax.limit).toBe(100);
    });

    it('safely normalizes gallery pagination inputs', () => {
      const resNeg = contentService.getGalleryItemsPaginated({ page: -1 as any, limit: 5 });
      expect(resNeg.page).toBe(1);

      const resMax = contentService.getGalleryItemsPaginated({ page: 1, limit: 999999 as any });
      expect(resMax.limit).toBe(100);
    });

    it('safely normalizes public reviews pagination inputs', () => {
      const resNeg = contentService.getPublicReviews({ page: -1 as any, limit: 5 }) as any;
      expect(resNeg.page).toBe(1);

      const resMax = contentService.getPublicReviews({ page: 1, limit: 999999 as any }) as any;
      expect(resMax.limit).toBe(100);
    });
  });

  describe('4. Database Pagination (Prisma skip/take safety)', () => {
    it('guarantees Customer Orders passes valid skip and capped take to Prisma', async () => {
      await ordersService.getUserOrders('u1', { page: -1 as any, limit: 999999 as any });
      expect(mockPrisma.order.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          skip: 0,
          take: 100,
        }),
      );

      await ordersService.getUserOrders('u1', { page: 'abc' as any, limit: 0 as any });
      expect(mockPrisma.order.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          skip: 0,
          take: 10,
        }),
      );
    });

    it('guarantees Customer Bookings passes valid skip and capped take to Prisma', async () => {
      await appointmentsService.getCustomerBookings('u1', { page: -1 as any, limit: 999999 as any });
      expect(mockPrisma.booking.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          skip: 0,
          take: 100,
        }),
      );

      await appointmentsService.getCustomerBookings('u1', { page: 'abc' as any, limit: 0 as any });
      expect(mockPrisma.booking.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          skip: 0,
          take: 10,
        }),
      );
    });

    it('guarantees Admin Orders passes valid skip and capped take to Prisma', async () => {
      await ordersService.getAdminOrders({ page: -1 as any, limit: 999999 as any });
      expect(mockPrisma.order.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          skip: 0,
          take: 100,
        }),
      );
    });

    it('guarantees Admin Bookings passes valid skip and capped take to Prisma', async () => {
      await appointmentsService.listAdminBookings({ page: -1 as any, limit: 999999 as any });
      expect(mockPrisma.booking.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          skip: 0,
          take: 100,
        }),
      );
    });
  });
});
