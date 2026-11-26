/**
 * ============================================================================
 * FILE: server/src/routes/analyticsRoutes.js
 * MODULE: SQL Carbon Analytics Express Router
 * ============================================================================
 * 
 * DESCRIPTION:
 *   Mounts protected REST API endpoints for retrieving aggregated PostgreSQL
 *   carbon analytics, monthly trends, and goal progress summaries.
 * 
 * WHERE TO EDIT IN THIS FILE:
 *   - To add new analytical endpoints -> Mount new GET handlers below.
 * ============================================================================
 */

import { Router } from 'express';
import { getAnalyticsSummary } from '../controllers/analyticsController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

// All analytics routes require an authenticated session cookie
router.use(requireAuth);

router.get('/summary', getAnalyticsSummary);

export default router;

