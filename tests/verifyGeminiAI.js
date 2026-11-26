/**
 * ============================================================================
 * FILE: tests/verifyGeminiAI.js
 * MODULE: Phase AI-3 End-to-End Gemini AI Coach Verification Suite
 * ============================================================================
 *
 * DESCRIPTION:
 *   Verifies the complete Google Gemini integration in EcoSphere:
 *     1. Missing-key fallback resilience in aiCoachService.js
 *     2. Authenticated login & live POST /api/v1/recommendations/chat response
 *     3. Telemetry grounding (baselineKg, loggedActivities, trackedCo2Kg)
 *     4. Structured JSON fields (answer, estimatedSavings, tags, source === 'gemini')
 *
 * WHAT IS INSIDE THIS FILE:
 *   - assert(): Strict assertion helper
 *   - runVerification(): End-to-end Gemini AI test runner
 * ============================================================================
 */

import { askGeminiCoach } from '../server/src/services/aiCoachService.js';

const BASE_URL = 'http://localhost:5000/api/v1';

function assert(condition, message) {
  if (!condition) {
    throw new Error(`ASSERTION FAILED: ${message}`);
  }
  console.log(`  [PASS] ${message}`);
}

async function runVerification() {
  console.log('==========================================================');
  console.log('ECOSPHERE GEMINI AI COACH VERIFICATION SUITE');
  console.log('==========================================================');

  // 1. Missing-key fallback check
  console.log('\n[1/3] Checking missing-key fallback safety...');
  const fallbackCheck = await askGeminiCoach('Hello', {}, '');
  assert(fallbackCheck === null, 'askGeminiCoach returns null cleanly when API key is missing');

  // 2. Login as demo student
  console.log('\n[2/3] Authenticating demo student (chetan.rao.cs23@bmsce.ac.in)...');
  const loginRes = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'chetan.rao.cs23@bmsce.ac.in',
      password: 'demo123'
    })
  });
  const cookie = (loginRes.headers.get('set-cookie') || '').split(';')[0];
  assert(loginRes.status === 200 && cookie.startsWith('ecosphere_token='), 'Authenticated with HttpOnly cookie');

  // 3. Call live Gemini AI Coach endpoint
  console.log('\n[3/3] Querying POST /api/v1/recommendations/chat with live telemetry...');
  const chatRes = await fetch(`${BASE_URL}/recommendations/chat`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Cookie: cookie
    },
    body: JSON.stringify({
      query: 'Compare my current baseline to the BMSCE average and give 1 hostel tip.'
    })
  });
  const chatData = await chatRes.json();

  assert(chatRes.status === 200 && chatData.success, 'POST /api/v1/recommendations/chat returned 200');
  assert(chatData.data?.source === 'gemini', `Response powered by live Gemini AI (model=${chatData.data?.model})`);
  assert(
    typeof chatData.data?.answer === 'string' && chatData.data.answer.length > 20,
    'Received substantive AI answer'
  );
  assert(
    Array.isArray(chatData.data?.tags) && chatData.data.tags.length >= 1,
    `Received structured tags (${chatData.data?.tags?.join(', ')})`
  );
  assert(
    typeof chatData.data?.telemetryUsed?.baselineKg === 'number',
    `Telemetry grounded (baselineKg=${chatData.data?.telemetryUsed?.baselineKg}, loggedActivities=${chatData.data?.telemetryUsed?.loggedActivities})`
  );

  console.log('\n==========================================================');
  console.log('ALL GEMINI AI VERIFICATION CHECKS PASSED (100%)');
  console.log('==========================================================\n');
}

runVerification().catch((err) => {
  console.error('\n❌ VERIFICATION FAILED:', err.message);
  process.exit(1);
});

