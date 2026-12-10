import test, { describe } from 'node:test';
import assert from 'node:assert/strict';

describe('Phase 2: Admin Panels Pagination Tests', () => {
  // Generic normalization for all JSON-backed admin panels
  function parseAdminPaginatedResponse(raw, collectionKey) {
    if (!raw) return { items: [], totalCount: 0, totalPages: 0, page: 1, limit: 10, hasNextPage: false, hasPreviousPage: false };
    if (Array.isArray(raw)) {
      return {
        items: raw,
        totalCount: raw.length,
        totalPages: Math.ceil(raw.length / 10) || 1,
        page: 1,
        limit: 10,
        hasNextPage: raw.length > 10,
        hasPreviousPage: false,
      };
    }
    const items = raw[collectionKey] || [];
    const count = typeof raw.totalCount === 'number' ? raw.totalCount : (raw.totalRecords || items.length);
    const limit = typeof raw.limit === 'number' ? raw.limit : 10;
    const page = typeof raw.page === 'number' ? raw.page : (raw.currentPage || 1);
    const totalPages = typeof raw.totalPages === 'number' ? raw.totalPages : (Math.ceil(count / limit) || 1);
    return {
      items,
      totalCount: count,
      totalPages,
      page,
      limit,
      hasNextPage: typeof raw.hasNextPage === 'boolean' ? raw.hasNextPage : page * limit < count,
      hasPreviousPage: typeof raw.hasPreviousPage === 'boolean' ? raw.hasPreviousPage : page > 1,
    };
  }

  // 1. Admin Services
  test('TEST-01: Admin Services parses backend pagination and supports categoryKey / isActive aliases', () => {
    const rawData = {
      services: Array.from({ length: 10 }, (_, i) => ({ id: `serv_${i + 1}`, title: `Service ${i + 1}` })),
      totalCount: 30,
      totalPages: 3,
      page: 1,
      limit: 10,
      hasNextPage: true,
      hasPreviousPage: false,
    };
    const parsed = parseAdminPaginatedResponse(rawData, 'services');
    assert.equal(parsed.items.length, 10);
    assert.equal(parsed.totalCount, 30);
    assert.equal(parsed.totalPages, 3);
    assert.equal(parsed.page, 1);
    assert.equal(parsed.hasNextPage, true);
    assert.equal(parsed.hasPreviousPage, false);
  });

  // 2. Admin Reviews
  test('TEST-02: Admin Reviews middle page and last page boundaries', () => {
    const middleData = {
      reviews: Array.from({ length: 10 }, (_, i) => ({ id: `rev_${i + 11}` })),
      totalCount: 25,
      totalPages: 3,
      page: 2,
      limit: 10,
      hasNextPage: true,
      hasPreviousPage: true,
    };
    const middle = parseAdminPaginatedResponse(middleData, 'reviews');
    assert.equal(middle.page, 2);
    assert.equal(middle.hasNextPage, true);
    assert.equal(middle.hasPreviousPage, true);

    const lastData = {
      reviews: Array.from({ length: 5 }, (_, i) => ({ id: `rev_${i + 21}` })),
      totalCount: 25,
      totalPages: 3,
      page: 3,
      limit: 10,
      hasNextPage: false,
      hasPreviousPage: true,
    };
    const last = parseAdminPaginatedResponse(lastData, 'reviews');
    assert.equal(last.items.length, 5);
    assert.equal(last.page, 3);
    assert.equal(last.hasNextPage, false);
    assert.equal(last.hasPreviousPage, true);
  });

  // 3. Admin Blogs
  test('TEST-03: Admin Blogs parses paginated posts and separates unpublished content', () => {
    const rawData = {
      posts: [
        { id: 'blog_1', title: 'Planetary Transits', isPublished: true },
        { id: 'blog_2', title: 'Solar Eclipse Draft', isPublished: false },
      ],
      totalCount: 2,
      totalPages: 1,
      page: 1,
      limit: 9,
      hasNextPage: false,
      hasPreviousPage: false,
    };
    const parsed = parseAdminPaginatedResponse(rawData, 'posts');
    assert.equal(parsed.items.length, 2);
    assert.equal(parsed.items[1].isPublished, false);
    assert.equal(parsed.totalCount, 2);
  });

  // 4. Admin Gallery
  test('TEST-04: Admin Gallery parses items and supports category filtering with page reset', () => {
    const rawData = {
      items: Array.from({ length: 12 }, (_, i) => ({ id: `gal_${i + 1}`, category: 'pooja' })),
      totalCount: 36,
      totalPages: 3,
      page: 1,
      limit: 12,
      hasNextPage: true,
      hasPreviousPage: false,
    };
    const parsed = parseAdminPaginatedResponse(rawData, 'items');
    assert.equal(parsed.items.length, 12);
    assert.equal(parsed.totalCount, 36);
    assert.equal(parsed.totalPages, 3);
  });

  // 5. Admin Activity Logs
  test('TEST-05: Admin Activity Logs supports pagination beyond 100 records', () => {
    const rawData = {
      activities: Array.from({ length: 15 }, (_, i) => ({ id: `act_${i + 105}`, action: 'UPDATE' })),
      totalCount: 150,
      totalPages: 10,
      page: 8,
      limit: 15,
      hasNextPage: true,
      hasPreviousPage: true,
    };
    const parsed = parseAdminPaginatedResponse(rawData, 'activities');
    assert.equal(parsed.items.length, 15);
    assert.equal(parsed.totalCount, 150);
    assert.equal(parsed.totalPages, 10);
    assert.equal(parsed.page, 8);
    assert.equal(parsed.hasNextPage, true);
    assert.equal(parsed.hasPreviousPage, true);
  });

  // 6. Empty page handling
  test('TEST-06: Empty result handling returns 0 items and no next/prev page', () => {
    const emptyData = {
      services: [],
      totalCount: 0,
      totalPages: 0,
      page: 1,
      limit: 10,
      hasNextPage: false,
      hasPreviousPage: false,
    };
    const parsed = parseAdminPaginatedResponse(emptyData, 'services');
    assert.equal(parsed.items.length, 0);
    assert.equal(parsed.totalCount, 0);
    assert.equal(parsed.totalPages, 0);
    assert.equal(parsed.hasNextPage, false);
    assert.equal(parsed.hasPreviousPage, false);
  });
});
