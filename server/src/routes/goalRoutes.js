/**
 * ============================================================================
 * FILE: server/src/routes/goalRoutes.js
 * MODULE: Sustainability Goals Express Router
 * ============================================================================
 * 
 * DESCRIPTION:
 *   Mounts protected REST API endpoints for creating, listing, incrementing,
 *   and deleting user sustainability goals. All routes enforce `requireAuth`.
 * 
 * WHERE TO EDIT IN THIS FILE:
 *   - To add new goal endpoints -> Add route handlers below.
 * ============================================================================
 */

import { Router } from 'express';
import {
  getGoals,
  createGoal,
  incrementGoalProgress,
  deleteGoal
} from '../controllers/goalController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validator.js';
import { goalSchema } from '../validators/index.js';

const router = Router();

// All goal routes require an authenticated session cookie
router.use(requireAuth);

router.get('/', getGoals);
router.post('/', validate(goalSchema), createGoal);
router.patch('/:id/progress', incrementGoalProgress);
router.delete('/:id', deleteGoal);

export default router;

