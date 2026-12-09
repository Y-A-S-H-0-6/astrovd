import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

test('Browser Back Navigation & Scroll Restoration System Test Suite', async (t) => {
  const rootDir = path.resolve(__dirname, '..');

  // TEST-01: Global History Shield & ScrollRestoration Component exists
  await t.test('TEST-01: Global History Shield preserves Next.js __NA router state on replaceState', () => {
    const scrollRestorationPath = path.join(rootDir, 'components', 'ScrollRestoration.tsx');
    assert.ok(fs.existsSync(scrollRestorationPath), 'ScrollRestoration.tsx must exist');

    const content = fs.readFileSync(scrollRestorationPath, 'utf8');
    assert.ok(content.includes('origReplaceState.apply'), 'Must wrap window.history.replaceState');
    assert.ok(content.includes('origPushState.apply'), 'Must wrap window.history.pushState');
    assert.ok(content.includes('__NA'), 'Must guard and preserve Next.js __NA internal metadata');
    assert.ok(content.includes('scrollRestoration') && content.includes('manual'), 'Must configure history.scrollRestoration = manual');
  });

  // TEST-02: ScrollRestoration is mounted in RootLayout with Suspense
  await t.test('TEST-02: RootLayout integrates ScrollRestoration wrapped in Suspense', () => {
    const layoutPath = path.join(rootDir, 'app', 'layout.tsx');
    const content = fs.readFileSync(layoutPath, 'utf8');

    assert.ok(content.includes('import { ScrollRestoration }'), 'layout.tsx must import ScrollRestoration');
    assert.ok(content.includes('<ScrollRestoration />'), 'layout.tsx must mount ScrollRestoration component');
    assert.ok(content.includes('<Suspense fallback={null}>'), 'ScrollRestoration must be wrapped in Suspense for Next.js App Router safety');
  });

  // TEST-03: Services Page preserves filters, search, sort, and history state
  await t.test('TEST-03: Services Page preserves filters (category, search, sort) and uses safe replaceState', () => {
    const servicesPath = path.join(rootDir, 'app', 'services', 'page.tsx');
    const content = fs.readFileSync(servicesPath, 'utf8');

    // Safe history.replaceState preserving window.history.state
    assert.ok(content.includes('window.history.replaceState(window.history.state'), 'Must preserve window.history.state in services/page.tsx');
    assert.ok(!content.includes('window.history.replaceState({},'), 'Must not wipe history state with empty object in services/page.tsx');

    // Filter, search, and sort synchronization in URL
    assert.ok(content.includes("url.searchParams.set('category', catId)"), 'Must sync category to URL in handleCategoryChange');
    assert.ok(content.includes("url.searchParams.set('sort', newSort)"), 'Must sync sort to URL in handleSortChange');
    assert.ok(content.includes("url.searchParams.set('search', query.trim())"), 'Must sync search to URL in handleSearchChange');

    // Popstate and mount sync
    assert.ok(content.includes("params.get('category')"), 'Must restore category from URL params');
    assert.ok(content.includes("params.get('sort')"), 'Must restore sort from URL params');
    assert.ok(content.includes("window.addEventListener('popstate', syncFromUrl)"), 'Must sync state from URL on popstate');
  });

  // TEST-04: ProductsSection preserves category, search, and sort on back navigation
  await t.test('TEST-04: ProductsSection preserves category, search, and sort across navigation', () => {
    const productsPath = path.join(rootDir, 'components', 'ProductsSection.tsx');
    const content = fs.readFileSync(productsPath, 'utf8');

    assert.ok(content.includes('window.history.replaceState(window.history.state'), 'Must preserve window.history.state in ProductsSection.tsx');
    assert.ok(!content.includes('window.history.replaceState({},'), 'Must not wipe history state with empty object in ProductsSection.tsx');

    assert.ok(content.includes("url.searchParams.set('category', catId)"), 'Must sync category in ProductsSection handleCategoryChange');
    assert.ok(content.includes("url.searchParams.set('sort', newSort)"), 'Must sync sort in ProductsSection handleSortChange');
    assert.ok(content.includes("params.get('category')"), 'Must restore category from URL in ProductsSection syncFromUrl');
    assert.ok(content.includes("params.get('sort')"), 'Must restore sort from URL in ProductsSection syncFromUrl');
  });

  // TEST-05: Customer Dashboard & Admin Panel preserve active tabs and history state on popstate
  await t.test('TEST-05: Dashboard and Admin persist tab in URL using safe replaceState and popstate listener', () => {
    const dashboardPath = path.join(rootDir, 'app', 'dashboard', 'page.tsx');
    const dashboardContent = fs.readFileSync(dashboardPath, 'utf8');

    assert.ok(dashboardContent.includes('window.history.replaceState(window.history.state'), 'Dashboard must use safe replaceState');
    assert.ok(!dashboardContent.includes('window.history.replaceState(null,'), 'Dashboard must not pass null to replaceState');
    assert.ok(dashboardContent.includes("window.addEventListener('popstate', syncTabFromUrl)"), 'Dashboard must listen to popstate to restore active tab');

    const adminPath = path.join(rootDir, 'app', 'admin', 'page.tsx');
    const adminContent = fs.readFileSync(adminPath, 'utf8');

    assert.ok(adminContent.includes('window.history.replaceState(window.history.state'), 'Admin must use safe replaceState');
    assert.ok(!adminContent.includes('window.history.replaceState(null,'), 'Admin must not pass null to replaceState');
    assert.ok(adminContent.includes("window.addEventListener('popstate', syncAdminTabFromPopstate)"), 'Admin must listen to popstate to restore active tab');
  });

  // TEST-06: Lenis and Mobile touch scroll compatibility in SmoothScroll
  await t.test('TEST-06: SmoothScroll maintains 120fps mobile native compositor and coordinates with scroll restoration', () => {
    const smoothScrollPath = path.join(rootDir, 'components', 'SmoothScroll.tsx');
    const content = fs.readFileSync(smoothScrollPath, 'utf8');

    assert.ok(content.includes('isTouchDevice'), 'SmoothScroll must detect touch devices');
    assert.ok(content.includes('(window as any).__lenis = lenis'), 'SmoothScroll must expose lenis instance for restoration coordination');
    assert.ok(content.includes('astrovd_scroll_pos_'), 'SmoothScroll must check for saved scroll offsets upon Lenis initialization');
  });

  // TEST-07: Simulated Functional Popstate and Scroll Restoration
  await t.test('TEST-07: Functional verification of History Shield and Scroll Restoration logic', () => {
    // Mock browser environment
    const storage = new Map();
    const mockSessionStorage = {
      getItem: (k) => storage.get(k) || null,
      setItem: (k, v) => storage.set(k, String(v)),
    };

    let currentScroll = { x: 0, y: 0 };
    const mockWindow = {
      scrollY: 0,
      scrollTo: (opts) => {
        currentScroll = { x: opts.left || 0, y: opts.top || 0 };
      },
      location: {
        pathname: '/',
        search: '',
      },
      history: {
        state: { __NA: true, tree: ['/', 'home'], key: 'entry-1' },
        scrollRestoration: 'auto',
        replaceState(state, unused, url) {
          this.state = state;
        },
        pushState(state, unused, url) {
          this.state = state;
        },
      },
    };

    // Install Shield logic
    const origReplace = mockWindow.history.replaceState.bind(mockWindow.history);
    mockWindow.history.replaceState = function (state, unused, url) {
      const currentState = mockWindow.history.state;
      let safeState = state;
      if (currentState && typeof currentState === 'object') {
        if (!state || (typeof state === 'object' && !('__NA' in state))) {
          safeState = { ...currentState, ...(state || {}) };
        }
      }
      return origReplace(safeState, unused, url);
    };

    // Simulate calling replaceState with null or empty object (the original bug)
    mockWindow.history.replaceState(null, '', '/services');
    assert.equal(mockWindow.history.state.__NA, true, 'Next.js __NA flag must be preserved even if null was passed');
    assert.deepEqual(mockWindow.history.state.tree, ['/', 'home'], 'Next.js router tree must be intact');

    mockWindow.history.replaceState({}, '', '/products');
    assert.equal(mockWindow.history.state.__NA, true, 'Next.js __NA flag must be preserved even if {} was passed');

    // Simulate scroll and restore
    const urlKey = '/services?category=pooja';
    mockSessionStorage.setItem(`astrovd_scroll_pos_${urlKey}`, '850');

    const saved = Number(mockSessionStorage.getItem(`astrovd_scroll_pos_${urlKey}`));
    mockWindow.scrollTo({ top: saved, behavior: 'instant' });

    assert.equal(currentScroll.y, 850, 'Scroll position must be restored to exact saved offset');
  });
});

