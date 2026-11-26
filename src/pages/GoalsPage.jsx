/**
 * ============================================================================
 * FILE: src/pages/GoalsPage.jsx
 * MODULE: Sustainability Goals & Eco-Achievements Page
 * ============================================================================
 *
 * DESCRIPTION:
 *   Personal habit-commitment tracker and campus badge showcase where
 *   students create carbon reduction goals, log incremental progress (+1),
 *   track their next achievable badge, and view live Supabase-backed
 *   eco-streak and CO2 savings analytics.
 *
 * WHAT IS INSIDE THIS FILE:
 *   - Compact SectionHeader + Cloud Sync status bar
 *   - 1. Goal Overview (4-column KPI row: Active, Completed, CO2 Saved, Streak)
 *   - 2. Active Commitments grid with filter tabs, ProgressBar, +1 & Delete
 *   - 3. Next Achievement spotlight card
 *   - 4. Campus Sustainability Badges (Unlocked & Locked sections)
 *   - Create New Goal modal supporting all 5 categories (incl. Waste)
 * ============================================================================
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  Target,
  Award,
  Plus,
  CheckCircle2,
  Calendar,
  Flame,
  Trophy,
  Sparkles,
  Bike,
  Salad,
  ShoppingBag,
  Zap,
  Trash2,
  Cloud,
  RefreshCw,
  Train,
  Recycle,
  Lock
} from 'lucide-react';
import { useCarbon } from '../context/CarbonContext';
import { useAuth } from '../context/AuthContext';
import confetti from 'canvas-confetti';
import KpiCard from '../components/ui/KpiCard';
import SectionHeader from '../components/ui/SectionHeader';
import StatusBadge from '../components/ui/StatusBadge';
import ProgressBar from '../components/ui/ProgressBar';

const CATEGORY_BADGE_VARIANT = {
  transport: 'blue',
  food: 'emerald',
  energy: 'amber',
  shopping: 'purple',
  waste: 'rose'
};

function renderBadgeIcon(iconName, size = 24) {
  switch (iconName) {
    case 'Train': return <Train size={size} />;
    case 'Recycle': return <Recycle size={size} />;
    case 'Bike': return <Bike size={size} />;
    case 'Salad': return <Salad size={size} />;
    case 'ShoppingBag': return <ShoppingBag size={size} />;
    case 'Zap': return <Zap size={size} />;
    default: return <Award size={size} />;
  }
}

export default function GoalsPage() {
  // ============================================================================
  // HOOKS: GLOBAL AUTHENTICATION & CARBON CONTEXT STATE
  // ============================================================================
  const { currentUser } = useAuth();
  const {
    goals,
    badges,
    addGoal,
    updateGoalProgress,
    deleteGoal,
    analyticsSummary,
    dbConnected,
    isSyncing,
    refreshFromDb,
    evaluateBadges
  } = useCarbon();

  useEffect(() => {
    if (currentUser?.id) {
      evaluateBadges();
    }
  }, [currentUser?.id, evaluateBadges]);

  // ============================================================================
  // LOCAL COMPONENT STATE (FILTER & CREATE GOAL MODAL FORM)
  // ============================================================================
  const [goalFilter, setGoalFilter] = useState('all'); // 'all' | 'active' | 'achieved'
  const [modalOpen, setModalOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState('transport');
  const [newTarget, setNewTarget] = useState(10);
  const [newUnit, setNewUnit] = useState('trips');
  const [newDeadline, setNewDeadline] = useState('2026-11-15');
  const [newCo2Savings, setNewCo2Savings] = useState(15);

  // ============================================================================
  // EVENT HANDLER: CREATE NEW GOAL
  // ============================================================================
  const handleAddGoal = (e) => {
    e.preventDefault();
    addGoal({
      title: newTitle,
      category: newCategory,
      targetValue: Number(newTarget),
      unit: newUnit,
      deadline: newDeadline,
      co2SavingsKg: Number(newCo2Savings)
    });
    setModalOpen(false);
    setNewTitle('');
  };

  // ============================================================================
  // EVENT HANDLER: INCREMENT GOAL PROGRESS (+1)
  // ============================================================================
  const handleIncrement = (g) => {
    updateGoalProgress(g.id, 1);
    if (g.currentValue + 1 >= g.targetValue) {
      try {
        confetti({
          particleCount: 100,
          spread: 70,
          origin: { y: 0.6 }
        });
      } catch (err) {}
    }
  };

  // ============================================================================
  // COMPUTED METRICS: GOAL OVERVIEW & NEXT ACHIEVEMENT
  // ============================================================================
  const activeGoalsCount = useMemo(
    () => goals.filter((g) => g.status !== 'achieved').length,
    [goals]
  );

  const completedGoalsCount = useMemo(
    () => goals.filter((g) => g.status === 'achieved').length,
    [goals]
  );

  const totalSavingsAchieved = useMemo(
    () => goals
      .filter((g) => g.status === 'achieved')
      .reduce((acc, curr) => acc + (curr.co2SavingsKg || 0), 0),
    [goals]
  );

  const liveActiveDays = analyticsSummary?.activeDays ?? 14;
  const displaySavingsKg = dbConnected && analyticsSummary?.goalsSummary
    ? Math.max(totalSavingsAchieved, analyticsSummary.goalsSummary.totalSavingsKg || 0)
    : totalSavingsAchieved;

  const filteredGoals = useMemo(() => {
    if (goalFilter === 'active') return goals.filter((g) => g.status !== 'achieved');
    if (goalFilter === 'achieved') return goals.filter((g) => g.status === 'achieved');
    return goals;
  }, [goals, goalFilter]);

  const unlockedBadges = useMemo(() => badges.filter((b) => b.unlocked), [badges]);
  const lockedBadges = useMemo(() => badges.filter((b) => !b.unlocked), [badges]);
  const nextBadge = lockedBadges[0] || null;
  const badgeProgressPct = badges.length > 0
    ? Math.round((unlockedBadges.length / badges.length) * 100)
    : 0;

  return (
    <div className="container" style={{ paddingTop: '1.5rem', paddingBottom: '4rem' }}>

      {/* ===================================================================== */}
      {/* UI SECTION 1: PAGE HEADER & CLOUD SYNC BAR                            */}
      {/* ===================================================================== */}
      <SectionHeader
        compact
        eyebrow="Habits & Milestones"
        title="Sustainability Goals & Badges"
        subtitle="Commit to measurable reduction targets and unlock campus eco-achievements."
        actions={
          <>
            {currentUser && (
              <button
                type="button"
                onClick={refreshFromDb}
                disabled={isSyncing}
                className="btn-secondary"
                style={{ fontSize: '0.8125rem' }}
              >
                <RefreshCw size={14} />
                <span>{isSyncing ? 'Syncing...' : 'Sync DB'}</span>
              </button>
            )}
            <button type="button" onClick={() => setModalOpen(true)} className="btn-primary">
              <Plus size={16} />
              <span>Create New Goal</span>
            </button>
          </>
        }
      />

      {/* SUPABASE CLOUD SYNC INDICATOR */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '0.75rem',
          padding: '0.7rem 1rem',
          borderRadius: 'var(--radius-md)',
          marginBottom: '1.5rem',
          backgroundColor: dbConnected ? 'var(--accent-soft)' : 'var(--bg-surface)',
          border: `1px solid ${dbConnected ? 'var(--accent-primary)' : 'var(--border-color)'}`
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', fontSize: '0.84rem', color: dbConnected ? 'var(--accent-primary)' : 'var(--text-secondary)', fontWeight: 500 }}>
          <Cloud size={16} />
          <span>
            {dbConnected && currentUser
              ? `Supabase Live Sync Active — Goals & SQL analytics persisted for ${currentUser.email}`
              : 'Offline / Demo Cache Mode — Sign in to persist goals in Supabase PostgreSQL'}
          </span>
        </div>
        <StatusBadge variant={dbConnected ? 'emerald' : 'neutral'}>
          {dbConnected ? 'Connected' : 'Local Cache'}
        </StatusBadge>
      </div>

      {/* ===================================================================== */}
      {/* UI SECTION 2: GOAL OVERVIEW (4-COLUMN KPI ROW)                        */}
      {/* ===================================================================== */}
      <div className="grid-cols-4" style={{ marginBottom: '2rem' }}>
        <KpiCard
          featured
          accent="emerald"
          label="Total CO₂ Saved"
          value={`${displaySavingsKg}`}
          unit="kg CO₂e"
          supporting="From completed reduction commitments"
          icon={Target}
        />
        <KpiCard
          accent="blue"
          label="Active Commitments"
          value={activeGoalsCount}
          unit={activeGoalsCount === 1 ? 'goal' : 'goals'}
          supporting="Currently in progress this term"
          icon={Sparkles}
        />
        <KpiCard
          accent="green"
          label="Completed Goals"
          value={completedGoalsCount}
          unit={`of ${goals.length}`}
          supporting={goals.length > 0 ? `${Math.round((completedGoalsCount / goals.length) * 100)}% goal completion rate` : 'Create a goal to start'}
          icon={CheckCircle2}
        />
        <KpiCard
          accent="amber"
          label="Current Eco-Streak"
          value={liveActiveDays}
          unit="days"
          supporting={analyticsSummary ? 'Live SQL distinct activity days' : 'Consistent daily logging'}
          icon={Flame}
        />
      </div>

      {/* ===================================================================== */}
      {/* UI SECTION 3: ACTIVE COMMITMENTS                                      */}
      {/* ===================================================================== */}
      <div style={{ marginBottom: '2.5rem' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}>
          <div>
            <h2 style={{ fontSize: '1.25rem', color: 'var(--text-primary)', marginBottom: '0.15rem' }}>
              Active Commitments
            </h2>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
              Track target progress, deadlines, and carbon savings per commitment
            </p>
          </div>

          {/* FILTER TABS */}
          <div style={{ display: 'inline-flex', gap: '0.35rem', padding: '0.25rem', borderRadius: 'var(--radius-sm)', backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-color)' }}>
            {[
              { id: 'all', label: `All (${goals.length})` },
              { id: 'active', label: `Active (${activeGoalsCount})` },
              { id: 'achieved', label: `Completed (${completedGoalsCount})` }
            ].map((tab) => {
              const active = goalFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setGoalFilter(tab.id)}
                  style={{
                    padding: '0.375rem 0.75rem',
                    borderRadius: '6px',
                    border: 'none',
                    cursor: 'pointer',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    backgroundColor: active ? 'var(--bg-card)' : 'transparent',
                    color: active ? 'var(--accent-primary)' : 'var(--text-secondary)',
                    boxShadow: active ? 'var(--shadow-sm)' : 'none'
                  }}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {filteredGoals.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: '2.5rem 1.5rem' }}>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9375rem', marginBottom: '1rem' }}>
              No goals match this filter. Create a new sustainability commitment to get started.
            </p>
            <button type="button" onClick={() => setModalOpen(true)} className="btn-soft">
              <Plus size={15} /> Create Goal
            </button>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: '1.25rem' }}>
            {filteredGoals.map((g) => {
              const pct = g.targetValue > 0
                ? Math.min(100, Math.round((g.currentValue / g.targetValue) * 100))
                : 0;
              const isAchieved = g.status === 'achieved' || pct >= 100;
              const isCloudGoal = !String(g.id).startsWith('goal_');
              const catVariant = CATEGORY_BADGE_VARIANT[g.category] || 'neutral';

              return (
                <div
                  key={g.id}
                  className={isAchieved ? 'card card-featured' : 'card'}
                  style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}
                >
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem', gap: '0.5rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                        <StatusBadge variant={catVariant}>{g.category}</StatusBadge>
                        {isCloudGoal && <StatusBadge variant="emerald">Cloud Synced</StatusBadge>}
                      </div>
                      {isAchieved ? (
                        <StatusBadge variant="emerald">✓ Completed</StatusBadge>
                      ) : (
                        <StatusBadge variant="blue">Active</StatusBadge>
                      )}
                    </div>

                    <h3 style={{ fontSize: '1.05rem', color: 'var(--text-primary)', marginBottom: '0.625rem' }}>
                      {g.title}
                    </h3>

                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.4rem' }}>
                      <span>Progress</span>
                      <span className="tabular-nums" style={{ color: 'var(--text-primary)' }}>
                        {g.currentValue} / {g.targetValue} {g.unit} ({pct}%)
                      </span>
                    </div>

                    <ProgressBar value={pct} max={100} />

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '0.625rem' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                        <Calendar size={13} /> Target: {g.deadline}
                      </span>
                      <span className="tabular-nums" style={{ color: 'var(--accent-primary)', fontWeight: 600 }}>
                        ~{g.co2SavingsKg} kg CO₂ saved
                      </span>
                    </div>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      paddingTop: '0.875rem',
                      marginTop: '1rem',
                      borderTop: '1px solid var(--border-color)',
                      gap: '0.5rem'
                    }}
                  >
                    <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                      {isAchieved ? 'Goal milestone reached' : `${Math.max(0, g.targetValue - g.currentValue)} ${g.unit} remaining`}
                    </span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      {!isAchieved && (
                        <button
                          type="button"
                          onClick={() => handleIncrement(g)}
                          className="btn-soft"
                          style={{ fontSize: '0.8125rem', padding: '0.375rem 0.75rem' }}
                        >
                          +1 {g.unit.replace(/s$/, '')}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => deleteGoal(g.id)}
                        title="Delete goal"
                        aria-label="Delete goal"
                        className="icon-btn"
                        style={{ color: '#ef4444' }}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ===================================================================== */}
      {/* UI SECTION 4: NEXT ACHIEVEMENT SPOTLIGHT                              */}
      {/* ===================================================================== */}
      <div className="card-featured" style={{ marginBottom: '2.5rem' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', minWidth: 0 }}>
            <div
              style={{
                width: '3.25rem',
                height: '3.25rem',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--accent-soft)',
                color: 'var(--accent-primary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}
            >
              {nextBadge ? renderBadgeIcon(nextBadge.icon, 26) : <Trophy size={26} />}
            </div>
            <div>
              <div style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--accent-primary)', marginBottom: '0.2rem' }}>
                Next Achievement
              </div>
              <h2 style={{ fontSize: '1.125rem', color: 'var(--text-primary)', marginBottom: '0.2rem' }}>
                {nextBadge ? nextBadge.name : 'All Campus Badges Unlocked!'}
              </h2>
              <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                {nextBadge
                  ? (nextBadge.requirement || nextBadge.description || nextBadge.desc)
                  : 'You have unlocked every campus sustainability badge in this tier.'}
              </p>
            </div>
          </div>

          <div style={{ minWidth: '220px', flex: '0 1 260px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>
              <span>Badge Collection Progress</span>
              <span className="tabular-nums" style={{ color: 'var(--accent-primary)' }}>
                {unlockedBadges.length} / {badges.length} ({badgeProgressPct}%)
              </span>
            </div>
            <ProgressBar value={badgeProgressPct} max={100} />
          </div>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* UI SECTION 5: CAMPUS SUSTAINABILITY BADGES (UNLOCKED & LOCKED)        */}
      {/* ===================================================================== */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
          <div>
            <h2 style={{ fontSize: '1.25rem', color: 'var(--text-primary)', marginBottom: '0.15rem' }}>
              Campus Sustainability Badges
            </h2>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
              {unlockedBadges.length} unlocked • {lockedBadges.length} remaining to earn
            </p>
          </div>
          <StatusBadge variant="emerald">
            <Trophy size={13} /> {unlockedBadges.length} / {badges.length} Unlocked
          </StatusBadge>
        </div>

        {/* UNLOCKED BADGES */}
        {unlockedBadges.length > 0 && (
          <div style={{ marginBottom: '2rem' }}>
            <h3 style={{ fontSize: '0.9rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--accent-primary)', marginBottom: '0.875rem' }}>
              Unlocked Badges ({unlockedBadges.length})
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '1.125rem' }}>
              {unlockedBadges.map((b) => (
                <div
                  key={b.id}
                  className="card-featured"
                  style={{ textAlign: 'center', padding: '1.375rem' }}
                >
                  <div
                    style={{
                      width: '3.25rem',
                      height: '3.25rem',
                      borderRadius: 'var(--radius-md)',
                      margin: '0 auto 0.875rem auto',
                      backgroundColor: 'var(--accent-soft)',
                      color: 'var(--accent-primary)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                  >
                    {renderBadgeIcon(b.icon, 24)}
                  </div>
                  <h4 style={{ fontSize: '1rem', color: 'var(--text-primary)', marginBottom: '0.3rem' }}>
                    {b.name}
                  </h4>
                  <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', lineHeight: 1.45, marginBottom: '0.875rem' }}>
                    {b.description || b.desc}
                  </p>
                  <StatusBadge variant="emerald">
                    Unlocked ✓{b.awardedAt ? ` • ${new Date(b.awardedAt).toLocaleDateString()}` : ''}
                  </StatusBadge>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* LOCKED BADGES */}
        {lockedBadges.length > 0 && (
          <div>
            <h3 style={{ fontSize: '0.9rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-secondary)', marginBottom: '0.875rem' }}>
              Locked Badges ({lockedBadges.length})
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '1.125rem' }}>
              {lockedBadges.map((b) => (
                <div
                  key={b.id}
                  className="card"
                  style={{
                    textAlign: 'center',
                    padding: '1.375rem',
                    backgroundColor: 'var(--bg-surface)',
                    borderStyle: 'dashed',
                    opacity: 0.85
                  }}
                >
                  <div
                    style={{
                      width: '3.25rem',
                      height: '3.25rem',
                      borderRadius: 'var(--radius-md)',
                      margin: '0 auto 0.875rem auto',
                      backgroundColor: 'var(--bg-card)',
                      border: '1px solid var(--border-color)',
                      color: 'var(--text-muted)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                  >
                    {renderBadgeIcon(b.icon, 22)}
                  </div>
                  <h4 style={{ fontSize: '1rem', color: 'var(--text-primary)', marginBottom: '0.3rem' }}>
                    {b.name}
                  </h4>
                  <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', lineHeight: 1.45, marginBottom: '0.875rem' }}>
                    {b.requirement || b.description || b.desc}
                  </p>
                  <StatusBadge variant="neutral">
                    <Lock size={12} /> Locked
                  </StatusBadge>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ===================================================================== */}
      {/* UI SECTION 6: CREATE GOAL MODAL                                       */}
      {/* ===================================================================== */}
      {modalOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Create Sustainable Goal">
          <div className="card" style={{ maxWidth: '480px', width: '100%', padding: '1.75rem' }}>
            <h3 style={{ fontSize: '1.2rem', marginBottom: '0.25rem', color: 'var(--text-primary)' }}>
              Create Sustainable Goal
            </h3>
            <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', marginBottom: '1.25rem' }}>
              Set an actionable commitment for this term
            </p>

            <form onSubmit={handleAddGoal}>
              <div className="form-group">
                <label className="form-label">Goal Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Walk or Bike to Physics Lab 8 times"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="form-input"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Category</label>
                <select
                  value={newCategory}
                  onChange={(e) => {
                    const c = e.target.value;
                    setNewCategory(c);
                    if (c === 'transport') { setNewUnit('trips'); setNewCo2Savings(15); }
                    if (c === 'food') { setNewUnit('meals'); setNewCo2Savings(12); }
                    if (c === 'energy') { setNewUnit('kWh'); setNewCo2Savings(20); }
                    if (c === 'shopping') { setNewUnit('items'); setNewCo2Savings(25); }
                    if (c === 'waste') { setNewUnit('kg'); setNewCo2Savings(8); }
                  }}
                  className="form-select"
                >
                  <option value="transport">Transportation</option>
                  <option value="food">Food & Diet</option>
                  <option value="energy">Dorm Energy</option>
                  <option value="shopping">Shopping & Thrift</option>
                  <option value="waste">Waste & Recycling</option>
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div className="form-group">
                  <label className="form-label">Target Quantity</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={newTarget}
                    onChange={(e) => setNewTarget(e.target.value)}
                    className="form-input"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Unit</label>
                  <input
                    type="text"
                    required
                    value={newUnit}
                    onChange={(e) => setNewUnit(e.target.value)}
                    className="form-input"
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div className="form-group">
                  <label className="form-label">Estimated Savings (kg)</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={newCo2Savings}
                    onChange={(e) => setNewCo2Savings(e.target.value)}
                    className="form-input"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Target Date</label>
                  <input
                    type="date"
                    required
                    value={newDeadline}
                    onChange={(e) => setNewDeadline(e.target.value)}
                    className="form-input"
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.25rem' }}>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  Save Goal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
