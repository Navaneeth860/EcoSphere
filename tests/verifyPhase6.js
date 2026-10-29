import dns from 'dns';
try {
  dns.setDefaultResultOrder('ipv4first');
} catch (e) {}

const BASE_URL = 'http://localhost:5000/api/v1';

async function runPhase6Tests() {
  console.log('🧪 Starting Phase 6 Backend Verification Audit...');
  let cookieHeader = '';

  const testUser = {
    name: 'BMSCE Test Student',
    email: `student.phase6.${Date.now()}@bmsce.ac.in`,
    password: 'password123',
    university: 'B.M.S. College of Engineering (BMSCE), Basavanagudi, Bengaluru',
    major: 'B.E. Computer Science & Engineering'
  };

  // 1. Register test user to get cookie
  console.log(`\n1️⃣ Testing Registration (${testUser.email})...`);
  const regRes = await fetch(`${BASE_URL}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(testUser)
  });

  const regData = await regRes.json();
  if (!regRes.ok || !regData.success) {
    throw new Error(`Registration failed: ${JSON.stringify(regData)}`);
  }
  console.log('✅ Registered test user successfully. ID:', regData.user.id);

  const rawCookie = regRes.headers.get('set-cookie');
  if (rawCookie) {
    cookieHeader = rawCookie.split(';')[0];
    console.log('✅ Captured session cookie from Set-Cookie header.');
  } else {
    throw new Error('No Set-Cookie header received!');
  }

  // 2. Test saving onboarding baseline to Supabase
  console.log('\n2️⃣ Testing Onboarding Baseline Persistence (POST /api/v1/onboarding)...');
  const onbPayload = {
    commuteMode: 'metro',
    goingDistanceKm: 12,
    comingDistanceKm: 12,
    commuteDaysPerWeek: 5,
    housingType: 'hostel_room',
    electricityKwh: 60,
    dietType: 'pure_veg',
    clothingItemsPerMonth: 1,
    thriftingPref: 'occasional',
    wasteBagsPerWeek: 1.5,
    recyclesRegularly: true
  };

  const onbRes = await fetch(`${BASE_URL}/onboarding`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Cookie': cookieHeader
    },
    body: JSON.stringify(onbPayload)
  });

  const onbData = await onbRes.json();
  if (!onbRes.ok || !onbData.success) {
    throw new Error(`Saving onboarding failed: ${JSON.stringify(onbData)}`);
  }
  console.log('✅ Onboarding baseline saved in Supabase PostgreSQL!');
  console.log('   Baseline Total:', onbData.data.baseline.total, 'kg CO2/year');

  // 3. Test retrieving saved onboarding profile
  console.log('\n3️⃣ Testing Onboarding Retrieval (GET /api/v1/onboarding)...');
  const getOnbRes = await fetch(`${BASE_URL}/onboarding`, {
    headers: { 'Cookie': cookieHeader }
  });
  const getOnbData = await getOnbRes.json();
  if (!getOnbRes.ok || !getOnbData.success || !getOnbData.data) {
    throw new Error(`Failed to retrieve onboarding: ${JSON.stringify(getOnbData)}`);
  }
  console.log('✅ Onboarding retrieved from Supabase. Commute mode:', getOnbData.data.commuteMode);

  // 4. Test logging a new activity (POST /api/v1/activities)
  console.log('\n4️⃣ Testing Activity Creation (POST /api/v1/activities)...');
  const actPayload = {
    category: 'transport',
    subtype: 'metro',
    label: 'Namma Metro Green Line (National College -> Lalbagh)',
    quantity: 14,
    unit: 'km',
    activityDate: new Date().toISOString().split('T')[0],
    note: 'Commute to BMSCE campus'
  };

  const actRes = await fetch(`${BASE_URL}/activities`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Cookie': cookieHeader
    },
    body: JSON.stringify(actPayload)
  });

  const actData = await actRes.json();
  if (!actRes.ok || !actData.success) {
    throw new Error(`Creating activity failed: ${JSON.stringify(actData)}`);
  }
  const createdActId = actData.data.id;
  console.log('✅ Activity created in Supabase PostgreSQL!');
  console.log('   Activity ID:', createdActId);
  console.log('   Calculated CO2:', actData.data.co2Kg, 'kg');

  // 5. Test fetching user activities (GET /api/v1/activities)
  console.log('\n5️⃣ Testing Fetching Activities (GET /api/v1/activities)...');
  const listRes = await fetch(`${BASE_URL}/activities`, {
    headers: { 'Cookie': cookieHeader }
  });
  const listData = await listRes.json();
  if (!listRes.ok || !listData.success || !Array.isArray(listData.data)) {
    throw new Error(`Fetching activities failed: ${JSON.stringify(listData)}`);
  }
  console.log(`✅ Fetched ${listData.count} activity from Supabase.`);
  const found = listData.data.find(a => a.id === createdActId);
  if (!found) {
    throw new Error('Created activity was not found in the list!');
  }
  console.log('✅ Activity record confirmed in query results.');

  // 6. Test updating the activity (PUT /api/v1/activities/:id)
  console.log('\n6️⃣ Testing Activity Update (PUT /api/v1/activities/:id)...');
  const updateRes = await fetch(`${BASE_URL}/activities/${createdActId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Cookie': cookieHeader
    },
    body: JSON.stringify({
      quantity: 28,
      note: 'Round trip National College -> Lalbagh'
    })
  });
  const updateData = await updateRes.json();
  if (!updateRes.ok || !updateData.success) {
    throw new Error(`Updating activity failed: ${JSON.stringify(updateData)}`);
  }
  console.log('✅ Activity updated in Supabase! New CO2:', updateData.data.co2Kg, 'kg');

  // 7. Test deleting the activity (DELETE /api/v1/activities/:id)
  console.log('\n7️⃣ Testing Activity Deletion (DELETE /api/v1/activities/:id)...');
  const delRes = await fetch(`${BASE_URL}/activities/${createdActId}`, {
    method: 'DELETE',
    headers: { 'Cookie': cookieHeader }
  });
  const delData = await delRes.json();
  if (!delRes.ok || !delData.success) {
    throw new Error(`Deleting activity failed: ${JSON.stringify(delData)}`);
  }
  console.log('✅ Activity deleted from Supabase PostgreSQL!');

  console.log('\n🎉 ALL 7 PHASE 6 TESTS PASSED WITH 100% SUCCESS!');
}

runPhase6Tests().catch(err => {
  console.error('\n❌ Phase 6 Verification Test Failed:', err.message);
  process.exit(1);
});

