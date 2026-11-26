/**
 * ============================================================================
 * FILE: tests/verifyPhase8.js
 * MODULE: Phase 8 Automated Verification Suite (Recommendations & Badges)
 * ============================================================================
 *
 * DESCRIPTION:
 *   End-to-end integration test against the live Express + Supabase backend
 *   verifying Phase 8 deliverables:
 *     1. Auth registration & cookie capture
 *     2. Persistent climate recommendations (GET /api/v1/recommendations,
 *        PATCH /:id/status -> adopted, and POST /chat live telemetry Q&A)
 *     3. Automated badge awarding (initially 0 unlocked -> log >= 5 kg
 *        kabadiwala_recycled waste + >= 50 km metro commute -> POST /badges/evaluate
 *        automatically unlocks `badge_gujri_hero` & `badge_namma_metro` in `user_badges`)
 *
 * WHAT IS INSIDE THIS FILE:
 *   - request(): Fetch wrapper preserving session cookie
 *   - assert(): Strict test assertion helper
 *   - runVerification(): Sequential Phase 8 integration test runner
 *
 * WHERE TO EDIT IN THIS FILE:
 *   - To change API base URL -> Edit BASE_URL constant
 * ============================================================================
 */

const BASE_URL = 'http://localhost:5000/api/v1';

let cookieHeader = '';

// ============================================================================
// HELPER: HTTP REQUEST WITH COOKIE JAR
// ============================================================================
async function request(path, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...(cookieHeader ? { Cookie: cookieHeader } : {}),
    ...(options.headers || {})
  };

  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers
  });

  const setCookie = res.headers.get('set-cookie');
  if (setCookie) {
    const tokenPart = setCookie.split(';')[0];
    if (tokenPart.startsWith('ecosphere_token=')) {
      cookieHeader = tokenPart;
    }
  }

  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

// ============================================================================
// HELPER: TEST ASSERTION
// ============================================================================
function assert(condition, message) {
  if (!condition) {
    throw new Error(`ASSERTION FAILED: ${message}`);
  }
  console.log(`  [PASS] ${message}`);
}

// ============================================================================
// MAIN TEST RUNNER: PHASE 8 VERIFICATION
// ============================================================================
async function runVerification() {
  console.log('==========================================================');
  console.log('ECOSPHERE PHASE 8 VERIFICATION SUITE');
  console.log('==========================================================');

  const uniqueEmail = `phase8_test_${Date.now()}@bmsce.ac.in`;

  // --------------------------------------------------------------------------
  // STEP 1: REGISTER TEST STUDENT
  // --------------------------------------------------------------------------
  console.log('\n[1/5] Registering temporary Phase 8 test student...');
  const reg = await request('/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      name: 'Phase 8 Verifier',
      email: uniqueEmail,
      password: 'EcoPassword123!',
      campus: 'BMSCE Basavanagudi'
    })
  });
  assert(reg.status === 201 && reg.data.success, `User registered (${uniqueEmail})`);
  assert(Boolean(cookieHeader), 'HttpOnly ecosphere_token cookie received');

  // --------------------------------------------------------------------------
  // STEP 2: PERSISTENT CLIMATE RECOMMENDATIONS (GET, PATCH STATUS, CHAT)
  // --------------------------------------------------------------------------
  console.log('\n[2/5] Testing Persistent Recommendations & AI Coach...');
  const recsRes = await request('/recommendations');
  assert(
    recsRes.status === 200 && recsRes.data.success && recsRes.data.count >= 4,
    `GET /api/v1/recommendations persisted ${recsRes.data.count} recommendations`
  );

  const firstRec = recsRes.data.data[0];
  const adoptRes = await request(`/recommendations/${firstRec.id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status: 'adopted' })
  });
  assert(
    adoptRes.status === 200 && adoptRes.data.data.status === 'adopted',
    `PATCH /recommendations/${firstRec.id}/status updated to 'adopted'`
  );

  // Confirm status persists across subsequent GET
  const recsReload = await request('/recommendations');
  const reloadedFirst = recsReload.data.data.find((r) => r.id === firstRec.id);
  assert(
    reloadedFirst && reloadedFirst.status === 'adopted',
    'Adopted status persisted in Supabase across subsequent GET'
  );

  const chatRes = await request('/recommendations/chat', {
    method: 'POST',
    body: JSON.stringify({ query: 'How does Namma Metro compare to Activa?' })
  });
  assert(
    chatRes.status === 200 && chatRes.data.success && Boolean(chatRes.data.data.answer),
    'POST /api/v1/recommendations/chat returned live telemetry answer'
  );

  // --------------------------------------------------------------------------
  // STEP 3: CHECK INITIAL BADGE STATE
  // --------------------------------------------------------------------------
  console.log('\n[3/5] Checking initial badge state...');
  const initialBadges = await request('/badges');
  assert(
    initialBadges.status === 200 && initialBadges.data.success && initialBadges.data.count >= 5,
    `GET /api/v1/badges returned ${initialBadges.data.count} seeded campus badges`
  );
  assert(
    initialBadges.data.unlockedCount === 0,
    `Fresh user starts with 0 unlocked badges (got ${initialBadges.data.unlockedCount})`
  );

  // --------------------------------------------------------------------------
  // STEP 4: LOG QUALIFYING ACTIVITIES & TRIGGER AUTOMATED BADGE EVALUATION
  // --------------------------------------------------------------------------
  console.log('\n[4/5] Logging qualifying activities & evaluating all 5 badge rules...');
  const wasteAct = await request('/activities', {
    method: 'POST',
    body: JSON.stringify({
      category: 'waste',
      subtype: 'kabadiwala_recycled',
      label: 'VTU Exam Notes to Gujri',
      quantity: 6,
      unit: 'kg',
      activityDate: '2026-10-15'
    })
  });
  assert(wasteAct.status === 201, 'Logged 6 kg kabadiwala_recycled waste activity');

  const metroAct = await request('/activities', {
    method: 'POST',
    body: JSON.stringify({
      category: 'transport',
      subtype: 'metro',
      label: 'Namma Metro Green Line Round-Trip',
      quantity: 16,
      unit: 'km',
      activityDate: '2026-10-16'
    })
  });
  assert(metroAct.status === 201, 'Logged 16 km metro commute activity');

  const walkAct = await request('/activities', {
    method: 'POST',
    body: JSON.stringify({
      category: 'transport',
      subtype: 'walking',
      label: 'Walk across Gandhi Bazaar',
      quantity: 2,
      unit: 'km',
      activityDate: '2026-10-17'
    })
  });
  assert(walkAct.status === 201, 'Logged 2 km walking activity');

  const energyAct = await request('/activities', {
    method: 'POST',
    body: JSON.stringify({
      category: 'energy',
      subtype: 'hostel_room',
      label: 'Low Hostel Electricity Week',
      quantity: 15,
      unit: 'kWh',
      activityDate: '2026-10-18'
    })
  });
  assert(energyAct.status === 201, 'Logged 15 kWh hostel energy activity');

  const foodAct = await request('/activities', {
    method: 'POST',
    body: JSON.stringify({
      category: 'food',
      subtype: 'pure_veg',
      label: 'Canteen Veg Thali',
      quantity: 1,
      unit: 'day',
      activityDate: '2026-10-19'
    })
  });
  assert(foodAct.status === 201, 'Logged 5th activity (5 total activities -> Hasiru Bengaluru)');

  const evalRes = await request('/badges/evaluate', { method: 'POST' });
  assert(evalRes.status === 200 && evalRes.data.success, 'POST /api/v1/badges/evaluate succeeded');
  assert(
    evalRes.data.newlyAwarded.includes('badge_gujri_hero') &&
    evalRes.data.newlyAwarded.includes('badge_namma_metro') &&
    evalRes.data.newlyAwarded.includes('badge_gandhi_bazaar') &&
    evalRes.data.newlyAwarded.includes('badge_bmsce_energy') &&
    evalRes.data.newlyAwarded.includes('badge_hasiru_bengaluru'),
    `Automatically awarded all 5 badges (${evalRes.data.newlyAwarded.join(', ')})`
  );

  // --------------------------------------------------------------------------
  // STEP 5: VERIFY IDEMPOTENCY & CLEANUP
  // --------------------------------------------------------------------------
  console.log('\n[5/5] Verifying badge idempotency & cleaning up test activities...');
  const evalAgain = await request('/badges/evaluate', { method: 'POST' });
  assert(
    evalAgain.status === 200 && evalAgain.data.newlyAwarded.length === 0 && evalAgain.data.unlockedCount === 5,
    'Re-evaluation is idempotent (0 duplicates, unlockedCount=5)'
  );

  for (const act of [wasteAct, metroAct, walkAct, energyAct, foodAct]) {
    if (act.data.data?.id) await request(`/activities/${act.data.data.id}`, { method: 'DELETE' });
  }

  console.log('\n==========================================================');
  console.log('ALL PHASE 8 VERIFICATION CHECKS PASSED (100%)');
  console.log('==========================================================\n');
}

runVerification().catch((err) => {
  console.error('\n❌ VERIFICATION FAILED:', err.message);
  process.exit(1);
});

