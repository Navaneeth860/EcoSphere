/**
 * ============================================================================
 * FILE: tests/verifyPhase10.js
 * MODULE: Phase 10 Automated Verification Suite (Production CI/CD Readiness)
 * ============================================================================
 *
 * DESCRIPTION:
 *   Validates all Phase 10 production deployment blueprints, environment
 *   templates, GitHub Actions CI/CD workflow, env-driven CORS/API URLs, and
 *   live backend health endpoint.
 *
 * WHAT IS INSIDE THIS FILE:
 *   - assert(): Strict assertion helper
 *   - runVerification(): Validates configs, env templates, and live /api/health
 *
 * WHERE TO EDIT IN THIS FILE:
 *   - To add extra deployment artifact checks -> Edit runVerification()
 * ============================================================================
 */

import fs from 'fs';
import path from 'path';

const ROOT = process.cwd();

function assert(condition, message) {
  if (!condition) {
    throw new Error(`ASSERTION FAILED: ${message}`);
  }
  console.log(`  [PASS] ${message}`);
}

async function runVerification() {
  console.log('==========================================================');
  console.log('ECOSPHERE PHASE 10 VERIFICATION SUITE (PRODUCTION CI/CD)');
  console.log('==========================================================');

  // 1. Vercel SPA config
  console.log('\n[1/4] Validating Vercel & Render deployment blueprints...');
  const vercelPath = path.join(ROOT, 'vercel.json');
  assert(fs.existsSync(vercelPath), 'vercel.json exists at project root');
  const vercelCfg = JSON.parse(fs.readFileSync(vercelPath, 'utf8'));
  assert(
    vercelCfg.framework === 'vite' &&
    Array.isArray(vercelCfg.rewrites) &&
    vercelCfg.rewrites.some((r) => r.destination === '/index.html'),
    'vercel.json configures Vite + SPA fallback rewrite to /index.html'
  );

  // 2. Render blueprint
  const renderPath = path.join(ROOT, 'render.yaml');
  assert(fs.existsSync(renderPath), 'render.yaml exists at project root');
  const renderCfg = fs.readFileSync(renderPath, 'utf8');
  assert(
    renderCfg.includes('ecosphere-api') &&
    renderCfg.includes('healthCheckPath: /api/health') &&
    renderCfg.includes('rootDir: server'),
    'render.yaml defines ecosphere-api service with /api/health check'
  );

  // 3. GitHub Actions CI/CD workflow & env templates
  console.log('\n[2/4] Validating GitHub Actions CI/CD & .env templates...');
  const ciPath = path.join(ROOT, '.github', 'workflows', 'ci.yml');
  assert(fs.existsSync(ciPath), '.github/workflows/ci.yml exists');
  const ciYml = fs.readFileSync(ciPath, 'utf8');
  assert(
    ciYml.includes('npm run build') &&
    ciYml.includes('verifyRoutes.js') &&
    ciYml.includes('node --check'),
    'ci.yml runs Vite build, route audit, and Express ESM syntax checks'
  );

  assert(fs.existsSync(path.join(ROOT, '.env.example')), '.env.example exists');
  assert(fs.existsSync(path.join(ROOT, 'server', '.env.example')), 'server/.env.example exists');

  // 4. Env-driven API base & CORS
  console.log('\n[3/4] Validating env-driven frontend API_BASE & backend CORS...');
  const apiJs = fs.readFileSync(path.join(ROOT, 'src', 'services', 'api.js'), 'utf8');
  assert(apiJs.includes('import.meta.env.VITE_API_URL'), 'src/services/api.js reads VITE_API_URL');

  const serverJs = fs.readFileSync(path.join(ROOT, 'server', 'src', 'server.js'), 'utf8');
  assert(
    serverJs.includes("app.set('trust proxy', 1)") && serverJs.includes('process.env.FRONTEND_URL'),
    'server.js enables trust proxy & FRONTEND_URL CORS whitelist'
  );

  // 5. Live health check
  console.log('\n[4/4] Verifying live /api/health endpoint...');
  const healthRes = await fetch('http://localhost:5000/api/health');
  const healthData = await healthRes.json();
  const dbOk =
    healthData.database === 'connected' ||
    healthData.database?.status === 'connected' ||
    healthData.database?.connected === true;
  assert(
    healthRes.status === 200 && dbOk,
    `GET /api/health returned 200 (connected=${healthData.database?.connected})`
  );

  console.log('\n==========================================================');
  console.log('ALL PHASE 10 VERIFICATION CHECKS PASSED (100%)');
  console.log('==========================================================\n');
}

runVerification().catch((err) => {
  console.error('\n❌ VERIFICATION FAILED:', err.message);
  process.exit(1);
});
