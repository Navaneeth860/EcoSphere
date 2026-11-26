/**
 * ============================================================================
 * FILE: tests/verifyPhase7.js
 * MODULE: Phase 7 Automated Verification Suite (Goals CRUD + SQL Analytics)
 * ============================================================================
 *
 * DESCRIPTION:
 *   End-to-end integration test against the live Express + Supabase backend
 *   verifying Phase 7 deliverables:
 *     1. Auth registration & cookie/JWT session capture
 *     2. Goals CRUD: POST /api/v1/goals, GET, PATCH /:id/progress, DELETE /:id
 *     3. Activity seeding across distinct dates/months & categories
 *     4. SQL Aggregation verification: GET /api/v1/analytics/summary
 *
 * WHAT IS INSIDE THIS FILE:
 *   - request(): Lightweight fetch helper preserving session cookies
 *   - assert(): Strict assertion helper failing fast on mismatch
 *   - runVerification(): Sequential Phase 7 integration test runner
 *
 * WHERE TO EDIT IN THIS FILE:
 *   - To change API base URL -> Edit BASE_URL constant below
 *   - To add new Phase 7 assertions -> Edit runVerification()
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
// MAIN TEST RUNNER: PHASE 7 VERIFICATION
// ============================================================================
async function runVerification() {
  console.log('==========================================================');
  console.log('ECOSPHERE PHASE 7 VERIFICATION SUITE');
  console.log('==========================================================');

  const uniqueEmail = `phase7_test_${Date.now()}@bmsce.ac.in`;

  // --------------------------------------------------------------------------
  // STEP 1: REGISTER TEST STUDENT & OBTAIN AUTH COOKIE
  // --------------------------------------------------------------------------
  console.log('\n[1/5] Registering temporary Phase 7 test student...');
  const reg = await request('/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      name: 'Phase 7 Verifier',
      email: uniqueEmail,
      password: 'EcoPassword123!',
      campus: 'BMSCE Basavanagudi'
    })
  });
  assert(reg.status === 201 && reg.data.success, `User registered (${uniqueEmail})`);
  assert(Boolean(cookieHeader), 'HttpOnly ecosphere_token cookie received');

  // --------------------------------------------------------------------------
  // STEP 2: CREATE, LIST, AND INCREMENT SUSTAINABILITY GOAL
  // --------------------------------------------------------------------------
  console.log('\n[2/5] Testing Goals CRUD (POST, GET, PATCH /progress)...');
  const createdGoal = await request('/goals', {
    method: 'POST',
    body: JSON.stringify({
      title: 'Zero Single-Use Plastic Week',
      category: 'waste',
      targetValue: 2,
      unit: 'days',
      deadline: '2026-12-31',
      co2SavingsKg: 25
    })
  });
  assert(createdGoal.status === 201 && createdGoal.data.success, 'POST /api/v1/goals created goal');
  const goalId = createdGoal.data.data?.id;
  assert(Boolean(goalId), `Goal ID returned (${goalId})`);

  const listedGoals = await request('/goals');
  assert(listedGoals.status === 200 && listedGoals.data.count === 1, 'GET /api/v1/goals returns 1 goal');

  const inc1 = await request(`/goals/${goalId}/progress`, {
    method: 'PATCH',
    body: JSON.stringify({ increment: 1 })
  });
  assert(
    inc1.status === 200 && inc1.data.data.currentValue === 1 && inc1.data.data.status === 'in_progress',
    'PATCH /progress (1/2) -> currentValue=1, status=in_progress'
  );

  const inc2 = await request(`/goals/${goalId}/progress`, {
    method: 'PATCH',
    body: JSON.stringify({ increment: 1 })
  });
  assert(
    inc2.status === 200 && inc2.data.data.currentValue === 2 && inc2.data.data.status === 'achieved',
    'PATCH /progress (2/2) -> currentValue=2, status=achieved'
  );

  // --------------------------------------------------------------------------
  // STEP 3: SEED ACTIVITIES ACROSS DISTINCT DATES & CATEGORIES
  // --------------------------------------------------------------------------
  console.log('\n[3/5] Seeding activities across 2 months & 2 categories...');
  const act1 = await request('/activities', {
    method: 'POST',
    body: JSON.stringify({
      category: 'transport',
      subtype: 'metro',
      label: 'Namma Metro Commute',
      quantity: 20,
      unit: 'km',
      activityDate: '2026-09-15'
    })
  });
  const co2Act1 = Number(act1.data.data?.co2Kg || 0);
  assert(act1.status === 201 && act1.data.success && co2Act1 > 0, `Created activity 1 (transport, 2026-09-15, ${co2Act1} kg)`);

  const act2 = await request('/activities', {
    method: 'POST',
    body: JSON.stringify({
      category: 'food',
      subtype: 'veg_meal',
      label: 'Canteen Veg Thali',
      quantity: 4,
      unit: 'meals',
      activityDate: '2026-10-10'
    })
  });
  const co2Act2 = Number(act2.data.data?.co2Kg || 0);
  assert(act2.status === 201 && act2.data.success && co2Act2 > 0, `Created activity 2 (food, 2026-10-10, ${co2Act2} kg)`);

  const expectedTotalCo2 = Number((co2Act1 + co2Act2).toFixed(2));

  // --------------------------------------------------------------------------
  // STEP 4: VERIFY SQL AGGREGATION ANALYTICS SUMMARY
  // --------------------------------------------------------------------------
  console.log('\n[4/5] Verifying GET /api/v1/analytics/summary SQL aggregations...');
  const summary = await request('/analytics/summary');
  assert(summary.status === 200 && summary.data.success, 'GET /api/v1/analytics/summary returned 200');

  const d = summary.data.data;
  assert(d.totalActivities === 2, `SQL COUNT(*) totalActivities === 2 (got ${d.totalActivities})`);
  assert(d.activeDays === 2, `SQL COUNT(DISTINCT activity_date) activeDays === 2 (got ${d.activeDays})`);
  assert(Math.abs(d.totalTrackedCo2Kg - expectedTotalCo2) < 0.05, `SQL SUM(co2_kg) === ${expectedTotalCo2} (got ${d.totalTrackedCo2Kg})`);
  assert(Math.abs(d.categoryTotals.transport - co2Act1) < 0.05, `Category transport === ${co2Act1} (got ${d.categoryTotals.transport})`);
  assert(Math.abs(d.categoryTotals.food - co2Act2) < 0.05, `Category food === ${co2Act2} (got ${d.categoryTotals.food})`);
  assert(d.hasLiveMonthlyData === true && d.monthlyTrends.length >= 2, `Monthly DATE_TRUNC trends returned (${d.monthlyTrends.length} months)`);
  assert(
    d.goalsSummary.achievedGoals === 1 && d.goalsSummary.totalSavingsKg === 25,
    `Goals SQL summary: achievedGoals=1, totalSavingsKg=25`
  );

  // --------------------------------------------------------------------------
  // STEP 5: DELETE GOAL & CLEANUP ACTIVITIES
  // --------------------------------------------------------------------------
  console.log('\n[5/5] Testing DELETE /api/v1/goals/:id & cleanup...');
  const delGoal = await request(`/goals/${goalId}`, { method: 'DELETE' });
  assert(delGoal.status === 200 && delGoal.data.success, 'DELETE /api/v1/goals/:id succeeded');

  const afterDel = await request('/goals');
  assert(afterDel.status === 200 && afterDel.data.count === 0, 'GET /api/v1/goals confirms 0 goals remaining');

  if (act1.data.data?.id) await request(`/activities/${act1.data.data.id}`, { method: 'DELETE' });
  if (act2.data.data?.id) await request(`/activities/${act2.data.data.id}`, { method: 'DELETE' });

  console.log('\n==========================================================');
  console.log('ALL PHASE 7 VERIFICATION CHECKS PASSED (100%)');
  console.log('==========================================================\n');
}

runVerification().catch((err) => {
  console.error('\n❌ VERIFICATION FAILED:', err.message);
  process.exit(1);
});
