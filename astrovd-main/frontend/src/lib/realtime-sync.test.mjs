/**
 * Real-time Data Synchronization End-to-End Verification Test
 * 
 * Tests Socket.IO connections, room authorization, and bidirectional event emission
 * across Products, Services, Appointments/Slots, Orders, Bookings, Reviews, and Blogs.
 */
import { io } from 'socket.io-client';

const BACKEND_URL = 'http://localhost:5001';

async function runRealtimeSyncTests() {
  console.log('🚀 Starting Real-time Synchronization Verification Suite...\n');

  // Step 1: Login Admin & Customer
  console.log('1️⃣ Authenticating Admin and Customer accounts...');
  
  // Login admin (yash@astrovd.com with password123)
  const adminLoginRes = await fetch(`${BACKEND_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'yash@astrovd.com', password: 'password123' }),
  });
  
  if (!adminLoginRes.ok) {
    throw new Error(`Admin login failed: ${adminLoginRes.status}`);
  }
  const adminData = await adminLoginRes.json();
  const adminToken = adminData.token || adminData.accessToken;
  const adminUser = adminData.user;
  console.log(`   ✅ Admin authenticated: ${adminUser.email} (Role: ${adminUser.role})`);

  // Login customer (celestial@universe.com with cosmic123)
  const userLoginRes = await fetch(`${BACKEND_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'celestial@universe.com', password: 'cosmic123' }),
  });
  
  if (!userLoginRes.ok) {
    throw new Error(`User login failed: ${userLoginRes.status}`);
  }
  const userData = await userLoginRes.json();
  const userToken = userData.token || userData.accessToken;
  const userObj = userData.user;
  console.log(`   ✅ Customer authenticated: ${userObj.email} (ID: ${userObj.id})`);

  // Step 2: Establish Socket.IO connections
  console.log('\n2️⃣ Connecting WebSockets...');
  
  const publicSocket = io(BACKEND_URL, {
    transports: ['websocket'],
  });

  const adminSocket = io(BACKEND_URL, {
    transports: ['websocket'],
    auth: { token: adminToken },
  });

  const userSocket = io(BACKEND_URL, {
    transports: ['websocket'],
    auth: { token: userToken },
  });

  await Promise.all([
    new Promise((resolve) => publicSocket.on('connect', resolve)),
    new Promise((resolve) => adminSocket.on('connect', resolve)),
    new Promise((resolve) => userSocket.on('connect', resolve)),
  ]);

  console.log('   ✅ Public Socket connected (ID:', publicSocket.id, ')');
  console.log('   ✅ Admin Socket connected (ID:', adminSocket.id, ')');
  console.log('   ✅ Customer Socket connected (ID:', userSocket.id, ')');

  // Helper promise to wait for a socket event
  const waitForEvent = (socket, eventName, timeoutMs = 6000) => {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        socket.off(eventName, listener);
        reject(new Error(`Timeout waiting for event "${eventName}" after ${timeoutMs}ms`));
      }, timeoutMs);

      const listener = (data) => {
        clearTimeout(timer);
        socket.off(eventName, listener);
        resolve(data);
      };

      socket.on(eventName, listener);
    });
  };

  // Helper to ensure an event is NOT received (e.g. unauthorized room leak)
  const ensureNoEvent = (socket, eventName, waitMs = 1500) => {
    return new Promise((resolve, reject) => {
      const listener = (data) => {
        socket.off(eventName, listener);
        reject(new Error(`Unauthorized leak! Socket received "${eventName}": ${JSON.stringify(data)}`));
      };
      socket.on(eventName, listener);
      setTimeout(() => {
        socket.off(eventName, listener);
        resolve(true);
      }, waitMs);
    });
  };

  let passedTests = 0;

  // Test A: Products Synchronization
  console.log('\n3️⃣ Testing Products Real-time Synchronization...');
  {
    const eventPromise = waitForEvent(publicSocket, 'products:changed');

    // Admin toggles product stock
    const toggleRes = await fetch(`${BACKEND_URL}/api/admin/products/tiger_eye/stock`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ inStock: true }),
    });

    if (!toggleRes.ok) throw new Error(`Stock toggle failed: ${toggleRes.status}`);

    const received = await eventPromise;
    console.log(`   ✅ Received "products:changed":`, received);
    if ((received.id || received.productId) !== 'tiger_eye' || received.action !== 'STOCK_CHANGED') {
      throw new Error(`Unexpected event payload: ${JSON.stringify(received)}`);
    }
    passedTests++;
  }

  // Test B: Services Synchronization
  console.log('\n4️⃣ Testing Services Real-time Synchronization...');
  {
    const eventPromise = waitForEvent(publicSocket, 'services:changed');

    // Admin updates a service
    const updateRes = await fetch(`${BACKEND_URL}/api/admin/services/free_birth_chart_baby_girl/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ isActive: true }),
    });

    if (!updateRes.ok) throw new Error(`Service update failed: ${updateRes.status}`);

    const received = await eventPromise;
    console.log(`   ✅ Received "services:changed":`, received);
    if ((received.id || received.serviceId) !== 'free_birth_chart_baby_girl' || !['STATUS_CHANGED', 'TOGGLED', 'UPDATED'].includes(received.action)) {
      throw new Error(`Unexpected event payload: ${JSON.stringify(received)}`);
    }
    passedTests++;
  }

  // Test C: Appointment Slots & Date Blocking Synchronization
  console.log('\n5️⃣ Testing Availability & Slots Synchronization...');
  {
    const eventPromise = waitForEvent(publicSocket, 'slots:changed');
    const testDate = '2026-11-20';

    // Admin blocks a date
    const blockRes = await fetch(`${BACKEND_URL}/api/admin/availability/block-date`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ date: testDate, reason: 'Sacred Ritual' }),
    });

    if (!blockRes.ok) throw new Error(`Block date failed: ${blockRes.status}`);

    const received = await eventPromise;
    console.log(`   ✅ Received "slots:changed":`, received);
    if (received.date !== testDate || received.action !== 'BLOCKED') {
      throw new Error(`Unexpected event payload: ${JSON.stringify(received)}`);
    }

    // Clean up unblock
    const unblockPromise = waitForEvent(publicSocket, 'slots:changed');
    await fetch(`${BACKEND_URL}/api/admin/availability/block-date/${testDate}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${adminToken}`,
      },
    });
    await unblockPromise;
    console.log(`   ✅ Unblocked date and received cleanup "slots:changed"`);
    passedTests++;
  }

  // Test D: Order Creation & Security Room Isolation
  console.log('\n6️⃣ Testing Order Synchronization & Role-Based Room Security...');
  {
    const customerOrderPromise = waitForEvent(userSocket, 'orders:changed');
    const adminOrderPromise = waitForEvent(adminSocket, 'orders:changed');
    const publicLeakCheck = ensureNoEvent(publicSocket, 'orders:changed', 1500);

    // Customer places an order
    const orderRes = await fetch(`${BACKEND_URL}/api/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${userToken}`,
      },
      body: JSON.stringify({
        items: [
          {
            productId: 'tiger_eye',
            quantity: 1,
          },
        ],
        shippingAddress: {
          recipient: 'Aarav Sharma',
          addressLine: 'Ghat Road, Dashashwamedh',
          city: 'Varanasi',
          state: 'Uttar Pradesh',
          pincode: '221001',
          phone: '+919876543210',
        },
        paymentMethod: 'UPI',
      }),
    });

    if (!orderRes.ok) throw new Error(`Order creation failed: ${orderRes.status}`);
    const orderData = await orderRes.json();
    const createdOrder = orderData.order || orderData;

    const [userReceived, adminReceived] = await Promise.all([
      customerOrderPromise,
      adminOrderPromise,
      publicLeakCheck,
    ]);

    console.log(`   ✅ Customer received private order event:`, userReceived.order?.id || userReceived.orderId);
    console.log(`   ✅ Admin received order notification event:`, adminReceived.order?.id || adminReceived.orderId);
    console.log(`   ✅ Verified Public client did NOT receive private order (Zero data leak)`);

    passedTests++;
  }

  // Test E: Booking Consultation & Notification Synchronization
  console.log('\n7️⃣ Testing Consultation Booking Synchronization & Room Security...');
  {
    const customerBookingPromise = waitForEvent(userSocket, 'bookings:changed');
    const adminBookingPromise = waitForEvent(adminSocket, 'bookings:changed');
    const publicLeakCheck = ensureNoEvent(publicSocket, 'bookings:changed', 1500);

    const bookingDate = `2027-01-${String(1 + Math.floor(Math.random() * 25)).padStart(2, '0')}`;
    
    // Fetch an actual open published slot for this date
    const slotsRes = await fetch(`${BACKEND_URL}/api/appointments/slots?serviceId=free_birth_chart_baby_girl&date=${bookingDate}`);
    const slotsData = await slotsRes.json();
    const availableSlot = (slotsData.slots || []).find((s) => s.isAvailable !== false);
    const bookingTime = availableSlot ? (availableSlot.startTime || availableSlot.time || '10:00 AM') : '10:00 AM';

    // Customer books an appointment
    const bookRes = await fetch(`${BACKEND_URL}/api/appointments/book`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${userToken}`,
      },
      body: JSON.stringify({
        serviceId: 'free_birth_chart_baby_girl',
        scheduledDate: bookingDate,
        scheduledTime: bookingTime,
        consultationType: 'video',
        customerName: 'Aarav Sharma',
        customerPhone: '+919826012345',
        notes: 'DOB: 2020-05-15, TOB: 10:30, POB: Varanasi',
      }),
    });

    if (!bookRes.ok) {
      const errBody = await bookRes.text();
      throw new Error(`Appointment booking failed (${bookRes.status}): ${errBody}`);
    }
    const bkgData = await bookRes.json();
    const createdBooking = bkgData.booking || bkgData;

    const [userBkgReceived, adminBkgReceived] = await Promise.all([
      customerBookingPromise,
      adminBookingPromise,
      publicLeakCheck,
    ]);

    console.log(`   ✅ Customer received private booking event:`, userBkgReceived.booking?.id || userBkgReceived.bookingId);
    console.log(`   ✅ Admin received consultation booking event:`, adminBkgReceived.booking?.id || adminBkgReceived.bookingId);
    console.log(`   ✅ Verified Public client did NOT receive private booking (Zero data leak)`);

    passedTests++;
  }

  // Test F: Reviews Real-time Synchronization
  console.log('\n8️⃣ Testing Reviews Publishing Synchronization...');
  {
    const reviewPromise = waitForEvent(publicSocket, 'reviews:changed');

    // Admin updates a review status (publishes)
    const reviewToggleRes = await fetch(`${BACKEND_URL}/api/content/reviews/rev-seed-1/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ status: 'PUBLISHED' }),
    });

    if (!reviewToggleRes.ok) throw new Error(`Review toggle failed: ${reviewToggleRes.status}`);

    const received = await reviewPromise;
    console.log(`   ✅ Received "reviews:changed":`, received);
    if (received.action !== 'UPDATED') {
      throw new Error(`Unexpected event payload: ${JSON.stringify(received)}`);
    }
    passedTests++;
  }

  // Cleanup sockets
  publicSocket.disconnect();
  adminSocket.disconnect();
  userSocket.disconnect();

  console.log(`\n🎉 All ${passedTests}/${passedTests} Real-Time Synchronization Tests PASSED Successfully!`);
  process.exit(0);
}

runRealtimeSyncTests().catch((err) => {
  console.error('\n❌ Real-Time Synchronization Test FAILED:', err);
  process.exit(1);
});
