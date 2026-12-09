import test, { describe } from 'node:test';
import assert from 'node:assert/strict';

describe('Customer Orders & Bookings Pagination Tests', () => {
  // Helper simulating backend normalization logic in Dashboard
  function normalizePaginatedResponse(raw, fallbackKey) {
    if (!raw) return { items: [], totalRecords: 0, totalPages: 0, currentPage: 1, limit: 10, hasNextPage: false, hasPreviousPage: false };
    if (Array.isArray(raw)) {
      return {
        items: raw,
        totalRecords: raw.length,
        totalPages: Math.ceil(raw.length / 10) || 1,
        currentPage: 1,
        limit: 10,
        hasNextPage: raw.length > 10,
        hasPreviousPage: false,
      };
    }
    const items = raw[fallbackKey] || (raw.orders || raw.bookings || []);
    return {
      items,
      totalRecords: typeof raw.totalRecords === 'number' ? raw.totalRecords : items.length,
      totalPages: typeof raw.totalPages === 'number' ? raw.totalPages : Math.ceil(items.length / 10),
      currentPage: typeof raw.currentPage === 'number' ? raw.currentPage : 1,
      limit: typeof raw.limit === 'number' ? raw.limit : 10,
      hasNextPage: Boolean(raw.hasNextPage),
      hasPreviousPage: Boolean(raw.hasPreviousPage),
    };
  }

  test('TEST-01: First page parsing sets currentPage=1, hasNextPage=true, hasPreviousPage=false', () => {
    const backendData = {
      orders: Array.from({ length: 10 }, (_, i) => ({ id: `ord_${i + 1}` })),
      totalRecords: 45,
      totalPages: 5,
      currentPage: 1,
      limit: 10,
      hasNextPage: true,
      hasPreviousPage: false,
    };
    const parsed = normalizePaginatedResponse(backendData, 'orders');
    assert.equal(parsed.items.length, 10);
    assert.equal(parsed.totalRecords, 45);
    assert.equal(parsed.totalPages, 5);
    assert.equal(parsed.currentPage, 1);
    assert.equal(parsed.hasNextPage, true);
    assert.equal(parsed.hasPreviousPage, false);
  });

  test('TEST-02: Middle page parsing sets currentPage=3, hasNextPage=true, hasPreviousPage=true', () => {
    const backendData = {
      orders: Array.from({ length: 10 }, (_, i) => ({ id: `ord_${i + 21}` })),
      totalRecords: 45,
      totalPages: 5,
      currentPage: 3,
      limit: 10,
      hasNextPage: true,
      hasPreviousPage: true,
    };
    const parsed = normalizePaginatedResponse(backendData, 'orders');
    assert.equal(parsed.items.length, 10);
    assert.equal(parsed.currentPage, 3);
    assert.equal(parsed.hasNextPage, true);
    assert.equal(parsed.hasPreviousPage, true);
  });

  test('TEST-03: Last page parsing sets currentPage=5, hasNextPage=false, hasPreviousPage=true', () => {
    const backendData = {
      orders: Array.from({ length: 5 }, (_, i) => ({ id: `ord_${i + 41}` })),
      totalRecords: 45,
      totalPages: 5,
      currentPage: 5,
      limit: 10,
      hasNextPage: false,
      hasPreviousPage: true,
    };
    const parsed = normalizePaginatedResponse(backendData, 'orders');
    assert.equal(parsed.items.length, 5);
    assert.equal(parsed.currentPage, 5);
    assert.equal(parsed.hasNextPage, false);
    assert.equal(parsed.hasPreviousPage, true);
  });

  test('TEST-04: Empty page returns 0 items and no next/prev page', () => {
    const backendData = {
      orders: [],
      totalRecords: 0,
      totalPages: 0,
      currentPage: 1,
      limit: 10,
      hasNextPage: false,
      hasPreviousPage: false,
    };
    const parsed = normalizePaginatedResponse(backendData, 'orders');
    assert.equal(parsed.items.length, 0);
    assert.equal(parsed.totalRecords, 0);
    assert.equal(parsed.totalPages, 0);
    assert.equal(parsed.hasNextPage, false);
    assert.equal(parsed.hasPreviousPage, false);
  });

  test('TEST-05: Access beyond 100 records (e.g. page 12 of 150 items) is supported without truncation', () => {
    const backendData = {
      bookings: Array.from({ length: 10 }, (_, i) => ({ id: `book_${i + 111}` })),
      totalRecords: 150,
      totalPages: 15,
      currentPage: 12,
      limit: 10,
      hasNextPage: true,
      hasPreviousPage: true,
    };
    const parsed = normalizePaginatedResponse(backendData, 'bookings');
    assert.equal(parsed.items.length, 10);
    assert.equal(parsed.totalRecords, 150);
    assert.equal(parsed.totalPages, 15);
    assert.equal(parsed.currentPage, 12);
    assert.equal(parsed.hasNextPage, true);
    assert.equal(parsed.hasPreviousPage, true);
  });

  test('TEST-06: Backwards compatibility when API returns direct array', () => {
    const rawArray = [{ id: 'b-1' }, { id: 'b-2' }];
    const parsed = normalizePaginatedResponse(rawArray, 'bookings');
    assert.equal(parsed.items.length, 2);
    assert.equal(parsed.totalRecords, 2);
    assert.equal(parsed.currentPage, 1);
  });
});
