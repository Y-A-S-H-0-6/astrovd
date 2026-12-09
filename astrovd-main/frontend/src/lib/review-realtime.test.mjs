import { io } from 'socket.io-client';

const BACKEND_URL = 'http://localhost:5001';

async function testReviewRealtime() {
  console.log('🌟 Testing Review Real-Time Sync & Moderation Workflow...\n');

  // 1. Authenticate Admin
  const adminLoginRes = await fetch(`${BACKEND_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'yash@astrovd.com', password: 'password123' }),
  });
  if (!adminLoginRes.ok) throw new Error('Admin login failed');
  const adminData = await adminLoginRes.json();
  const adminToken = adminData.token || adminData.accessToken;
  console.log('✅ Admin authenticated, token:', adminToken ? 'present' : 'missing');

  // 2. Connect public WebSocket
  const publicSocket = io(BACKEND_URL, { transports: ['websocket'] });
  await new Promise((resolve) => publicSocket.on('connect', resolve));
  console.log('✅ Public WebSocket connected:', publicSocket.id);

  // Set up event listener
  const receivedEvents = [];
  publicSocket.on('reviews:changed', (data) => {
    receivedEvents.push(data);
  });

  // Step A: User submits a review
  console.log('\n--- Step A: User submits a new review ---');
  const reviewPayload = {
    userName: 'Kavita Sharma',
    city: 'Jaipur',
    rating: 5,
    serviceName: 'Kundli Milan & Marriage Guidance',
    review: 'Test real-time review by Kavita: Outstanding astrological clarity and guidance!',
  };

  const createRes = await fetch(`${BACKEND_URL}/api/content/reviews`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(reviewPayload),
  });
  if (!createRes.ok) throw new Error(`Create review failed: ${createRes.status}`);
  const createdReview = await createRes.json();
  console.log(`✅ Review created with ID: ${createdReview.id}, Status: ${createdReview.status}`);

  if (createdReview.status !== 'PENDING') {
    throw new Error(`Expected new review status to be PENDING, got ${createdReview.status}`);
  }

  // Wait 500ms
  await new Promise((r) => setTimeout(r, 600));

  // Step B: Verify that public reviews endpoint DOES NOT show this review yet
  console.log('\n--- Step B: Check public reviews (Should NOT show PENDING review) ---');
  const pubRes1 = await fetch(`${BACKEND_URL}/api/content/reviews/public?_t=${Date.now()}`, { cache: 'no-store' });
  const pubData1 = await pubRes1.json();
  const reviews1 = Array.isArray(pubData1) ? pubData1 : pubData1.reviews || [];
  const foundPending = reviews1.find((r) => r.id === createdReview.id);
  if (foundPending) {
    throw new Error('FAILED: PENDING review should NOT appear in public reviews before admin approval!');
  }
  console.log('✅ Verified: Unapproved review is NOT visible in public reviews.');

  // Step C: Admin publishes the review
  console.log('\n--- Step C: Admin PUBLISHES the review ---');
  receivedEvents.length = 0;
  const publishRes = await fetch(`${BACKEND_URL}/api/content/reviews/${createdReview.id}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({ status: 'PUBLISHED' }),
  });
  if (!publishRes.ok) throw new Error(`Publish review failed: ${publishRes.status}`);
  const publishedReview = await publishRes.json();
  console.log(`✅ Review status updated to: ${publishedReview.status}`);

  // Wait for WebSocket event
  await new Promise((r) => setTimeout(r, 600));
  if (receivedEvents.length === 0) {
    throw new Error('FAILED: WebSocket reviews:changed event was NOT received upon status change!');
  }
  console.log(`✅ Real-time WebSocket event received: reviews:changed (${receivedEvents[0].action})`);

  // Step D: Verify that public reviews endpoint NOW SHOWS the published review!
  console.log('\n--- Step D: Check public reviews (Should NOW show PUBLISHED review) ---');
  const pubRes2 = await fetch(`${BACKEND_URL}/api/content/reviews/public?_t=${Date.now()}`, { cache: 'no-store' });
  const pubData2 = await pubRes2.json();
  const reviews2 = Array.isArray(pubData2) ? pubData2 : pubData2.reviews || [];
  const foundPublished = reviews2.find((r) => r.id === createdReview.id);
  if (!foundPublished) {
    throw new Error('FAILED: PUBLISHED review must appear in public reviews in real time!');
  }
  console.log(`✅ Verified: Published review "${foundPublished.review}" is LIVE in public reviews!`);

  // Step E: Admin UNPUBLISHES the review
  console.log('\n--- Step E: Admin UNPUBLISHES the review ---');
  receivedEvents.length = 0;
  const unpublishRes = await fetch(`${BACKEND_URL}/api/content/reviews/${createdReview.id}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({ status: 'PENDING' }),
  });
  if (!unpublishRes.ok) throw new Error(`Unpublish review failed: ${unpublishRes.status}`);
  console.log('✅ Review status updated back to PENDING');

  // Wait for WebSocket event
  await new Promise((r) => setTimeout(r, 600));
  if (receivedEvents.length === 0) {
    throw new Error('FAILED: WebSocket reviews:changed event was NOT received upon unpublish!');
  }
  console.log(`✅ Real-time WebSocket event received: reviews:changed (${receivedEvents[0].action})`);

  // Step F: Verify that public reviews endpoint NO LONGER shows the review
  console.log('\n--- Step F: Check public reviews (Should NO LONGER show unpublished review) ---');
  const pubRes3 = await fetch(`${BACKEND_URL}/api/content/reviews/public?_t=${Date.now()}`, { cache: 'no-store' });
  const pubData3 = await pubRes3.json();
  const reviews3 = Array.isArray(pubData3) ? pubData3 : pubData3.reviews || [];
  const foundUnpublished = reviews3.find((r) => r.id === createdReview.id);
  if (foundUnpublished) {
    throw new Error('FAILED: Unpublished review must NOT appear in public reviews!');
  }
  console.log('✅ Verified: Unpublished review was immediately removed from public reviews in real time!');

  // Cleanup: Delete test review
  await fetch(`${BACKEND_URL}/api/content/reviews/${createdReview.id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  console.log('✅ Test review cleaned up from database');

  publicSocket.disconnect();
  console.log('\n🎉 ALL REVIEW REAL-TIME & MODERATION TESTS PASSED PERFECTLY!\n');
}

testReviewRealtime().catch((err) => {
  console.error('\n❌ Test Error:', err);
  process.exit(1);
});
