/**
 * ============================================================================
 * FILE: server/src/controllers/goalController.js
 * MODULE: Sustainability Goals CRUD & Progress Controller (Supabase PostgreSQL)
 * ============================================================================
 * 
 * DESCRIPTION:
 *   This controller manages personal sustainability goals for authenticated
 *   students. It performs CRUD operations against the `goals` table in Supabase
 *   PostgreSQL via Drizzle ORM, enforces user ownership (`req.user.id`), and
 *   automatically marks goals as `'achieved'` once target progress is reached.
 * 
 * WHAT IS INSIDE THIS FILE:
 *   - formatGoal(): Normalizes PostgreSQL numeric strings into JavaScript numbers.
 *   - getGoals(): GET /api/v1/goals - Retrieves all goals for the current user.
 *   - createGoal(): POST /api/v1/goals - Inserts a new sustainability goal.
 *   - incrementGoalProgress(): PATCH /api/v1/goals/:id/progress - Increments progress.
 *   - deleteGoal(): DELETE /api/v1/goals/:id - Deletes a goal owned by the user.
 * 
 * WHERE TO EDIT IN THIS FILE:
 *   - To change default sorting order -> Edit getGoals() (around line 55).
 *   - To change status transition logic -> Edit incrementGoalProgress() (around line 125).
 * ============================================================================
 */

import { db } from '../db/index.js';
import { goals } from '../db/schema.js';
import { eq, and, desc } from 'drizzle-orm';

// ============================================================================
// HELPER: FORMAT DATABASE ROW FOR CLIENT JSON RESPONSE
// ============================================================================
function formatGoal(row) {
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    targetValue: parseFloat(row.targetValue),
    currentValue: parseFloat(row.currentValue),
    unit: row.unit,
    deadline: row.deadline,
    status: row.status,
    co2SavingsKg: parseFloat(row.co2SavingsKg || 0),
    createdAt: row.createdAt,
    isCloudSynced: true
  };
}

// ============================================================================
// CONTROLLER METHOD 1: GET ALL USER GOALS
// ROUTE: GET /api/v1/goals
// ============================================================================
export async function getGoals(req, res, next) {
  try {
    const userId = req.user.id;
    const rows = await db
      .select()
      .from(goals)
      .where(eq(goals.userId, userId))
      .orderBy(desc(goals.createdAt));

    res.json({
      success: true,
      count: rows.length,
      data: rows.map(formatGoal)
    });
  } catch (err) {
    next(err);
  }
}

// ============================================================================
// CONTROLLER METHOD 2: CREATE NEW SUSTAINABILITY GOAL
// ROUTE: POST /api/v1/goals
// ============================================================================
export async function createGoal(req, res, next) {
  try {
    const userId = req.user.id;
    const { title, category, targetValue, unit, deadline, co2SavingsKg } = req.body;

    const [created] = await db.insert(goals).values({
      userId,
      title: title.trim(),
      category,
      targetValue: parseFloat(targetValue).toFixed(2),
      currentValue: '0.00',
      unit: unit.trim(),
      deadline,
      status: 'in_progress',
      co2SavingsKg: parseFloat(co2SavingsKg || 0).toFixed(2)
    }).returning();

    res.status(201).json({
      success: true,
      message: 'Sustainability goal saved to Supabase PostgreSQL!',
      data: formatGoal(created)
    });
  } catch (err) {
    next(err);
  }
}

// ============================================================================
// CONTROLLER METHOD 3: INCREMENT GOAL PROGRESS
// ROUTE: PATCH /api/v1/goals/:id/progress
// ============================================================================
export async function incrementGoalProgress(req, res, next) {
  try {
    const userId = req.user.id;
    const { id } = req.params;
    const increment = parseFloat(req.body?.increment ?? 1);

    const existing = await db
      .select()
      .from(goals)
      .where(and(eq(goals.id, id), eq(goals.userId, userId)))
      .limit(1);

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'GOAL_NOT_FOUND',
          message: 'Goal not found or you do not have permission to update it.'
        }
      });
    }

    const current = existing[0];
    const targetNum = parseFloat(current.targetValue);
    const currentNum = parseFloat(current.currentValue);
    const nextVal = Math.min(targetNum, Math.max(0, currentNum + increment));
    const nextStatus = nextVal >= targetNum ? 'achieved' : 'in_progress';

    const [updated] = await db
      .update(goals)
      .set({
        currentValue: nextVal.toFixed(2),
        status: nextStatus,
        updatedAt: new Date()
      })
      .where(and(eq(goals.id, id), eq(goals.userId, userId)))
      .returning();

    res.json({
      success: true,
      message: nextStatus === 'achieved' ? 'Goal achieved!' : 'Goal progress updated',
      data: formatGoal(updated)
    });
  } catch (err) {
    next(err);
  }
}

// ============================================================================
// CONTROLLER METHOD 4: DELETE GOAL
// ROUTE: DELETE /api/v1/goals/:id
// ============================================================================
export async function deleteGoal(req, res, next) {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    const existing = await db
      .select()
      .from(goals)
      .where(and(eq(goals.id, id), eq(goals.userId, userId)))
      .limit(1);

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'GOAL_NOT_FOUND',
          message: 'Goal not found or you do not have permission to delete it.'
        }
      });
    }

    await db
      .delete(goals)
      .where(and(eq(goals.id, id), eq(goals.userId, userId)));

    res.json({
      success: true,
      message: 'Goal deleted successfully',
      id
    });
  } catch (err) {
    next(err);
  }
}

