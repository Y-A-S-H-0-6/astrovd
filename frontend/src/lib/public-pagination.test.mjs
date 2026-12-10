import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

describe('Phase 3: Public Website Pagination & Customer Wallet Transactions UI Suite', () => {
  const productsSectionPath = path.resolve(__dirname, '../components/ProductsSection.tsx');
  const servicesPagePath = path.resolve(__dirname, '../app/services/page.tsx');
  const blogPagePath = path.resolve(__dirname, '../app/blog/page.tsx');
  const galleryPagePath = path.resolve(__dirname, '../app/gallery/page.tsx');
  const feedbackSectionPath = path.resolve(__dirname, '../components/FeedbackSection.tsx');
  const dashboardPagePath = path.resolve(__dirname, '../app/dashboard/page.tsx');

  // Helper simulating generic backend pagination parser
  function parsePaginatedResponse(raw, key) {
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
    const items = raw[key] || raw.items || raw.data || [];
    const totalRecords = typeof raw.totalRecords === 'number' ? raw.totalRecords : typeof raw.totalCount === 'number' ? raw.totalCount : items.length;
    const limit = typeof raw.limit === 'number' ? raw.limit : 10;
    const currentPage = typeof raw.currentPage === 'number' ? raw.currentPage : typeof raw.page === 'number' ? raw.page : 1;
    const totalPages = typeof raw.totalPages === 'number' ? raw.totalPages : Math.ceil(totalRecords / limit);
    return {
      items,
      totalRecords,
      totalPages,
      currentPage,
      limit,
      hasNextPage: typeof raw.hasNextPage === 'boolean' ? raw.hasNextPage : currentPage * limit < totalRecords,
      hasPreviousPage: typeof raw.hasPreviousPage === 'boolean' ? raw.hasPreviousPage : currentPage > 1,
    };
  }

  // Deduplication helper for append scenarios
  function appendDeduplicated(existing, incoming) {
    const existingIds = new Set(existing.map((i) => i.id));
    const fresh = incoming.filter((i) => !existingIds.has(i.id));
    return [...existing, ...fresh];
  }

  // ================= 1. PUBLIC PRODUCTS =================
  test('TEST-01: Public Products implements true backend pagination (limit=8, append, reset on filter)', () => {
    assert.ok(fs.existsSync(productsSectionPath), 'ProductsSection.tsx must exist');
    const source = fs.readFileSync(productsSectionPath, 'utf-8');

    // Batch size = 8
    assert.match(source, /PRODUCTS_BATCH_SIZE\s*=\s*8/, 'Must declare PRODUCTS_BATCH_SIZE = 8');
    // Backend API query params
    assert.match(source, /\/api\/products/, 'Must query /api/products endpoint');
    assert.match(source, /params\.set\('page'/, 'Must pass page param');
    assert.match(source, /params\.set\('limit'/, 'Must pass limit param');
    // Deduplication on append
    assert.match(source, /existingIds\.has/, 'Must deduplicate items on append');
    // Reset on search or filter change
    assert.match(source, /fetchProductsPage\(1,\s*false\)/, 'Must reset pagination on filter change');
  });

  // ================= 2. PUBLIC SERVICES =================
  test('TEST-02: Public Services implements true backend infinite scroll (9 per page, category filter, metadata)', () => {
    assert.ok(fs.existsSync(servicesPagePath), 'ServicesPage.tsx must exist');
    const source = fs.readFileSync(servicesPagePath, 'utf-8');

    // Batch size = 9
    assert.match(source, /SERVICES_BATCH_SIZE\s*=\s*9/, 'Must declare SERVICES_BATCH_SIZE = 9');
    // Backend query
    assert.match(source, /\/api\/appointments\/services/, 'Must query /api/appointments/services');
    assert.match(source, /params\.set\('page'/, 'Must pass page param');
    assert.match(source, /params\.set\('limit'/, 'Must pass limit param');
    // Deduplication on append
    assert.match(source, /existingIds\.has/, 'Must deduplicate services on append');
    // Pooja services untouched
    const poojaSectionPath = path.resolve(__dirname, '../components/PoojaServicesSection.tsx');
    const poojaSource = fs.readFileSync(poojaSectionPath, 'utf-8');
    assert.match(poojaSource, /FEATURED_SERVICE_IDS/, 'PoojaServicesSection must keep curated 6 services intact');
  });

  // ================= 3. PUBLIC BLOGS =================
  test('TEST-03: Public Blogs implements backend pagination, search, category, and loading-pattern pagination', () => {
    assert.ok(fs.existsSync(blogPagePath), 'blog/page.tsx must exist');
    const source = fs.readFileSync(blogPagePath, 'utf-8');

    // Backend query
    assert.match(source, /\/api\/content\/blog/, 'Must query /api/content/blog endpoint');
    assert.match(source, /params\.set\('page'/, 'Must pass page param');
    assert.match(source, /params\.set\('limit'/, 'Must pass limit param');
    // Loading-pattern pagination controls
    assert.match(source, /totalPages/, 'Must track totalPages');
    assert.match(source, /currentPage/, 'Must track currentPage');
    assert.match(source, /loadMoreArticles/, 'Must provide loading-pattern loadMoreArticles');
    assert.match(source, /existingIds\.has/, 'Must deduplicate appended articles');
  });

  // ================= 4. PUBLIC GALLERY =================
  test('TEST-04: Public Gallery implements backend infinite scroll (9 per page, category filter, published only)', () => {
    assert.ok(fs.existsSync(galleryPagePath), 'gallery/page.tsx must exist');
    const source = fs.readFileSync(galleryPagePath, 'utf-8');

    // Batch size = 9
    assert.match(source, /BATCH_SIZE\s*=\s*9/, 'Must keep BATCH_SIZE = 9');
    // Backend query
    assert.match(source, /\/api\/content\/gallery/, 'Must query /api/content/gallery');
    assert.match(source, /queryParams\.set\('page'|page:\s*String/, 'Must pass page param');
    // Published only isolation
    assert.match(source, /if\s*\(item\.isPublished\s*===\s*false\)\s*return false;/, 'Must filter out unpublished items');
    // Deduplication on append
    assert.match(source, /existingIds\.has/, 'Must deduplicate gallery items on append');
  });

  // ================= 5. PUBLIC REVIEWS =================
  test('TEST-05: Public Reviews implements backend pagination (8 per page, published only, Load More, deduplication)', () => {
    assert.ok(fs.existsSync(feedbackSectionPath), 'FeedbackSection.tsx must exist');
    const source = fs.readFileSync(feedbackSectionPath, 'utf-8');

    // Backend query with page and limit=8
    assert.match(source, /\/api\/content\/reviews\/public\?page=\$\{pageToFetch\}&limit=8/, 'Must query /api/content/reviews/public with limit=8');
    // Load More button
    assert.match(source, /Load More Reviews/, 'Must provide Load More Reviews button');
    // Deduplication
    assert.match(source, /deduplicateFeedbacks/, 'Must preserve deduplication logic');
  });

  // ================= 6. CUSTOMER DASHBOARD TABS EXCLUSION =================
  test('TEST-06: Customer Dashboard strictly excludes the wallet section and tab from seeker UI', () => {
    const dashSource = fs.readFileSync(dashboardPagePath, 'utf-8');
    assert.strictEqual(dashSource.includes('<DashboardWalletTab'), false, 'Dashboard must not render DashboardWalletTab');
    assert.strictEqual(dashSource.includes("switchDashboardTab('wallet')"), false, 'Dashboard must not have wallet switch tab');
    assert.strictEqual(dashSource.includes("activeTab === 'wallet'"), false, 'Dashboard must not check activeTab === wallet');
  });

  // ================= 7. PAGINATION EDGE CASES =================
  test('TEST-07: Pagination handles first, middle, last, empty pages and > 100 records', () => {
    // 1. First page
    const firstPage = parsePaginatedResponse({ items: Array(8).fill({ id: '1' }), totalRecords: 24, currentPage: 1, limit: 8 }, 'items');
    assert.equal(firstPage.currentPage, 1);
    assert.equal(firstPage.hasNextPage, true);
    assert.equal(firstPage.hasPreviousPage, false);

    // 2. Middle page
    const middlePage = parsePaginatedResponse({ items: Array(8).fill({ id: '2' }), totalRecords: 24, currentPage: 2, limit: 8 }, 'items');
    assert.equal(middlePage.currentPage, 2);
    assert.equal(middlePage.hasNextPage, true);
    assert.equal(middlePage.hasPreviousPage, true);

    // 3. Last page
    const lastPage = parsePaginatedResponse({ items: Array(8).fill({ id: '3' }), totalRecords: 24, currentPage: 3, limit: 8 }, 'items');
    assert.equal(lastPage.currentPage, 3);
    assert.equal(lastPage.hasNextPage, false);
    assert.equal(lastPage.hasPreviousPage, true);

    // 4. Empty page beyond records
    const emptyPage = parsePaginatedResponse({ items: [], totalRecords: 24, currentPage: 4, limit: 8 }, 'items');
    assert.equal(emptyPage.items.length, 0);
    assert.equal(emptyPage.hasNextPage, false);
    assert.equal(emptyPage.hasPreviousPage, true);

    // 5. Greater than 100 records
    const largePage = parsePaginatedResponse({ items: Array(10).fill({ id: '105' }), totalRecords: 150, currentPage: 11, limit: 10 }, 'items');
    assert.equal(largePage.totalRecords, 150);
    assert.equal(largePage.totalPages, 15);
    assert.equal(largePage.currentPage, 11);
    assert.equal(largePage.hasNextPage, true);
    assert.equal(largePage.hasPreviousPage, true);

    // 6. Deduplication on append
    const initial = [{ id: 'p1', name: 'Item 1' }, { id: 'p2', name: 'Item 2' }];
    const batch2 = [{ id: 'p2', name: 'Item 2 Duplicate' }, { id: 'p3', name: 'Item 3' }];
    const appended = appendDeduplicated(initial, batch2);
    assert.equal(appended.length, 3);
    assert.deepEqual(appended.map((i) => i.id), ['p1', 'p2', 'p3']);
  });

  // ================= 8. NAVBAR LIGHTWEIGHT REQUESTS =================
  test('TEST-08: Navbar uses lightweight limit=5 requests for customer bookings and orders', () => {
    const navbarPath = path.resolve(__dirname, '../components/Navbar.tsx');
    assert.ok(fs.existsSync(navbarPath), 'Navbar.tsx must exist');
    const source = fs.readFileSync(navbarPath, 'utf-8');

    assert.match(source, /\/api\/appointments\/my-bookings\?page=1&limit=5/, 'Navbar must request bookings with limit=5');
    assert.match(source, /\/api\/orders\/my-orders\?page=1&limit=5/, 'Navbar must request orders with limit=5');
  });

  // ================= 9. PRODUCTS METADATA STANDARDIZATION =================
  test('TEST-09: Products pagination metadata supports both hasPreviousPage and hasPrevPage', () => {
    const backendProductsServicePath = path.resolve(__dirname, '../../../backend/src/products/products.service.ts');
    assert.ok(fs.existsSync(backendProductsServicePath), 'products.service.ts must exist');
    const source = fs.readFileSync(backendProductsServicePath, 'utf-8');

    assert.match(source, /hasPreviousPage:\s*safePage\s*>\s*1/, 'Must return standardized hasPreviousPage');
    assert.match(source, /hasPrevPage:\s*safePage\s*>\s*1/, 'Must preserve backward-compatible hasPrevPage');
  });
});
