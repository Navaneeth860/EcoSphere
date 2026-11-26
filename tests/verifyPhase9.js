/**
 * ============================================================================
 * FILE: tests/verifyPhase9.js
 * MODULE: Phase 9 Automated Verification Suite (Admin RBAC & Emission Factors)
 * ============================================================================
 *
 * DESCRIPTION:
 *   End-to-end integration test against the live Express + Supabase backend
 *   verifying Phase 9 deliverables:
 *     1. RBAC rejection: unauthenticated -> 401, student role -> 403 FORBIDDEN
 *     2. Admin authentication (`sustainability.dean@bmsce.ac.in`)
 *     3. Live SQL Platform Analytics (`GET /api/v1/admin/overview`)
 *     4. Emission Factors CRUD (`GET`, `POST`, `PATCH`, `DELETE`)
 *
 * WHAT IS INSIDE THIS FILE:
 *   - request(): Fetch wrapper with isolated cookie jar parameter
 *   - assert(): Strict test assertion helper
 *   - runVerification(): Sequential Phase 9 integration test runner
 *
 * WHERE TO EDIT IN THIS FILE:
 *   - To change API base URL -> Edit BASE_URL constant
 * ============================================================================
 */

const BASE_URL = 'http://localhost:5000/api/v1';

// ============================================================================
// HELPER: HTTP REQUEST WITH SESSION COOKIE JAR
// ============================================================================
async function request(path, options = {}, jar = { cookie: '' }) {
  const headers = {
    'Content-Type': 'application/json',
    ...(jar.cookie ? { Cookie: jar.cookie } : {}),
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
      jar.cookie = tokenPart;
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
// MAIN TEST RUNNER: PHASE 9 VERIFICATION
// ============================================================================
async function runVerification() {
  console.log('==========================================================');
  console.log('ECOSPHERE PHASE 9 VERIFICATION SUITE (ADMIN RBAC)');
  console.log('==========================================================');

  // --------------------------------------------------------------------------
  // STEP 1: VERIFY RBAC BLOCKS UNAUTHENTICATED & STUDENT REQUESTS
  // --------------------------------------------------------------------------
  console.log('\n[1/5] Verifying Admin RBAC enforcement (401 & 403)...');
  const anonRes = await request('/admin/overview');
  assert(anonRes.status === 401, `Unauthenticated GET /admin/overview blocked with 401 (got ${anonRes.status})`);

  const studentJar = { cookie: '' };
  const studentLogin = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({
      email: 'chetan.rao.cs23@bmsce.ac.in',
      password: 'demo123'
    })
  }, studentJar);
  assert(studentLogin.status === 200 && Boolean(studentJar.cookie), 'Student logged in');

  const studentAdminRes = await request('/admin/overview', {}, studentJar);
  assert(studentAdminRes.status === 403, `Student GET /admin/overview blocked with 403 FORBIDDEN (got ${studentAdminRes.status})`);

  // --------------------------------------------------------------------------
  // STEP 2: SIGN IN AS CAMPUS ADMIN
  // --------------------------------------------------------------------------
  console.log('\n[2/5] Signing in as Campus Admin (Dr. H.S. Jagadeesh)...');
  const adminJar = { cookie: '' };
  const adminLogin = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({
      email: 'sustainability.dean@bmsce.ac.in',
      password: 'admin123'
    })
  }, adminJar);
  assert(
    adminLogin.status === 200 && adminLogin.data.user?.role === 'admin' && Boolean(adminJar.cookie),
    'Admin login succeeded with role=admin'
  );

  // --------------------------------------------------------------------------
  // STEP 3: VERIFY LIVE SQL PLATFORM OVERVIEW
  // --------------------------------------------------------------------------
  console.log('\n[3/5] Verifying GET /api/v1/admin/overview SQL aggregations...');
  const overviewRes = await request('/admin/overview', {}, adminJar);
  assert(overviewRes.status === 200 && overviewRes.data.success, 'GET /api/v1/admin/overview returned 200');
  const ov = overviewRes.data.data;
  assert(ov.users.studentCount >= 1 && ov.emissionFactors.totalFactors >= 27,
    `Platform overview returned ${ov.users.studentCount} students & ${ov.emissionFactors.totalFactors} emission factors`
  );

  // --------------------------------------------------------------------------
  // STEP 4: VERIFY EMISSION FACTORS LIST & CREATE
  // --------------------------------------------------------------------------
  console.log('\n[4/5] Testing Emission Factors CRUD (GET, POST)...');
  const factorsRes = await request('/admin/emission-factors', {}, adminJar);
  assert(factorsRes.status === 200 && factorsRes.data.count >= 27, `Listed ${factorsRes.data.count} emission factors`);

  const testFactorId = `transport_phase9_test_${Date.now()}`;
  const createRes = await request('/admin/emission-factors', {
    method: 'POST',
    body: JSON.stringify({
      id: testFactorId,
      category: 'transport',
      subtype: `phase9_shuttle_${Date.now()}`,
      factorValue: 0.019,
      unit: 'kg CO2/km',
      label: 'BMSCE Electric Campus Shuttle (Phase 9 Test)',
      source: 'India GHG Program (2024)',
      region: 'Bengaluru Urban',
      version: '2024.1',
      isActive: true
    })
  }, adminJar);
  assert(createRes.status === 201 && createRes.data.data?.id === testFactorId, `POST /admin/emission-factors created ${testFactorId}`);

  // --------------------------------------------------------------------------
  // STEP 5: UPDATE & DELETE TEST EMISSION FACTOR
  // --------------------------------------------------------------------------
  console.log('\n[5/5] Testing PATCH & DELETE /api/v1/admin/emission-factors/:id...');
  const patchRes = await request(`/admin/emission-factors/${testFactorId}`, {
    method: 'PATCH',
    body: JSON.stringify({
      factorValue: 0.015,
      version: '2025.1',
      isActive: false
    })
  }, adminJar);
  assert(
    patchRes.status === 200 &&
    patchRes.data.data.factorValue === 0.015 &&
    patchRes.data.data.version === '2025.1' &&
    patchRes.data.data.isActive === false,
    'PATCH /admin/emission-factors updated factorValue, version & isActive'
  );

  const delRes = await request(`/admin/emission-factors/${testFactorId}`, { method: 'DELETE' }, adminJar);
  assert(delRes.status === 200 && delRes.data.success, `DELETE /admin/emission-factors/${testFactorId} cleaned up test factor`);

  console.log('\n==========================================================');
  console.log('ALL PHASE 9 VERIFICATION CHECKS PASSED (100%)');
  console.log('==========================================================\n');
}

runVerification().catch((err) => {
  console.error('\n❌ VERIFICATION FAILED:', err.message);
  process.exit(1);
});

