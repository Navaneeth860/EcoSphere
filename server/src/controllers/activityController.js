/**
 * ============================================================================
 * FILE: server/src/controllers/activityController.js
 * MODULE: Carbon Activity CRUD Controller (Supabase Database Layer)
 * ============================================================================
 * 
 * DESCRIPTION:
 *   This controller handles all backend HTTP requests for logging, retrieving,
 *   updating, and deleting student carbon activities. It queries the Supabase
 *   PostgreSQL cloud instance via Drizzle ORM, automatically enforces user-level
 *   isolation (using req.user.id from the verified JWT cookie), and calculates
 *   kilograms of CO2 using official Indian emission factors.
 * 
 * WHAT IS INSIDE THIS FILE:
 *   - DEFAULT_FACTORS: Fallback in-memory emission factors dictionary
 *   - getActivities(): GET /api/v1/activities - Returns sorted list of user activities
 *   - createActivity(): POST /api/v1/activities - Calculates CO2 and inserts row into PostgreSQL
 *   - updateActivity(): PUT /api/v1/activities/:id - Validates ownership and updates activity
 *   - deleteActivity(): DELETE /api/v1/activities/:id - Validates ownership and deletes row
 * 
 * WHERE TO EDIT IN THIS FILE:
 *   - To modify in-memory fallback factors -> Edit DEFAULT_FACTORS (lines 35-70).
 *   - To change sorting order for activities -> Edit getActivities() (lines 80-90).
 *   - To customize CO2 calculation or rounding -> Edit createActivity() (lines 125-145).
 * ============================================================================
 */

import { db } from '../db/index.js';
import { activities, emissionFactors } from '../db/schema.js';
import { eq, and, desc } from 'drizzle-orm';

// ============================================================================
// CONFIGURATION: IN-MEMORY FALLBACK EMISSION FACTORS (INDIAN STANDARDS)
// ============================================================================
const DEFAULT_FACTORS = {
  transport: {
    walking: 0.0,
    bicycle: 0.0,
    ev_scooter: 0.012,
    metro: 0.0125,
    bus_city: 0.015161,
    scooter_petrol: 0.0368,
    bike_100cc: 0.0358,
    bike_150cc: 0.0458,
    bike_bullet: 0.0597,
    auto_cng: 0.10768,
    auto_petrol: 0.1135,
    car_hatchback_petrol: 0.127,
    car_sedan_petrol: 0.153,
    car_cab_shared: 0.065
  },
  energy: {
    hostel_room: 0.708,
    hostel_ac_room: 0.708,
    pg_sharing: 0.708,
    independent_flat: 0.708,
    rooftop_solar: 0.045
  },
  food: {
    pure_veg: 1.7,
    jain_veg: 1.5,
    vegan_indian: 1.25,
    occasional_nonveg: 2.8,
    regular_nonveg: 4.6
  },
  shopping: {
    clothing_desi: 7.5,
    thrift_clothes: 0.8,
    books_photocopy: 1.0,
    electronics: 68.0
  },
  waste: {
    municipal_dump: 0.60,
    kabadiwala_recycled: 0.05,
    hostel_compost: 0.035,
    segregated_recycling: 0.05,
    mixed_waste_landfill: 0.60,
    compost_wet_waste: 0.035
  }
};

// ============================================================================
// CONTROLLER METHOD 1: GET ALL USER ACTIVITIES
// ROUTE: GET /api/v1/activities
// ============================================================================
export async function getActivities(req, res, next) {
  try {
    const userId = req.user.id; // Extracted from verified JWT cookie by requireAuth middleware
    
    // Execute Drizzle ORM SELECT query filtered by user ID
    const userActivities = await db
      .select()
      .from(activities)
      .where(eq(activities.userId, userId))
      .orderBy(desc(activities.activityDate), desc(activities.createdAt));

    // Map database rows to client JSON structure
    const formatted = userActivities.map(act => ({
      id: act.id,
      category: act.category,
      subtype: act.subtype,
      label: act.label,
      quantity: parseFloat(act.quantity),
      unit: act.unit,
      co2Kg: parseFloat(act.co2Kg),
      factorValueApplied: parseFloat(act.factorValueApplied),
      date: act.activityDate,
      note: act.note || '',
      createdAt: act.createdAt
    }));

    res.json({
      success: true,
      count: formatted.length,
      data: formatted
    });
  } catch (err) {
    next(err);
  }
}

// ============================================================================
// CONTROLLER METHOD 2: LOG NEW CARBON ACTIVITY
// ROUTE: POST /api/v1/activities
// ============================================================================
export async function createActivity(req, res, next) {
  try {
    const userId = req.user.id;
    const { category, subtype, label, quantity, unit, activityDate, note } = req.body;

    // 1. Resolve emission factor from database or in-memory dictionary
    let factorVal = DEFAULT_FACTORS[category]?.[subtype];
    let factorId = null;

    try {
      const dbFactors = await db
        .select()
        .from(emissionFactors)
        .where(and(
          eq(emissionFactors.category, category),
          eq(emissionFactors.subtype, subtype)
        ))
        .limit(1);

      if (dbFactors.length > 0) {
        factorVal = parseFloat(dbFactors[0].factorValue);
        factorId = dbFactors[0].id;
      }
    } catch (e) {
      // Fallback to in-memory dictionary if query fails
    }

    if (factorVal === undefined || factorVal === null) {
      const fallbackGroup = DEFAULT_FACTORS[category];
      if (fallbackGroup && fallbackGroup[subtype] !== undefined) {
        factorVal = fallbackGroup[subtype];
      } else {
        factorVal = req.body.factorValueApplied !== undefined ? parseFloat(req.body.factorValueApplied) : 0.045;
      }
    }

    const qtyNum = parseFloat(quantity);
    const co2Kg = req.body.co2Kg !== undefined 
      ? parseFloat(req.body.co2Kg)
      : parseFloat((qtyNum * factorVal).toFixed(3));

    // 2. Insert record into Supabase PostgreSQL activities table
    const [newActivity] = await db.insert(activities).values({
      userId,
      category,
      subtype: subtype || 'general',
      label: label || `${category} activity`,
      quantity: qtyNum.toFixed(2),
      unit: unit || 'units',
      co2Kg: co2Kg.toFixed(3),
      factorValueApplied: factorVal.toFixed(6),
      emissionFactorId: factorId,
      activityDate: activityDate || new Date().toISOString().split('T')[0],
      note: note || ''
    }).returning();

    res.status(201).json({
      success: true,
      message: 'Carbon activity logged successfully in Supabase PostgreSQL!',
      data: {
        id: newActivity.id,
        category: newActivity.category,
        subtype: newActivity.subtype,
        label: newActivity.label,
        quantity: parseFloat(newActivity.quantity),
        unit: newActivity.unit,
        co2Kg: parseFloat(newActivity.co2Kg),
        factorValueApplied: parseFloat(newActivity.factorValueApplied),
        date: newActivity.activityDate,
        note: newActivity.note || '',
        createdAt: newActivity.createdAt
      }
    });
  } catch (err) {
    next(err);
  }
}

// ============================================================================
// CONTROLLER METHOD 3: UPDATE EXISTING ACTIVITY
// ROUTE: PUT /api/v1/activities/:id
// ============================================================================
export async function updateActivity(req, res, next) {
  try {
    const userId = req.user.id;
    const { id } = req.params;
    const { category, subtype, label, quantity, unit, activityDate, note } = req.body;

    // Check ownership before modification
    const existing = await db
      .select()
      .from(activities)
      .where(and(eq(activities.id, id), eq(activities.userId, userId)))
      .limit(1);

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'ACTIVITY_NOT_FOUND',
          message: 'Activity not found or you do not have permission to modify it.'
        }
      });
    }

    const current = existing[0];
    const cat = category || current.category;
    const sub = subtype || current.subtype;
    const qtyNum = quantity !== undefined ? parseFloat(quantity) : parseFloat(current.quantity);

    let factorVal = DEFAULT_FACTORS[cat]?.[sub] ?? parseFloat(current.factorValueApplied);
    const co2Kg = parseFloat((qtyNum * factorVal).toFixed(3));

    // Update row in Supabase
    const [updated] = await db
      .update(activities)
      .set({
        category: cat,
        subtype: sub,
        label: label !== undefined ? label : current.label,
        quantity: qtyNum.toFixed(2),
        unit: unit !== undefined ? unit : current.unit,
        co2Kg: co2Kg.toFixed(3),
        factorValueApplied: factorVal.toFixed(6),
        activityDate: activityDate || current.activityDate,
        note: note !== undefined ? note : current.note,
        updatedAt: new Date()
      })
      .where(and(eq(activities.id, id), eq(activities.userId, userId)))
      .returning();

    res.json({
      success: true,
      message: 'Activity updated successfully',
      data: {
        id: updated.id,
        category: updated.category,
        subtype: updated.subtype,
        label: updated.label,
        quantity: parseFloat(updated.quantity),
        unit: updated.unit,
        co2Kg: parseFloat(updated.co2Kg),
        factorValueApplied: parseFloat(updated.factorValueApplied),
        date: updated.activityDate,
        note: updated.note || '',
        createdAt: updated.createdAt
      }
    });
  } catch (err) {
    next(err);
  }
}

// ============================================================================
// CONTROLLER METHOD 4: DELETE ACTIVITY
// ROUTE: DELETE /api/v1/activities/:id
// ============================================================================
export async function deleteActivity(req, res, next) {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    // Verify ownership before deletion
    const existing = await db
      .select()
      .from(activities)
      .where(and(eq(activities.id, id), eq(activities.userId, userId)))
      .limit(1);

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'ACTIVITY_NOT_FOUND',
          message: 'Activity not found or you do not have permission to delete it.'
        }
      });
    }

    // Delete record from Supabase
    await db
      .delete(activities)
      .where(and(eq(activities.id, id), eq(activities.userId, userId)));

    res.json({
      success: true,
      message: 'Activity deleted successfully',
      id
    });
  } catch (err) {
    next(err);
  }
}
