import { io } from 'socket.io-client';

const BACKEND_URL = 'http://localhost:5001';

async function runFullQAAudit() {
  console.log('====================================================');
  console.log('🛡️  AstroVD COMPREHENSIVE QA & SECURITY AUDIT SUITE 🛡️');
  console.log('====================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`  ✅ PASS: ${message}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${message}`);
      failed++;
    }
  }

  // ==========================================
  // SECTION 1: AUTHENTICATION, OTP & PASSWORDS
  // ==========================================
  console.log('🔹 [SECTION 1] AUTHENTICATION, OTP & FORGOT PASSWORD:');

  const testTimestamp = Date.now();
  const testEmail = `test_${testTimestamp}@astrovd-qa.com`;
  const testPhone = `+9198${testTimestamp.toString().slice(-8)}`;
  const testPassword = 'Password@123';
  let userToken = '';
  let adminToken = '';

  // 1.0 Admin / Superadmin Login (First step)
  const adminLoginRes = await fetch(`${BACKEND_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': '127.0.0.10' },
    body: JSON.stringify({
      email: 'yash@astrovd.com',
      password: 'password123',
    }),
  });
  const adminLoginData = await adminLoginRes.json();
  adminToken = adminLoginData.token || adminLoginData.accessToken;
  assert(adminLoginRes.status === 200 && Boolean(adminToken), `Admin / Superadmin login successful (Role: ${adminLoginData.user?.role})`);

  // 1.1 Register
  const regRes = await fetch(`${BACKEND_URL}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': '127.0.0.20' },
    body: JSON.stringify({
      email: testEmail,
      password: testPassword,
      name: 'QA Devotee Tester',
      phone: testPhone,
    }),
  });
  const regData = await regRes.json();
  assert(regRes.status === 201 || regRes.status === 200, `Register new user (${regRes.status})`);
  assert(regData.token || regData.accessToken || regData.user, 'Registration returns token/user session');

  // 1.2 Duplicate Registration (Conflict)
  const dupRes = await fetch(`${BACKEND_URL}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': '127.0.0.21' },
    body: JSON.stringify({
      email: testEmail,
      password: testPassword,
      name: 'Duplicate',
      phone: testPhone,
    }),
  });
  assert(dupRes.status === 409, `Duplicate registration rejected with 409 Conflict (${dupRes.status})`);

  // 1.3 Login Valid
  const loginRes = await fetch(`${BACKEND_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': '127.0.0.22' },
    body: JSON.stringify({
      email: testEmail,
      password: testPassword,
    }),
  });
  const loginData = await loginRes.json();
  assert(loginRes.status === 200, `Login with correct credentials (${loginRes.status})`);
  userToken = loginData.token || loginData.accessToken;
  assert(Boolean(userToken), 'JWT token returned on valid login');

  // 1.4 Login Invalid Password
  const badLoginRes = await fetch(`${BACKEND_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': '127.0.0.23' },
    body: JSON.stringify({
      email: testEmail,
      password: 'WrongPassword999',
    }),
  });
  assert(badLoginRes.status === 401 || badLoginRes.status === 429, `Invalid password rejected (${badLoginRes.status})`);

  // 1.5 Authenticated Profile Check
  const profRes = await fetch(`${BACKEND_URL}/api/auth/profile`, {
    headers: { Authorization: `Bearer ${userToken}` },
  });
  const profData = await profRes.json();
  assert(profRes.status === 200, `Protected profile route accessible with JWT (${profRes.status})`);
  assert(profData.email?.toLowerCase() === testEmail.toLowerCase(), 'Profile email matches authenticated user');

  // 1.6 Unauthenticated Profile Check
  const unauthProfRes = await fetch(`${BACKEND_URL}/api/auth/profile`);
  assert(unauthProfRes.status === 401, `Unauthenticated request to profile rejected with 401 (${unauthProfRes.status})`);

  // 1.7 Forgot Password Request
  const forgotRes = await fetch(`${BACKEND_URL}/api/auth/forgot-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: testEmail }),
  });
  const forgotData = await forgotRes.json();
  assert(forgotRes.status === 200, `Forgot password dispatched reset token (${forgotRes.status})`);
  assert(forgotData.message?.includes('dispatched') || forgotData.message?.includes('link'), 'Forgot password user-facing notice returned');

  // 1.9 OTP Email Resend
  const resendOtpRes = await fetch(`${BACKEND_URL}/api/auth/resend-email-otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: testEmail }),
  });
  const resendOtpData = await resendOtpRes.json();
  assert(resendOtpRes.status === 200, `Resend email OTP endpoint returns 200 (${resendOtpRes.status})`);

  // 1.10 OTP Invalid Code Rejection
  const badOtpRes = await fetch(`${BACKEND_URL}/api/auth/verify-email-otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: testEmail, otp: '000000' }),
  });
  assert(badOtpRes.status === 400, `Invalid OTP rejected with 400 Bad Request (${badOtpRes.status})`);

  // ==========================================
  // SECTION 2: ACCESS CONTROL & RBAC SECURITY
  // ==========================================
  console.log('\n🔹 [SECTION 2] ACCESS CONTROL & RBAC SECURITY:');

  // 2.1 Customer cannot access Admin endpoints
  const rbacServiceRes = await fetch(`${BACKEND_URL}/api/admin/services`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${userToken}`,
    },
    body: JSON.stringify({ title: 'Hacked Service' }),
  });
  assert(rbacServiceRes.status === 403, `Regular customer forbidden from Admin Services (403 Forbidden)`);

  const rbacProductRes = await fetch(`${BACKEND_URL}/api/admin/products`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${userToken}`,
    },
    body: JSON.stringify({ name: 'Hacked Product' }),
  });
  assert(rbacProductRes.status === 403, `Regular customer forbidden from Admin Products (403 Forbidden)`);

  const rbacBlogRes = await fetch(`${BACKEND_URL}/api/content/blog`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${userToken}`,
    },
    body: JSON.stringify({ title: 'Hacked Blog' }),
  });
  assert(rbacBlogRes.status === 403, `Regular customer forbidden from Admin Blog (403 Forbidden)`);

  // ==========================================
  // SECTION 3: SERVICES CRUD FUNCTIONALITY
  // ==========================================
  console.log('\n🔹 [SECTION 3] SERVICES CRUD FUNCTIONALITY:');

  let testServiceId = `qa_service_${Date.now()}`;
  // 3.1 Create Service
  const createSvcRes = await fetch(`${BACKEND_URL}/api/admin/services`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({
      id: testServiceId,
      title: 'QA Vedic Maha Rudrabhishek',
      categoryKey: 'pooja',
      categoryTag: 'RUDRA PUJA',
      desc: 'Comprehensive Vedic Rudrabhishek with sacred samagri and Varanasi priests.',
      pandit: 'Dr. Pandit Vishal Dubey',
      price: '₹5,100',
      priceNumber: 5100,
      durationMinutes: 60,
    }),
  });
  const svcData = await createSvcRes.json();
  if (svcData.id) testServiceId = svcData.id;
  assert(createSvcRes.status === 201 || createSvcRes.status === 200, `Admin create new service (${createSvcRes.status})`);

  // 3.2 Update Service
  const updateSvcRes = await fetch(`${BACKEND_URL}/api/admin/services/${testServiceId}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({
      title: 'QA Vedic Maha Rudrabhishek (Updated)',
      price: '₹5,500',
      priceNumber: 5500,
    }),
  });
  assert(updateSvcRes.status === 200, `Admin update service (${updateSvcRes.status})`);

  // 3.3 Delete Service
  const delSvcRes = await fetch(`${BACKEND_URL}/api/admin/services/${testServiceId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert(delSvcRes.status === 200, `Admin delete service (${delSvcRes.status})`);

  // ==========================================
  // SECTION 4: PRODUCTS CRUD FUNCTIONALITY
  // ==========================================
  console.log('\n🔹 [SECTION 4] PRODUCTS CRUD FUNCTIONALITY:');

  let testProdId = `qa_prod_${Date.now()}`;
  // 4.1 Create Product
  const createProdRes = await fetch(`${BACKEND_URL}/api/admin/products`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({
      id: testProdId,
      name: 'QA Siddha Rudraksha Mala 108',
      category: 'protection',
      price: 2499,
      originalPrice: 4999,
      desc: 'Energized 5-Mukhi Indonesian Rudraksha mala with silver capping.',
      image: '/products/prod-tiger-eye-macro.jpg',
      stock: 25,
      inStock: true,
    }),
  });
  const prodData = await createProdRes.json();
  if (prodData.id) testProdId = prodData.id;
  assert(createProdRes.status === 201 || createProdRes.status === 200, `Admin create new product (${createProdRes.status})`);

  // 4.2 Update Product
  const updateProdRes = await fetch(`${BACKEND_URL}/api/admin/products/${testProdId}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({
      price: 2299,
      stock: 30,
    }),
  });
  assert(updateProdRes.status === 200, `Admin update product (${updateProdRes.status})`);

  // 4.3 Delete Product
  const delProdRes = await fetch(`${BACKEND_URL}/api/admin/products/${testProdId}?force=true`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert(delProdRes.status === 200, `Admin delete product (${delProdRes.status})`);

  // ==========================================
  // SECTION 5: BLOG CRUD & PUBLISHING
  // ==========================================
  console.log('\n🔹 [SECTION 5] BLOG CRUD & PUBLISHING:');

  let createdBlogId = '';
  // 5.1 Create Blog Post
  const createBlogRes = await fetch(`${BACKEND_URL}/api/content/blog`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({
      title: 'QA Cosmic Energies & Planetary Transits',
      category: 'Planetary Transits',
      author: 'Dr. Pandit Vishal Dubey',
      readTime: '5 min read',
      image: '/blog/IMG_2542.jpg',
      excerpt: 'Exploring planetary shifts and auspicious dates for rituals in 2026.',
      content: ['Planets exert subtle vibrational resonance across energetic bodies.'],
      isPublished: true,
    }),
  });
  const blogData = await createBlogRes.json();
  createdBlogId = blogData.id;
  assert(createBlogRes.status === 201 || createBlogRes.status === 200, `Admin create blog post (${createBlogRes.status})`);
  assert(Boolean(createdBlogId), `Blog post ID created: ${createdBlogId}`);

  // 5.2 Update Blog Post
  const updateBlogRes = await fetch(`${BACKEND_URL}/api/content/blog/${createdBlogId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({
      title: 'QA Cosmic Energies & Planetary Transits (Revised)',
      readTime: '6 min read',
    }),
  });
  assert(updateBlogRes.status === 200, `Admin update blog post (${updateBlogRes.status})`);

  // 5.3 Toggle Blog Publish
  const pubBlogRes = await fetch(`${BACKEND_URL}/api/content/blog/${createdBlogId}/publish`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({ isPublished: false }),
  });
  assert(pubBlogRes.status === 200, `Admin toggle blog publish status to draft (${pubBlogRes.status})`);

  // 5.4 Delete Blog Post
  const delBlogRes = await fetch(`${BACKEND_URL}/api/content/blog/${createdBlogId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert(delBlogRes.status === 200, `Admin delete blog post (${delBlogRes.status})`);

  // ==========================================
  // SECTION 6: GALLERY CRUD
  // ==========================================
  console.log('\n🔹 [SECTION 6] GALLERY CRUD:');

  let createdGalId = '';
  // 6.1 Create Gallery Item
  const createGalRes = await fetch(`${BACKEND_URL}/api/content/gallery`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({
      title: 'QA Sacred Rudra Yagya at Dashashwamedh Ghat',
      category: 'pooja',
      image: '/gallery/IMG_2542.jpg',
      location: 'Varanasi Sanctum',
      description: 'Devotees participating in sacred ancient Vedic fire rituals.',
      isPublished: true,
    }),
  });
  const galData = await createGalRes.json();
  createdGalId = galData.id;
  assert(createGalRes.status === 201 || createGalRes.status === 200, `Admin create gallery item (${createGalRes.status})`);
  assert(Boolean(createdGalId), `Gallery item ID created: ${createdGalId}`);

  // 6.2 Update Gallery Item
  const updateGalRes = await fetch(`${BACKEND_URL}/api/content/gallery/${createdGalId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({
      title: 'QA Sacred Rudra Yagya (Honored)',
      location: 'Kashi Vishwanath Corridor',
    }),
  });
  assert(updateGalRes.status === 200, `Admin update gallery item (${updateGalRes.status})`);

  // 6.3 Delete Gallery Item
  const delGalRes = await fetch(`${BACKEND_URL}/api/content/gallery/${createdGalId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert(delGalRes.status === 200, `Admin delete gallery item (${delGalRes.status})`);

  // ==========================================
  // SECTION 7: REVIEWS CRUD
  // ==========================================
  console.log('\n🔹 [SECTION 7] REVIEWS CRUD:');

  let createdRevId = '';
  // 7.1 Submit Public Review
  const createRevRes = await fetch(`${BACKEND_URL}/api/content/reviews`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      userName: 'QA Devotee Seeker',
      city: 'Indore',
      country: 'India',
      rating: 5,
      review: 'Dr. Pandit Vishal Dubey provided profound insight into my career and family dasha.',
      serviceName: 'Vedic Kundli Consultation',
    }),
  });
  const revData = await createRevRes.json();
  createdRevId = revData.id;
  assert(createRevRes.status === 201 || createRevRes.status === 200, `Customer submit review (${createRevRes.status})`);

  // 7.2 Admin Approve Review
  const approveRevRes = await fetch(`${BACKEND_URL}/api/content/reviews/${createdRevId}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({ status: 'PUBLISHED' }),
  });
  assert(approveRevRes.status === 200, `Admin publish review (${approveRevRes.status})`);

  // 7.3 Admin Delete Review
  const delRevRes = await fetch(`${BACKEND_URL}/api/content/reviews/${createdRevId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert(delRevRes.status === 200, `Admin delete review (${delRevRes.status})`);

  // ==========================================
  // SECTION 8: SQL / NOSQL INJECTION & THREAT RESILIENCE
  // ==========================================
  console.log('\n🔹 [SECTION 8] INJECTION & INPUT SANITIZATION DEFENSE:');

  const sqlInjectionPayloads = [
    "' OR '1'='1",
    "'; DROP TABLE \"User\"; --",
    "1' UNION SELECT 1, 'admin', 'password', 'ADMIN'--",
  ];

  for (const payload of sqlInjectionPayloads) {
    const sqliLoginRes = await fetch(`${BACKEND_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: payload,
        password: 'password',
      }),
    });
    assert(
      sqliLoginRes.status === 401 || sqliLoginRes.status === 400 || sqliLoginRes.status === 429,
      `SQL Injection in email rejected safely (${sqliLoginRes.status}) for payload: ${payload.substring(0, 15)}...`
    );
  }

  // ==========================================
  // SUMMARY RESULTS
  // ==========================================
  console.log('\n====================================================');
  console.log(`📊 FINAL QA & SECURITY AUDIT SUMMARY:`);
  console.log(`   TOTAL TESTS PASSED: ${passed}`);
  console.log(`   TOTAL TESTS FAILED: ${failed}`);
  console.log('====================================================');

  if (failed === 0) {
    console.log('🌟 ZERO ERRORS DETECTED! ALL SYSTEMS OPERATIONAL & SECURE. 🌟');
    process.exit(0);
  } else {
    console.error(`⚠️ ${failed} test(s) failed. Investigation required.`);
    process.exit(1);
  }
}

runFullQAAudit().catch((err) => {
  console.error('Fatal QA error:', err);
  process.exit(1);
});
