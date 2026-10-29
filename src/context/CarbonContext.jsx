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

const CarbonContext = createContext(null);

export function CarbonProvider({ children }) {
  const { currentUser } = useAuth();
  const [activities, setActivities] = useState(() => getStoredData('activities', INITIAL_ACTIVITIES));
  const [onboardingData, setOnboardingData] = useState(() => getStoredData('onboarding', INITIAL_ONBOARDING_DATA));
  const [goals, setGoals] = useState(() => getStoredData('goals', INITIAL_GOALS));
  const [badges, setBadges] = useState(() => getStoredData('badges', INITIAL_BADGES));
  const [isSyncing, setIsSyncing] = useState(false);
  const [dbConnected, setDbConnected] = useState(false);

  // Sync to localStorage as local cache / offline resilience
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

  // Synchronize with Supabase Cloud Database whenever authenticated user changes
  const refreshFromDb = useCallback(async () => {
    if (!currentUser?.id) return;

    setIsSyncing(true);
    try {
      const [actsRes, onbRes] = await Promise.allSettled([
        api.activities.getAll(),
        api.onboarding.get()
      ]);

      if (actsRes.status === 'fulfilled' && actsRes.value?.success) {
        setDbConnected(true);
        if (Array.isArray(actsRes.value.data) && actsRes.value.data.length > 0) {
          setActivities(actsRes.value.data);
        }
      }

      if (onbRes.status === 'fulfilled' && onbRes.value?.success) {
        if (onbRes.value.data) {
          setOnboardingData(prev => ({
            ...prev,
            ...onbRes.value.data
          }));
        }
      }
    } catch (err) {
      console.warn('⚠️ Cloud sync fallback to local cache:', err.message);
      setDbConnected(false);
    } finally {
      setIsSyncing(false);
    }
  }, [currentUser?.id]);

  useEffect(() => {
    refreshFromDb();
  }, [refreshFromDb]);

  // Baseline calculation from onboarding
  const baseline = useMemo(() => {
    return calculateBaselineAnnual(onboardingData);
  }, [onboardingData]);

  // Aggregated activity footprint totals
  const activityEmissionsByCategory = useMemo(() => {
    const totals = { transport: 0, energy: 0, food: 0, shopping: 0, waste: 0 };
    activities.forEach(act => {
      if (totals[act.category] !== undefined) {
        totals[act.category] += Number(act.co2Kg || 0);
      }
    });
    return {
      transport: parseFloat(totals.transport.toFixed(2)),
      energy: parseFloat(totals.energy.toFixed(2)),
      food: parseFloat(totals.food.toFixed(2)),
      shopping: parseFloat(totals.shopping.toFixed(2)),
      waste: parseFloat(totals.waste.toFixed(2)),
      total: parseFloat((totals.transport + totals.energy + totals.food + totals.shopping + totals.waste).toFixed(2))
    };
  }, [activities]);

  // Benchmark stats
  const benchmark = useMemo(() => {
    return getStudentBenchmarkComparison(baseline.total);
  }, [baseline.total]);

  // CRUD for activities (Optimistic update + Supabase Cloud persistence)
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

    // Optimistic client update
    setActivities(prev => [newActivity, ...prev]);

    // Persist to Supabase if logged in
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
      } catch (err) {
        console.warn('Activity update pending sync:', err.message);
      } finally {
        setIsSyncing(false);
      }
    }
  };

  const deleteActivity = async (id) => {
    setActivities(prev => prev.filter(a => a.id !== id));

    if (currentUser?.id && !id.startsWith('act_')) {
      try {
        setIsSyncing(true);
        await api.activities.delete(id);
        setDbConnected(true);
      } catch (err) {
        console.warn('Activity delete pending sync:', err.message);
      } finally {
        setIsSyncing(false);
      }
    }
  };

  // Add / Toggle Goals
  const addGoal = (newGoal) => {
    const goal = {
      id: `goal_${Date.now()}`,
      status: 'in_progress',
      currentValue: 0,
      ...newGoal
    };
    setGoals(prev => [goal, ...prev]);
  };

  const updateGoalProgress = (id, increment = 1) => {
    setGoals(prev => prev.map(g => {
      if (g.id === id) {
        const nextVal = Math.min(g.targetValue, g.currentValue + increment);
        const status = nextVal >= g.targetValue ? 'achieved' : 'in_progress';
        return { ...g, currentValue: nextVal, status };
      }
      return g;
    }));
  };

  return (
    <CarbonContext.Provider value={{
      activities,
      onboardingData,
      setOnboardingData,
      goals,
      badges,
      baseline,
      activityEmissionsByCategory,
      benchmark,
      isSyncing,
      dbConnected,
      refreshFromDb,
      addActivity,
      updateActivity,
      deleteActivity,
      addGoal,
      updateGoalProgress
    }}>
      {children}
    </CarbonContext.Provider>
  );
}

export function useCarbon() {
  return useContext(CarbonContext);
}
