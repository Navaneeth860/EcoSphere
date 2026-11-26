/**
 * ============================================================================
 * FILE: src/context/CarbonContext.jsx
 * MODULE: Global Carbon Footprint State Provider & Supabase Cloud Sync
 * ============================================================================
 * 
 * DESCRIPTION:
 *   This is the centralized React Context provider for EcoSphere's carbon data.
 *   It manages the user's logged activities, onboarding baselines, personal
 *   goals, and achievement badges. It automatically synchronizes with the
 *   Supabase PostgreSQL backend while maintaining local browser caching for
 *   instant responsiveness and offline resilience.
 * 
 * WHAT IS INSIDE THIS FILE:
 *   - CarbonContext & useCarbon Hook
 *   - CarbonProvider Component:
 *       * State for activities, onboardingData, goals, badges, isSyncing, dbConnected
 *       * LocalStorage persistence effects
 *       * refreshFromDb(): Asynchronous fetcher syncing activities and baselines from Supabase
 *       * baseline: Memoized calculation of annual footprint from onboarding answers
 *       * activityEmissionsByCategory: Memoized category aggregation (transport, energy, etc.)
 *       * benchmark: Memoized comparison against Bengaluru student average (1,750 kg/yr)
 *       * addActivity(): Optimistic UI state insertion + POST /api/v1/activities dispatch
 *       * updateActivity(): Optimistic UI update + PUT /api/v1/activities/:id dispatch
 *       * deleteActivity(): Optimistic UI removal + DELETE /api/v1/activities/:id dispatch
 *       * addGoal() & updateGoalProgress(): Goal management logic
 * 
 * WHERE TO EDIT IN THIS FILE:
 *   - To modify initial fallback state items -> Edit lines 40-50.
 *   - To modify Supabase API sync logic -> Edit refreshFromDb() (lines 65-100).
 *   - To modify category aggregation math -> Edit activityEmissionsByCategory (lines 115-135).
 *   - To modify activity creation behavior -> Edit addActivity() (lines 140-190).
 * ============================================================================
 */

import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import { 
  INITIAL_ACTIVITIES, 
  INITIAL_ONBOARDING_DATA, 
  INITIAL_GOALS, 
  INITIAL_BADGES, 
  getStoredData, 
  setStoredData 
} from '../services/storageService';
import { 
  calculateActivityEmission, 
  calculateBaselineAnnual,
  getStudentBenchmarkComparison 
} from '../services/carbonEngine';
import { useAuth } from './AuthContext';
import api from '../services/api';

// Create React Context instance
const CarbonContext = createContext(null);

const CORE_CATEGORIES = new Set(['transport', 'energy', 'food']);
const filterCoreItems = (list) =>
  Array.isArray(list) ? list.filter((item) => CORE_CATEGORIES.has(item?.category)) : [];

const filterCoreBadges = (list) =>
  Array.isArray(list)
    ? list.filter(
        (b) =>
          b?.category !== 'waste' &&
          b?.category !== 'shopping' &&
          b?.id !== 'badge_gujri_hero' &&
          b?.name !== 'Namma Gujri Hero'
      )
    : [];

export function CarbonProvider({ children }) {

  // ============================================================================
  // HOOKS: USER AUTHENTICATION STATE
  // ============================================================================
  const { currentUser } = useAuth();

  // ============================================================================
  // STATE: CARBON FOOTPRINT DATA & CLOUD CONNECTION FLAGS
  // ============================================================================
  const [activities, setActivities] = useState(() => filterCoreItems(getStoredData('activities', INITIAL_ACTIVITIES)));
  const [onboardingData, setOnboardingData] = useState(() => getStoredData('onboarding', INITIAL_ONBOARDING_DATA));
  const [goals, setGoals] = useState(() => filterCoreItems(getStoredData('goals', INITIAL_GOALS)));
  const [badges, setBadges] = useState(() => filterCoreBadges(getStoredData('badges', INITIAL_BADGES)));
  const [recommendations, setRecommendations] = useState([]);
  const [recommendationsMeta, setRecommendationsMeta] = useState(null);
  const [analyticsSummary, setAnalyticsSummary] = useState(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [dbConnected, setDbConnected] = useState(false);

  // ============================================================================
  // EFFECTS: LOCALSTORAGE CACHING FOR OFFLINE RESILIENCE
  // ============================================================================
  useEffect(() => {
    setStoredData('activities', activities);
  }, [activities]);

  useEffect(() => {
    setStoredData('onboarding', onboardingData);
  }, [onboardingData]);

  useEffect(() => {
    setStoredData('goals', goals);
  }, [goals]);

  useEffect(() => {
    setStoredData('badges', badges);
  }, [badges]);

  // ============================================================================
  // ASYNCHRONOUS METHOD: REFRESH SQL ANALYTICS SUMMARY FROM BACKEND
  // ============================================================================
  const refreshAnalytics = useCallback(async () => {
    if (!currentUser?.id) return;
    try {
      const res = await api.analytics.getSummary();
      if (res?.success && res.data) {
        setAnalyticsSummary(res.data);
      }
    } catch (err) {
      console.warn('⚠️ Analytics summary refresh skipped:', err.message);
    }
  }, [currentUser?.id]);

  // ============================================================================
  // ASYNCHRONOUS METHOD: EVALUATE & REFRESH AUTOMATED CAMPUS BADGES
  // ============================================================================
  const evaluateBadges = useCallback(async () => {
    if (!currentUser?.id) return;
    try {
      const res = await api.badges.evaluate();
      if (res?.success && Array.isArray(res.data)) {
        setBadges(res.data);
      }
    } catch (err) {
      console.warn('⚠️ Badge evaluation skipped:', err.message);
    }
  }, [currentUser?.id]);

  // ============================================================================
  // ASYNCHRONOUS METHOD: SYNC STATE FROM SUPABASE CLOUD DATABASE
  // ============================================================================
  const refreshFromDb = useCallback(async () => {
    if (!currentUser?.id) return;

    setIsSyncing(true);
    try {
      const [actsRes, onbRes, goalsRes, analyticsRes, badgesRes, recsRes] = await Promise.allSettled([
        api.activities.getAll(),
        api.onboarding.get(),
        api.goals.getAll(),
        api.analytics.getSummary(),
        api.badges.getAll(),
        api.recommendations.getAll()
      ]);

      // Handle activities response
      if (actsRes.status === 'fulfilled' && actsRes.value?.success) {
        setDbConnected(true);
        if (Array.isArray(actsRes.value.data) && actsRes.value.data.length > 0) {
          setActivities(filterCoreItems(actsRes.value.data));
        }
      }

      // Handle onboarding response
      if (onbRes.status === 'fulfilled' && onbRes.value?.success) {
        if (onbRes.value.data) {
          setOnboardingData(prev => ({
            ...prev,
            ...onbRes.value.data
          }));
        }
      }

      // Handle goals response
      if (goalsRes.status === 'fulfilled' && goalsRes.value?.success) {
        setDbConnected(true);
        if (Array.isArray(goalsRes.value.data) && goalsRes.value.data.length > 0) {
          setGoals(filterCoreItems(goalsRes.value.data));
        }
      }

      // Handle SQL analytics summary response
      if (analyticsRes.status === 'fulfilled' && analyticsRes.value?.success && analyticsRes.value.data) {
        setAnalyticsSummary(analyticsRes.value.data);
      }

      // Handle automated badges response
      if (badgesRes.status === 'fulfilled' && badgesRes.value?.success && Array.isArray(badgesRes.value.data)) {
        setBadges(filterCoreBadges(badgesRes.value.data));
      }

      // Handle persistent recommendations response
      if (recsRes.status === 'fulfilled' && recsRes.value?.success && Array.isArray(recsRes.value.data)) {
        setRecommendations(filterCoreItems(recsRes.value.data));
        setRecommendationsMeta({
          highestCategory: recsRes.value.highestCategory,
          highestAmount: recsRes.value.highestAmount,
          breakdown: recsRes.value.breakdown
        });
      }
    } catch (err) {
      console.warn('⚠️ Cloud sync fallback to local cache:', err.message);
      setDbConnected(false);
    } finally {
      setIsSyncing(false);
    }
  }, [currentUser?.id]);

  // Trigger cloud sync when user logs in or switches
  useEffect(() => {
    refreshFromDb();
  }, [refreshFromDb]);

  // ============================================================================
  // MEMOIZED CALCULATION: ANNUAL BASELINE FOOTPRINT
  // ============================================================================
  const baseline = useMemo(() => {
    return calculateBaselineAnnual(onboardingData);
  }, [onboardingData]);

  // ============================================================================
  // MEMOIZED CALCULATION: CATEGORY-WISE FOOTPRINT TOTALS
  // ============================================================================
  const activityEmissionsByCategory = useMemo(() => {
    const totals = { transport: 0, energy: 0, food: 0 };
    activities.forEach(act => {
      if (totals[act.category] !== undefined) {
        totals[act.category] += Number(act.co2Kg || 0);
      }
    });
    return {
      transport: parseFloat(totals.transport.toFixed(2)),
      energy: parseFloat(totals.energy.toFixed(2)),
      food: parseFloat(totals.food.toFixed(2)),
      total: parseFloat((totals.transport + totals.energy + totals.food).toFixed(2))
    };
  }, [activities]);

  // ============================================================================
  // MEMOIZED CALCULATION: BENGALURU STUDENT BENCHMARK DELTA
  // ============================================================================
  const benchmark = useMemo(() => {
    return getStudentBenchmarkComparison(baseline.total);
  }, [baseline.total]);

  // ============================================================================
  // CRUD METHOD 1: ADD ACTIVITY (OPTIMISTIC UI UPDATE + SUPABASE CLOUD DISPATCH)
  // ============================================================================
  const addActivity = async (actData) => {
    const co2Kg = calculateActivityEmission(actData.category, actData.subtype, actData.quantity);
    const tempId = `act_${Date.now()}`;
    const newActivity = {
      id: tempId,
      category: actData.category,
      subtype: actData.subtype,
      label: actData.label || `${actData.category} entry`,
      quantity: parseFloat(actData.quantity),
      unit: actData.unit,
      co2Kg,
      date: actData.date || new Date().toISOString().split('T')[0],
      note: actData.note || '',
      isCloudSynced: false
    };

    // Optimistic client update (instant UI feedback)
    setActivities(prev => [newActivity, ...prev]);

    // Persist to Supabase PostgreSQL over network
    if (currentUser?.id) {
      try {
        setIsSyncing(true);
        const res = await api.activities.create({
          category: actData.category,
          subtype: actData.subtype,
          label: actData.label || `${actData.category} entry`,
          quantity: parseFloat(actData.quantity),
          unit: actData.unit,
          activityDate: actData.date || new Date().toISOString().split('T')[0],
          note: actData.note || '',
          co2Kg
        });

        if (res.success && res.data) {
          const syncedRecord = { ...res.data, isCloudSynced: true };
          setActivities(prev => prev.map(a => a.id === tempId ? syncedRecord : a));
          setDbConnected(true);
          refreshAnalytics();
          evaluateBadges();
          return syncedRecord;
        }
      } catch (err) {
        console.warn('Activity saved locally, backend sync pending:', err.message);
      } finally {
        setIsSyncing(false);
      }
    }
    return newActivity;
  };

  // ============================================================================
  // CRUD METHOD 2: UPDATE ACTIVITY (OPTIMISTIC UPDATE + SUPABASE DISPATCH)
  // ============================================================================
  const updateActivity = async (id, updatedData) => {
    setActivities(prev => prev.map(item => {
      if (item.id === id) {
        const category = updatedData.category || item.category;
        const subtype = updatedData.subtype || item.subtype;
        const quantity = parseFloat(updatedData.quantity !== undefined ? updatedData.quantity : item.quantity);
        const co2Kg = calculateActivityEmission(category, subtype, quantity);
        return {
          ...item,
          ...updatedData,
          co2Kg
        };
      }
      return item;
    }));

    if (currentUser?.id && !id.startsWith('act_')) {
      try {
        setIsSyncing(true);
        await api.activities.update(id, updatedData);
        setDbConnected(true);
        refreshAnalytics();
      } catch (err) {
        console.warn('Activity update pending sync:', err.message);
      } finally {
        setIsSyncing(false);
      }
    }
  };

  // ============================================================================
  // CRUD METHOD 3: DELETE ACTIVITY (OPTIMISTIC REMOVAL + SUPABASE DISPATCH)
  // ============================================================================
  const deleteActivity = async (id) => {
    setActivities(prev => prev.filter(a => a.id !== id));

    if (currentUser?.id && !id.startsWith('act_')) {
      try {
        setIsSyncing(true);
        await api.activities.delete(id);
        setDbConnected(true);
        refreshAnalytics();
      } catch (err) {
        console.warn('Activity delete pending sync:', err.message);
      } finally {
        setIsSyncing(false);
      }
    }
  };

  // ============================================================================
  // GOAL MANAGEMENT: ADD NEW GOAL (OPTIMISTIC UI + SUPABASE PERSISTENCE)
  // ============================================================================
  const addGoal = async (newGoal) => {
    const tempId = `goal_${Date.now()}`;
    const localGoal = {
      id: tempId,
      status: 'in_progress',
      currentValue: 0,
      ...newGoal,
      isCloudSynced: false
    };
    setGoals(prev => [localGoal, ...prev]);

    if (currentUser?.id) {
      try {
        setIsSyncing(true);
        const res = await api.goals.create({
          title: newGoal.title,
          category: newGoal.category,
          targetValue: Number(newGoal.targetValue),
          unit: newGoal.unit,
          deadline: newGoal.deadline,
          co2SavingsKg: Number(newGoal.co2SavingsKg || 0)
        });

        if (res.success && res.data) {
          const syncedGoal = { ...res.data, isCloudSynced: true };
          setGoals(prev => prev.map(g => g.id === tempId ? syncedGoal : g));
          setDbConnected(true);
          refreshAnalytics();
          return syncedGoal;
        }
      } catch (err) {
        console.warn('Goal saved locally, backend sync pending:', err.message);
      } finally {
        setIsSyncing(false);
      }
    }
    return localGoal;
  };

  // ============================================================================
  // GOAL MANAGEMENT: INCREMENT GOAL PROGRESS (OPTIMISTIC UI + SUPABASE SYNC)
  // ============================================================================
  const updateGoalProgress = async (id, increment = 1) => {
    setGoals(prev => prev.map(g => {
      if (g.id === id) {
        const nextVal = Math.min(g.targetValue, g.currentValue + increment);
        const status = nextVal >= g.targetValue ? 'achieved' : 'in_progress';
        return { ...g, currentValue: nextVal, status };
      }
      return g;
    }));

    if (currentUser?.id && !String(id).startsWith('goal_')) {
      try {
        setIsSyncing(true);
        const res = await api.goals.incrementProgress(id, increment);
        if (res.success && res.data) {
          setGoals(prev => prev.map(g => g.id === id ? { ...res.data, isCloudSynced: true } : g));
          setDbConnected(true);
          refreshAnalytics();
          evaluateBadges();
        }
      } catch (err) {
        console.warn('Goal progress pending sync:', err.message);
      } finally {
        setIsSyncing(false);
      }
    }
  };

  // ============================================================================
  // GOAL MANAGEMENT: DELETE GOAL (OPTIMISTIC REMOVAL + SUPABASE DISPATCH)
  // ============================================================================
  const deleteGoal = async (id) => {
    setGoals(prev => prev.filter(g => g.id !== id));

    if (currentUser?.id && !String(id).startsWith('goal_')) {
      try {
        setIsSyncing(true);
        await api.goals.delete(id);
        setDbConnected(true);
        refreshAnalytics();
      } catch (err) {
        console.warn('Goal delete pending sync:', err.message);
      } finally {
        setIsSyncing(false);
      }
    }
  };

  // ============================================================================
  // RECOMMENDATION ENGINE: ADOPT AS GOAL OR DISMISS (SUPABASE PERSISTENCE)
  // ============================================================================
  const adoptRecommendation = async (rec) => {
    setRecommendations(prev => prev.map(r => r.id === rec.id ? { ...r, status: 'adopted' } : r));

    if (currentUser?.id && rec.id && !String(rec.id).startsWith('rec_')) {
      try {
        await api.recommendations.updateStatus(rec.id, 'adopted');
      } catch (err) {
        console.warn('Recommendation status update pending sync:', err.message);
      }
    }

    const futureDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    await addGoal({
      title: rec.title,
      category: rec.category || 'transport',
      targetValue: 10,
      unit: rec.category === 'food' ? 'meals' : rec.category === 'energy' ? 'kWh' : 'trips',
      deadline: futureDate,
      co2SavingsKg: Number(rec.impactKg || 25)
    });
  };

  const dismissRecommendation = async (id) => {
    setRecommendations(prev => prev.map(r => r.id === id ? { ...r, status: 'dismissed' } : r));

    if (currentUser?.id && id && !String(id).startsWith('rec_')) {
      try {
        await api.recommendations.updateStatus(id, 'dismissed');
      } catch (err) {
        console.warn('Recommendation dismissal pending sync:', err.message);
      }
    }
  };

  return (
    <CarbonContext.Provider value={{
      activities,
      onboardingData,
      setOnboardingData,
      goals,
      badges,
      recommendations,
      recommendationsMeta,
      baseline,
      activityEmissionsByCategory,
      benchmark,
      analyticsSummary,
      isSyncing,
      dbConnected,
      refreshFromDb,
      refreshAnalytics,
      evaluateBadges,
      addActivity,
      updateActivity,
      deleteActivity,
      addGoal,
      updateGoalProgress,
      deleteGoal,
      adoptRecommendation,
      dismissRecommendation
    }}>
      {children}
    </CarbonContext.Provider>
  );
}

// Custom hook to consume carbon context
export function useCarbon() {
  return useContext(CarbonContext);
}
