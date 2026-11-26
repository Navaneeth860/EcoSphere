/**
 * ============================================================================
 * FILE: server/src/controllers/analyticsController.js
 * MODULE: SQL Carbon Analytics & Trend Aggregation Controller
 * ============================================================================
 * 
 * DESCRIPTION:
 *   This controller executes PostgreSQL aggregation queries against Supabase
 *   (`GROUP BY`, `SUM`, `COUNT(DISTINCT ...)`, `DATE_TRUNC`) to produce live
 *   carbon analytics, monthly emission trajectories, category breakdowns,
 *   active logging streaks, and goal achievement summaries for the current user.
 * 
 * WHAT IS INSIDE THIS FILE:
 *   - getAnalyticsSummary(): GET /api/v1/analytics/summary
 *       1. Category Breakdown Query (SUM & COUNT grouped by category)
 *       2. Monthly Trajectory Query (DATE_TRUNC by month for BarChart)
 *       3. Overall Activity & Active Streak Days Query
 *       4. Goals Achievement & CO2 Savings Query
 * 
 * WHERE TO EDIT IN THIS FILE:
 *   - To change the Bengaluru peer average benchmark -> Edit PEER_MONTHLY_AVG (line 36).
 *   - To adjust number of months returned in trajectory -> Edit LIMIT in Query 2 (line 69).
 * ============================================================================
 */

import { pool } from '../db/index.js';

// ============================================================================
// CONFIGURATION: BENGALURU STUDENT MONTHLY BENCHMARK (kg CO2e / month)
// ============================================================================
const PEER_MONTHLY_AVG = 145;

// ============================================================================
// CONTROLLER METHOD: GET USER SQL ANALYTICS SUMMARY
// ROUTE: GET /api/v1/analytics/summary
// ============================================================================
export async function getAnalyticsSummary(req, res, next) {
  try {
    const userId = req.user.id;

    // 1. Category-wise SQL Aggregation
    const categoryQuery = `
      SELECT 
        category,
        COUNT(*)::int AS entry_count,
        COALESCE(SUM(co2_kg), 0)::float AS total_co2_kg
      FROM activities
      WHERE user_id = $1
      GROUP BY category
      ORDER BY total_co2_kg DESC;
    `;

    // 2. Monthly Trajectory SQL Aggregation (last 6 active months)
    const monthlyQuery = `
      SELECT 
        TO_CHAR(DATE_TRUNC('month', activity_date), 'Mon') AS month,
        TO_CHAR(DATE_TRUNC('month', activity_date), 'Mon YYYY') AS month_label,
        DATE_TRUNC('month', activity_date) AS month_start,
        ROUND(COALESCE(SUM(co2_kg), 0)::numeric, 2)::float AS total,
        COUNT(*)::int AS entry_count
      FROM activities
      WHERE user_id = $1
      GROUP BY month_start, month, month_label
      ORDER BY month_start ASC
      LIMIT 6;
    `;

    // 3. Overall Totals & Distinct Active Streak Days
    const totalsQuery = `
      SELECT 
        COUNT(*)::int AS total_activities,
        COUNT(DISTINCT activity_date)::int AS active_days,
        ROUND(COALESCE(SUM(co2_kg), 0)::numeric, 2)::float AS total_co2_kg
      FROM activities
      WHERE user_id = $1;
    `;

    // 4. Goals Summary Aggregation
    const goalsQuery = `
      SELECT 
        COUNT(*)::int AS total_goals,
        COUNT(*) FILTER (WHERE status = 'achieved')::int AS achieved_goals,
        ROUND(COALESCE(SUM(co2_savings_kg) FILTER (WHERE status = 'achieved'), 0)::numeric, 2)::float AS total_savings_kg
      FROM goals
      WHERE user_id = $1;
    `;

    // Execute all 4 analytical queries in parallel
    const [catRes, monthRes, totalsRes, goalsRes] = await Promise.all([
      pool.query(categoryQuery, [userId]),
      pool.query(monthlyQuery, [userId]),
      pool.query(totalsQuery, [userId]),
      pool.query(goalsQuery, [userId])
    ]);

    const categoryTotals = {
      transport: 0,
      energy: 0,
      food: 0,
      shopping: 0,
      waste: 0
    };
    const categoryCounts = {
      transport: 0,
      energy: 0,
      food: 0,
      shopping: 0,
      waste: 0
    };

    catRes.rows.forEach(row => {
      if (categoryTotals[row.category] !== undefined) {
        categoryTotals[row.category] = parseFloat(Number(row.total_co2_kg).toFixed(2));
        categoryCounts[row.category] = row.entry_count;
      }
    });

    const monthlyTrends = monthRes.rows.map(row => ({
      month: row.month,
      monthLabel: row.month_label,
      total: row.total,
      avg: PEER_MONTHLY_AVG,
      entryCount: row.entry_count
    }));

    const totalsRow = totalsRes.rows[0] || { total_activities: 0, active_days: 0, total_co2_kg: 0 };
    const goalsRow = goalsRes.rows[0] || { total_goals: 0, achieved_goals: 0, total_savings_kg: 0 };

    res.json({
      success: true,
      data: {
        totalActivities: totalsRow.total_activities,
        activeDays: totalsRow.active_days,
        totalTrackedCo2Kg: totalsRow.total_co2_kg,
        categoryTotals,
        categoryCounts,
        monthlyTrends,
        hasLiveMonthlyData: monthlyTrends.length > 0,
        goalsSummary: {
          totalGoals: goalsRow.total_goals,
          achievedGoals: goalsRow.achieved_goals,
          totalSavingsKg: goalsRow.total_savings_kg
        }
      }
    });
  } catch (err) {
    next(err);
  }
}

