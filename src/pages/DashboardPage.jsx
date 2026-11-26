/**
 * ============================================================================
 * FILE: src/pages/DashboardPage.jsx
 * MODULE: Student Carbon Intelligence Dashboard
 * ============================================================================
 *
 * DESCRIPTION:
 *   Primary sustainability intelligence dashboard for EcoSphere. Aggregates
 *   and visualizes the student's annual carbon footprint, monthly average,
 *   tree sequestration equivalents, category breakdown, live monthly
 *   trajectory, data-driven insights, recent activities, and active goals.
 *
 * WHAT IS INSIDE THIS FILE:
 *   - Category color mapping (CATEGORY_COLORS)
 *   - Compact Header with student profile context & primary actions
 *   - 4-column KPI Grid using reusable KpiCard components
 *   - Analytics Section: Category Donut Chart & Live Monthly Trajectory
 *   - Goals & Progress + Recent Activity Log cards
 *   - Data-Driven Key Insights computed from live user metrics
 *   - Emerald Take Action card linking to core workflows
 *   - Theme-aware Quick Add Activity Modal & DatabaseLiveModal integration
 * ============================================================================
 */

import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  TrendingDown,
  TrendingUp,
  TreePine,
  Sliders,
  Sparkles,
  Calendar,
  Train,
  Zap,
  Utensils,
  ShoppingBag,
  Trash2,
  ArrowRightLeft,
  Activity,
  Database,
  Award,
  Lightbulb,
  ArrowRight,
  BarChart3
} from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ComposedChart,
  Area,
  Line,
  Legend,
  XAxis,
  YAxis,
  CartesianGrid
} from 'recharts';
import { useCarbon } from '../context/CarbonContext';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { getTreeEquivalents } from '../services/carbonEngine';
import DatabaseLiveModal from '../components/DatabaseLiveModal';
import KpiCard from '../components/ui/KpiCard';
import SectionHeader from '../components/ui/SectionHeader';
import StatusBadge from '../components/ui/StatusBadge';
import ProgressBar from '../components/ui/ProgressBar';

// ============================================================================
// CONFIGURATION: CATEGORY THEME COLORS (UI PALETTE)
// ============================================================================
const CATEGORY_COLORS = {
  transport: '#0284c7', // Blue
  energy: '#f59e0b',    // Amber
  food: '#10b981',      // Emerald
  shopping: '#8b5cf6',  // Purple
  waste: '#ef4444'      // Rose/Red
};

const CATEGORY_META = {
  transport: { bg: 'rgba(2, 132, 199, 0.12)', color: '#0284c7', icon: Train },
  food: { bg: 'rgba(16, 185, 129, 0.12)', color: '#10b981', icon: Utensils },
  energy: { bg: 'rgba(245, 158, 11, 0.12)', color: '#d97706', icon: Zap },
  shopping: { bg: 'rgba(139, 92, 246, 0.12)', color: '#8b5cf6', icon: ShoppingBag },
  waste: { bg: 'rgba(239, 68, 68, 0.12)', color: '#ef4444', icon: Trash2 }
};

export default function DashboardPage() {
  // ============================================================================
  // HOOKS: GLOBAL CONTEXT STATE
  // ============================================================================
  const { currentUser } = useAuth();
  const { isDark } = useTheme();
  const {
    baseline,
    activities,
    benchmark,
    goals,
    analyticsSummary,
    addActivity
  } = useCarbon();

  // ============================================================================
  // LOCAL COMPONENT STATE (MODALS & FORM INPUTS)
  // ============================================================================
  const [showQuickAdd, setShowQuickAdd] = useState(false);
  const [showDbLive, setShowDbLive] = useState(false);
  const [quickCategory, setQuickCategory] = useState('transport');
  const [quickSubtype, setQuickSubtype] = useState('metro');
  const [quickGoingKm, setQuickGoingKm] = useState(7.5);
  const [quickComingKm, setQuickComingKm] = useState(7.5);
  const [quickQuantity, setQuickQuantity] = useState(15);
  const [quickUnit, setQuickUnit] = useState('km');
  const [quickLabel, setQuickLabel] = useState('');

  // ============================================================================
  // DATA PREPARATION: SAFE TOTALS, BENCHMARK & CATEGORY BREAKDOWN
  // ============================================================================
  const safeTotal = Number(baseline?.total ?? 1750);
  const safeBreakdown = baseline?.breakdown || {
    transport: 420,
    energy: 460,
    food: 620,
    shopping: 140,
    waste: 80
  };

  const benchmarkVal = Number(
    benchmark?.bengaluruStudentAvg ||
    benchmark?.cityAvg ||
    benchmark?.average ||
    1750
  );
  const diffPct = benchmarkVal > 0
    ? Math.round(((benchmarkVal - safeTotal) / benchmarkVal) * 100)
    : 0;
  const isBelowBenchmark = diffPct >= 0;

  const monthlyAverage = Math.round(safeTotal / 12);
  const treesNeeded = getTreeEquivalents(safeTotal);

  const totalLoggedCount = Number(analyticsSummary?.totalActivities ?? activities.length);
  const trackedCo2Kg = useMemo(() => {
    if (analyticsSummary?.totalActivityCo2Kg !== undefined) {
      return Number(analyticsSummary.totalActivityCo2Kg).toFixed(1);
    }
    return activities.reduce((sum, a) => sum + Number(a.co2Kg || 0), 0).toFixed(1);
  }, [analyticsSummary, activities]);

  const activeDays = useMemo(() => {
    if (analyticsSummary?.activeDays !== undefined) {
      return Number(analyticsSummary.activeDays);
    }
    return new Set(activities.map((a) => a.date).filter(Boolean)).size;
  }, [analyticsSummary, activities]);

  const pieData = useMemo(() => {
    const items = [
      { name: 'Transport', fullName: 'Commute (Metro / BMTC / 2W)', value: Number(safeBreakdown.transport || 0), color: CATEGORY_COLORS.transport, key: 'transport' },
      { name: 'Hostel', fullName: 'Hostel Power (BESCOM Grid)', value: Number(safeBreakdown.energy || 0), color: CATEGORY_COLORS.energy, key: 'energy' },
      { name: 'Mess', fullName: 'Mess Diet (Veg / Non-Veg)', value: Number(safeBreakdown.food || 0), color: CATEGORY_COLORS.food, key: 'food' },
      { name: 'VTU', fullName: 'VTU Notes & Clothes', value: Number(safeBreakdown.shopping || 0), color: CATEGORY_COLORS.shopping, key: 'shopping' },
      { name: 'Waste', fullName: 'Gujri Shop & BBMP Waste', value: Number(safeBreakdown.waste || 0), color: CATEGORY_COLORS.waste, key: 'waste' }
    ];
    const sum = items.reduce((acc, item) => acc + item.value, 0) || 1;
    return items.map((item) => ({
      ...item,
      percent: Math.round((item.value / sum) * 100)
    }));
  }, [safeBreakdown]);

  // ============================================================================
  // DATA PREPARATION: MONTHLY TRAJECTORY (LIVE SQL PRIORITY, KPI-ALIGNED FALLBACK)
  // ============================================================================
  const MONTHLY_PROFILE_WEIGHTS = [
    { month: 'Jun', fullMonth: 'June', weight: 112 },
    { month: 'Jul', fullMonth: 'July', weight: 96 },
    { month: 'Aug', fullMonth: 'August', weight: 124 },
    { month: 'Sep', fullMonth: 'September', weight: 108 },
    { month: 'Oct', fullMonth: 'October', weight: 89 },
    { month: 'Nov', fullMonth: 'November', weight: 115 },
    { month: 'Dec', fullMonth: 'December', weight: 101 },
    { month: 'Jan', fullMonth: 'January', weight: 128 },
    { month: 'Feb', fullMonth: 'February', weight: 94 },
    { month: 'Mar', fullMonth: 'March', weight: 119 },
    { month: 'Apr', fullMonth: 'April', weight: 105 },
    { month: 'May', fullMonth: 'May', weight: 91 }
  ];

  const isLiveMonthlyChart = Boolean(
    analyticsSummary?.hasLiveMonthlyData &&
    Array.isArray(analyticsSummary?.monthlyTrends) &&
    analyticsSummary.monthlyTrends.length >= 3
  );

  const monthlyTrends = useMemo(() => {
    if (isLiveMonthlyChart) {
      return analyticsSummary.monthlyTrends.map((m) => ({
        month: m.monthLabel || m.month,
        fullMonth: m.monthLabel || m.month,
        total: Number(m.total || 0),
        avg: Number(m.avg || 145)
      }));
    }

    // Scale realistic seasonal curve so 12-month sum === safeTotal (KPI 1)
    // and 12-month average === monthlyAverage (KPI 2)
    const weightSum = MONTHLY_PROFILE_WEIGHTS.reduce((acc, m) => acc + m.weight, 0);
    let runningSum = 0;
    return MONTHLY_PROFILE_WEIGHTS.map((m, idx) => {
      const value = idx === MONTHLY_PROFILE_WEIGHTS.length - 1
        ? Math.max(0, Math.round(safeTotal - runningSum))
        : Math.round((m.weight / weightSum) * safeTotal);
      runningSum += value;
      return {
        month: m.month,
        fullMonth: m.fullMonth,
        total: value,
        avg: 145
      };
    });
  }, [isLiveMonthlyChart, analyticsSummary, safeTotal]);

  // ============================================================================
  // DATA PREPARATION: GOALS SUMMARY & DATA-DRIVEN KEY INSIGHTS
  // ============================================================================
  const goalsStats = useMemo(() => {
    const list = Array.isArray(goals) ? goals : [];
    if (list.length === 0) {
      return { total: 0, completed: 0, avgPct: 0, totalSavingsKg: 0, nextMilestone: null };
    }
    let completed = 0;
    let pctSum = 0;
    let totalSavingsKg = 0;
    let nextMilestone = null;

    list.forEach((g) => {
      const pct = g.targetValue > 0
        ? Math.min(100, Math.round((g.currentValue / g.targetValue) * 100))
        : 0;
      pctSum += pct;
      totalSavingsKg += Number(g.co2SavingsKg || 0);
      if (pct >= 100) {
        completed += 1;
      } else if (!nextMilestone || pct > nextMilestone.pct) {
        nextMilestone = { ...g, pct };
      }
    });

    return {
      total: list.length,
      completed,
      avgPct: Math.round(pctSum / list.length),
      totalSavingsKg: Math.round(totalSavingsKg),
      nextMilestone
    };
  }, [goals]);

  const insights = useMemo(() => {
    const sortedCats = [...pieData].sort((a, b) => b.value - a.value);
    const topCat = sortedCats[0];
    const transportItem = pieData.find((p) => p.key === 'transport');

    const list = [];

    if (topCat && topCat.value > 0) {
      list.push({
        id: 'top-contributor',
        accent: 'amber',
        title: `Largest contributor: ${topCat.name}`,
        detail: `${topCat.fullName} contributes ${topCat.value} kg CO₂e (${topCat.percent}% of your annual footprint).`
      });
    }

    if (transportItem) {
      list.push({
        id: 'transport-share',
        accent: 'blue',
        title: `Transport accounts for ${transportItem.percent}% of total`,
        detail: `${transportItem.value} kg CO₂e comes from daily commute. Switching trips to Namma Metro or cycling cuts this directly.`
      });
    }

    list.push({
      id: 'benchmark-status',
      accent: isBelowBenchmark ? 'emerald' : 'rose',
      title: isBelowBenchmark
        ? `${Math.abs(diffPct)}% below Bengaluru student benchmark`
        : `${Math.abs(diffPct)}% above Bengaluru student benchmark`,
      detail: `Your annual baseline (${safeTotal.toLocaleString()} kg) vs. the ${benchmarkVal.toLocaleString()} kg Bengaluru peer average.`
    });

    if (isLiveMonthlyChart && monthlyTrends.length >= 2) {
      const prev = monthlyTrends[monthlyTrends.length - 2].total;
      const curr = monthlyTrends[monthlyTrends.length - 1].total;
      const delta = curr - prev;
      const deltaPct = prev > 0 ? Math.round((Math.abs(delta) / prev) * 100) : 0;
      list.push({
        id: 'monthly-delta',
        accent: delta <= 0 ? 'emerald' : 'amber',
        title: delta <= 0
          ? `Monthly emissions down ${deltaPct}% vs. previous month`
          : `Monthly emissions up ${deltaPct}% vs. previous month`,
        detail: `${monthlyTrends[monthlyTrends.length - 1].month}: ${curr} kg CO₂e compared to ${monthlyTrends[monthlyTrends.length - 2].month}: ${prev} kg CO₂e.`
      });
    } else {
      list.push({
        id: 'goal-impact',
        accent: 'purple',
        title: `${goalsStats.total} active goal${goalsStats.total === 1 ? '' : 's'} targeting ${goalsStats.totalSavingsKg} kg CO₂ saved`,
        detail: goalsStats.nextMilestone
          ? `Next milestone: "${goalsStats.nextMilestone.title}" is ${goalsStats.nextMilestone.pct}% complete.`
          : 'All current sustainability commitments are complete — set a new reduction target.'
      });
    }

    return list;
  }, [pieData, isBelowBenchmark, diffPct, safeTotal, benchmarkVal, isLiveMonthlyChart, monthlyTrends, goalsStats]);

  // ============================================================================
  // EVENT HANDLER: QUICK ACTIVITY SUBMISSION
  // ============================================================================
  const handleQuickAddSubmit = (e) => {
    e.preventDefault();
    const finalQuantity = quickCategory === 'transport'
      ? (Number(quickGoingKm) + Number(quickComingKm))
      : Number(quickQuantity);

    addActivity({
      category: quickCategory,
      subtype: quickSubtype,
      quantity: finalQuantity,
      unit: quickUnit,
      label: quickLabel || `${quickCategory} trip`
    });
    setShowQuickAdd(false);
    setQuickLabel('');
  };

  const tooltipStyle = {
    backgroundColor: 'var(--chart-tooltip-bg)',
    border: '1px solid var(--chart-tooltip-border)',
    borderRadius: '10px',
    color: 'var(--text-primary)',
    boxShadow: 'var(--shadow-md)',
    fontSize: '0.8125rem'
  };

  const studentName = currentUser?.name || 'Student';
  const collegeInfo = [
    currentUser?.college || 'BMS College of Engineering, Bengaluru',
    currentUser?.department,
    currentUser?.semester ? `Sem ${currentUser.semester}` : null
  ].filter(Boolean).join(' • ');

  return (
    <div className="container" style={{ paddingTop: '1.5rem', paddingBottom: '3.5rem' }}>

      {/* ===================================================================== */}
      {/* UI SECTION 1: COMPACT DASHBOARD HEADER                                */}
      {/* ===================================================================== */}
      <SectionHeader
        compact
        eyebrow="Student Carbon Intelligence"
        title={`Welcome back, ${studentName}`}
        subtitle={collegeInfo}
        actions={
          <>
            <button
              type="button"
              onClick={() => setShowDbLive(true)}
              className="btn-secondary"
              style={{ fontSize: '0.8125rem', padding: '0.5rem 0.75rem' }}
              title="Inspect live Supabase PostgreSQL connection & recent transactions"
            >
              <span
                style={{
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  backgroundColor: 'var(--accent-primary)',
                  display: 'inline-block'
                }}
              />
              <Database size={14} />
              <span>Supabase Live</span>
            </button>
            <Link to="/simulator" className="btn-secondary">
              <Sliders size={15} />
              <span>What-If Simulator</span>
            </Link>
            <button
              type="button"
              onClick={() => setShowQuickAdd(true)}
              className="btn-primary"
            >
              <Plus size={16} />
              <span>Log Activity</span>
            </button>
          </>
        }
      />

      {/* ===================================================================== */}
      {/* UI SECTION 2: 4-COLUMN KPI SUMMARY ROW                                */}
      {/* ===================================================================== */}
      <div className="grid-cols-4" style={{ marginBottom: '1.5rem' }}>
        <KpiCard
          featured
          accent="emerald"
          label="Total Carbon Footprint"
          value={safeTotal.toLocaleString()}
          unit="kg CO₂e"
          supporting={`${Math.abs(diffPct)}% ${isBelowBenchmark ? 'below' : 'above'} Bengaluru avg (${benchmarkVal.toLocaleString()} kg)`}
          icon={isBelowBenchmark ? TrendingDown : TrendingUp}
        />
        <KpiCard
          accent="blue"
          label="Monthly Average"
          value={monthlyAverage.toLocaleString()}
          unit="kg / month"
          supporting="Benchmark target: < 145 kg/month"
          icon={Calendar}
        />
        <KpiCard
          accent="green"
          label="Tree Equivalent"
          value={treesNeeded}
          unit="trees"
          supporting="Annual sequestration at 21 kg CO₂/tree"
          icon={TreePine}
        />
        <KpiCard
          accent="purple"
          label="Logged Activities"
          value={totalLoggedCount}
          unit={totalLoggedCount === 1 ? 'entry' : 'entries'}
          supporting={`${trackedCo2Kg} kg tracked • ${activeDays} active day${activeDays === 1 ? '' : 's'}`}
          icon={Activity}
        />
      </div>

      {/* ===================================================================== */}
      {/* UI SECTION 3: ANALYTICS CHARTS (CATEGORY DONUT & MONTHLY TRAJECTORY)  */}
      {/* ===================================================================== */}
      <div className="grid-charts" style={{ marginBottom: '1.5rem' }}>
        {/* CHART 1: EMISSIONS BY CATEGORY */}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem', gap: '0.75rem' }}>
            <div>
              <h2 style={{ fontSize: '1.05rem', color: 'var(--text-primary)', marginBottom: '0.2rem' }}>
                Emissions by Category
              </h2>
              <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>
                Annual baseline distribution across campus life
              </p>
            </div>
            <StatusBadge variant="neutral">{safeTotal.toLocaleString()} kg</StatusBadge>
          </div>

          <div style={{ height: '240px', width: '100%' }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={58}
                  outerRadius={90}
                  paddingAngle={4}
                  dataKey="value"
                  stroke="none"
                >
                  {pieData.map((entry) => (
                    <Cell key={entry.key} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value, name, props) => [
                    `${value} kg CO₂e (${props?.payload?.percent ?? 0}%)`,
                    props?.payload?.fullName || name
                  ]}
                  contentStyle={tooltipStyle}
                  itemStyle={{ color: 'var(--text-primary)' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.5rem', marginTop: '0.75rem' }}>
            {pieData.map((item) => (
              <div
                key={item.key}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '0.45rem 0.65rem',
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-color)',
                  fontSize: '0.78rem'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', minWidth: 0 }}>
                  <span style={{ width: '9px', height: '9px', borderRadius: '50%', backgroundColor: item.color, flexShrink: 0 }} />
                  <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{item.name}</span>
                </div>
                <span className="tabular-nums" style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>
                  {item.value} kg ({item.percent}%)
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* CHART 2: MONTHLY TRAJECTORY */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem', gap: '0.75rem' }}>
            <div>
              <h2 style={{ fontSize: '1.05rem', color: 'var(--text-primary)', marginBottom: '0.2rem' }}>
                Monthly Trajectory
              </h2>
              <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>
                Monthly emissions vs. Bengaluru student benchmark
              </p>
            </div>
            {isLiveMonthlyChart && (
              <StatusBadge variant="emerald">Live SQL Data</StatusBadge>
            )}
          </div>

          <div style={{ height: '295px', width: '100%' }}>
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={monthlyTrends} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="monthlyFootprintFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={isDark ? '#34D399' : '#009B70'} stopOpacity={isDark ? 0.35 : 0.22} />
                    <stop offset="95%" stopColor={isDark ? '#34D399' : '#009B70'} stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke={isDark ? 'rgba(148, 163, 184, 0.16)' : 'rgba(15, 23, 42, 0.08)'}
                />
                <XAxis
                  dataKey="month"
                  stroke={isDark ? '#CBD5E1' : '#475569'}
                  tick={{ fill: isDark ? '#CBD5E1' : '#475569', fontSize: 12 }}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  stroke={isDark ? '#CBD5E1' : '#475569'}
                  tick={{ fill: isDark ? '#CBD5E1' : '#475569', fontSize: 12 }}
                  tickLine={false}
                  axisLine={false}
                  domain={isLiveMonthlyChart ? [0, 'auto'] : ['dataMin - 15', 'dataMax + 15']}
                />
                <Tooltip
                  labelFormatter={(label, payload) => payload?.[0]?.payload?.fullMonth || label}
                  formatter={(value, name) => [`${value} kg CO₂e`, name]}
                  contentStyle={tooltipStyle}
                />
                <Legend wrapperStyle={{ fontSize: '0.8rem', paddingTop: '0.5rem', color: 'var(--text-primary)' }} />
                <Area
                  type="monotone"
                  dataKey="total"
                  name="Your Monthly Emissions"
                  stroke={isDark ? '#34D399' : '#009B70'}
                  strokeWidth={3}
                  fill="url(#monthlyFootprintFill)"
                  dot={{ r: 5, fill: isDark ? '#34D399' : '#009B70', strokeWidth: 2, stroke: isDark ? '#151F30' : '#FFFFFF' }}
                  activeDot={{ r: 7, fill: isDark ? '#34D399' : '#009B70', strokeWidth: 2, stroke: isDark ? '#151F30' : '#FFFFFF' }}
                />
                <Line
                  type="monotone"
                  dataKey="avg"
                  name="Bengaluru Benchmark (145 kg)"
                  stroke={isDark ? '#60A5FA' : '#2563EB'}
                  strokeWidth={2.25}
                  strokeDasharray="6 4"
                  dot={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* UI SECTION 4: GOALS & PROGRESS + RECENT ACTIVITIES                    */}
      {/* ===================================================================== */}
      <div className="grid-cols-2" style={{ marginBottom: '1.5rem' }}>
        {/* GOALS & PROGRESS CARD */}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem', gap: '0.75rem' }}>
            <div>
              <h2 style={{ fontSize: '1.05rem', color: 'var(--text-primary)', marginBottom: '0.2rem' }}>
                Goals & Progress
              </h2>
              <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>
                {goalsStats.completed} of {goalsStats.total} completed • {goalsStats.totalSavingsKg} kg CO₂ target
              </p>
            </div>
            <Link to="/goals" style={{ fontSize: '0.8125rem', color: 'var(--accent-primary)', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
              Goals & Badges <ArrowRight size={14} />
            </Link>
          </div>

          {/* OVERALL COMPLETION SUMMARY */}
          <div
            style={{
              padding: '0.875rem',
              borderRadius: 'var(--radius-md)',
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-color)',
              marginBottom: '1rem'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
              <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                Overall Goal Completion
              </span>
              <span className="tabular-nums" style={{ fontSize: '0.8125rem', fontWeight: 700, color: 'var(--accent-primary)' }}>
                {goalsStats.avgPct}%
              </span>
            </div>
            <ProgressBar value={goalsStats.avgPct} max={100} />
            {goalsStats.nextMilestone && (
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.5rem' }}>
                Next milestone: <strong style={{ color: 'var(--text-primary)' }}>{goalsStats.nextMilestone.title}</strong> ({goalsStats.nextMilestone.pct}%)
              </div>
            )}
          </div>

          {/* INDIVIDUAL GOAL ROWS */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {goals.length === 0 ? (
              <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', padding: '1rem 0' }}>
                No sustainability goals set yet. Visit Goals & Badges to create your first target.
              </p>
            ) : (
              goals.slice(0, 4).map((g) => {
                const pct = g.targetValue > 0
                  ? Math.min(100, Math.round((g.currentValue / g.targetValue) * 100))
                  : 0;
                const achieved = pct >= 100;
                return (
                  <div
                    key={g.id}
                    style={{
                      padding: '0.75rem 0.875rem',
                      borderRadius: 'var(--radius-md)',
                      border: '1px solid var(--border-color)',
                      backgroundColor: 'var(--bg-card)'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', marginBottom: '0.4rem' }}>
                      <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                        {g.title}
                      </span>
                      <StatusBadge variant={achieved ? 'emerald' : 'blue'}>
                        {achieved ? 'Achieved' : `${pct}%`}
                      </StatusBadge>
                    </div>
                    <ProgressBar value={pct} max={100} />
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.4rem' }}>
                      <span className="tabular-nums">
                        {g.currentValue} / {g.targetValue} {g.unit} • ~{g.co2SavingsKg} kg CO₂
                      </span>
                      <span>{achieved ? 'Completed' : `Target: ${g.deadline}`}</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* RECENT ACTIVITY LOG CARD */}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem', gap: '0.75rem' }}>
            <div>
              <h2 style={{ fontSize: '1.05rem', color: 'var(--text-primary)', marginBottom: '0.2rem' }}>
                Recent Activity Log
              </h2>
              <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>
                Latest logged trips, hostel energy & canteen meals
              </p>
            </div>
            <Link to="/activities" style={{ fontSize: '0.8125rem', color: 'var(--accent-primary)', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
              View All ({activities.length}) <ArrowRight size={14} />
            </Link>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
            {activities.length === 0 ? (
              <div style={{ padding: '2rem 1rem', textAlign: 'center', color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
                No activities logged yet. Click <strong>Log Activity</strong> to record your first entry.
              </div>
            ) : (
              activities.slice(0, 5).map((act) => {
                const meta = CATEGORY_META[act.category] || CATEGORY_META.waste;
                const IconComp = meta.icon;
                const isZero = Number(act.co2Kg || 0) === 0;
                return (
                  <div
                    key={act.id}
                    style={{
                      padding: '0.75rem 0.875rem',
                      borderRadius: 'var(--radius-md)',
                      border: '1px solid var(--border-color)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '0.75rem'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', minWidth: 0 }}>
                      <div
                        style={{
                          padding: '0.5rem',
                          borderRadius: 'var(--radius-sm)',
                          backgroundColor: meta.bg,
                          color: meta.color,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0
                        }}
                      >
                        <IconComp size={17} />
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {act.label}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                          {act.quantity} {act.unit} • {act.date}
                        </div>
                      </div>
                    </div>

                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                      <div
                        className="tabular-nums"
                        style={{
                          fontSize: '0.875rem',
                          fontWeight: 700,
                          color: isZero ? 'var(--accent-primary)' : 'var(--text-primary)'
                        }}
                      >
                        {isZero ? '0.00 kg' : `+${act.co2Kg} kg`}
                      </div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>CO₂</div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* UI SECTION 5: DATA-DRIVEN KEY INSIGHTS                                */}
      {/* ===================================================================== */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Lightbulb size={18} color="var(--accent-primary)" />
            <h2 style={{ fontSize: '1.05rem', color: 'var(--text-primary)' }}>
              Key Insights
            </h2>
          </div>
          <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
            Computed from your baseline, benchmark & live logs
          </span>
        </div>

        <div className="grid-cols-2" style={{ gap: '0.875rem' }}>
          {insights.map((item) => (
            <div
              key={item.id}
              style={{
                padding: '0.875rem 1rem',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-color)',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.35rem'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
                <span style={{ fontSize: '0.875rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                  {item.title}
                </span>
                <StatusBadge variant={item.accent}>Insight</StatusBadge>
              </div>
              <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                {item.detail}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* ===================================================================== */}
      {/* UI SECTION 6: TAKE ACTION SECTION (EMERALD TREATMENT)                 */}
      {/* ===================================================================== */}
      <div
        className="card-featured"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '1.25rem'
        }}
      >
        <div style={{ maxWidth: '520px' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--accent-primary)', marginBottom: '0.35rem' }}>
            <Sparkles size={14} /> Take Action Today
          </div>
          <h2 style={{ fontSize: '1.15rem', color: 'var(--text-primary)', marginBottom: '0.3rem' }}>
            Lower your campus footprint with targeted reductions
          </h2>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
            Log your daily commute or canteen meals, test swaps in the What-If Simulator, get personalised guidance from AI Coach, or unlock new campus badges.
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.625rem' }}>
          <button type="button" onClick={() => setShowQuickAdd(true)} className="btn-primary">
            <Plus size={15} /> Log Activity
          </button>
          <Link to="/simulator" className="btn-soft">
            <Sliders size={15} /> Explore Challenges
          </Link>
          <Link to="/ai-assistant" className="btn-secondary">
            <Sparkles size={15} /> AI Recommendations
          </Link>
          <Link to="/goals" className="btn-secondary">
            <Award size={15} /> Earn Badges
          </Link>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* UI SECTION 7: QUICK ADD MODAL (COMMUTE SPLIT GOING/COMING INPUTS)     */}
      {/* ===================================================================== */}
      {showQuickAdd && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Log BMSCE Activity">
          <div className="card" style={{ maxWidth: '480px', width: '100%', padding: '1.75rem' }}>
            <h3 style={{ fontSize: '1.2rem', marginBottom: '0.25rem', color: 'var(--text-primary)' }}>
              Log BMSCE Activity
            </h3>
            <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', marginBottom: '1.25rem' }}>
              Using India GHG Program (2015) & BESCOM factors
            </p>

            <form onSubmit={handleQuickAddSubmit}>
              <div className="form-group">
                <label className="form-label">Category</label>
                <select
                  value={quickCategory}
                  onChange={(e) => {
                    const cat = e.target.value;
                    setQuickCategory(cat);
                    if (cat === 'transport') { setQuickSubtype('metro'); setQuickUnit('km'); }
                    if (cat === 'food') { setQuickSubtype('pure_veg'); setQuickUnit('day'); setQuickQuantity(1); }
                    if (cat === 'energy') { setQuickSubtype('hostel_room'); setQuickUnit('kWh'); setQuickQuantity(15); }
                    if (cat === 'shopping') { setQuickSubtype('books_photocopy'); setQuickUnit('bundle'); setQuickQuantity(1); }
                    if (cat === 'waste') { setQuickSubtype('kabadiwala_recycled'); setQuickUnit('kg'); setQuickQuantity(2); }
                  }}
                  className="form-select"
                >
                  <option value="transport">Transportation / Commute</option>
                  <option value="food">Canteen / Hostel Mess</option>
                  <option value="energy">Hostel / PG Electricity</option>
                  <option value="shopping">VTU Notes & Clothes</option>
                  <option value="waste">Gujri / Scrap Recycling</option>
                </select>
              </div>

              {quickCategory === 'transport' && (
                <>
                  <div className="form-group">
                    <label className="form-label">Transport Mode</label>
                    <select value={quickSubtype} onChange={(e) => setQuickSubtype(e.target.value)} className="form-select">
                      <option value="metro">Namma Metro (0.0125 kg/pax-km)</option>
                      <option value="bus_city">BMTC City Bus (0.0152 kg/pax-km)</option>
                      <option value="scooter_petrol">Honda Activa / TVS Jupiter (0.0368 kg/km)</option>
                      <option value="bike_100cc">Hero Splendor / Platina (0.0358 kg/km)</option>
                      <option value="auto_cng">Namma Auto Rickshaw (0.1077 kg/km)</option>
                      <option value="bicycle">Bicycle / Yulu (0 kg/km)</option>
                    </select>
                  </div>

                  {/* COMMUTE DISTANCE GOING AND COMING INPUTS */}
                  <div
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      padding: '0.875rem',
                      borderRadius: 'var(--radius-sm)',
                      border: '1px solid var(--border-color)',
                      marginBottom: '1rem'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', fontSize: '0.8125rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '0.5rem' }}>
                      <ArrowRightLeft size={14} color="var(--accent-primary)" /> Commute Distance (Going & Coming)
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                      <div>
                        <label style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 600, display: 'block', marginBottom: '0.25rem' }}>
                          Going to BMSCE (km):
                        </label>
                        <input
                          type="number"
                          min="0.1"
                          step="0.1"
                          value={quickGoingKm}
                          onChange={(e) => setQuickGoingKm(Number(e.target.value))}
                          className="form-input"
                        />
                      </div>
                      <div>
                        <label style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 600, display: 'block', marginBottom: '0.25rem' }}>
                          Coming Back (km):
                        </label>
                        <input
                          type="number"
                          min="0.1"
                          step="0.1"
                          value={quickComingKm}
                          onChange={(e) => setQuickComingKm(Number(e.target.value))}
                          className="form-input"
                        />
                      </div>
                    </div>
                    <div style={{ textAlign: 'right', fontSize: '0.75rem', color: 'var(--accent-primary)', fontWeight: 700, marginTop: '0.4rem' }}>
                      Round-trip: {Number(quickGoingKm) + Number(quickComingKm)} km
                    </div>
                  </div>
                </>
              )}

              {quickCategory !== 'transport' && (
                <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '0.75rem' }}>
                  <div className="form-group">
                    <label className="form-label">Quantity</label>
                    <input
                      type="number"
                      min="0.1"
                      step="any"
                      required
                      value={quickQuantity}
                      onChange={(e) => setQuickQuantity(e.target.value)}
                      className="form-input"
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Unit</label>
                    <input
                      type="text"
                      disabled
                      value={quickUnit}
                      className="form-input"
                      style={{ backgroundColor: 'var(--bg-surface)', color: 'var(--text-secondary)' }}
                    />
                  </div>
                </div>
              )}

              <div className="form-group">
                <label className="form-label">Description / Route</label>
                <input
                  type="text"
                  placeholder="e.g. Namma Metro Green Line to National College"
                  value={quickLabel}
                  onChange={(e) => setQuickLabel(e.target.value)}
                  className="form-input"
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.25rem' }}>
                <button
                  type="button"
                  onClick={() => setShowQuickAdd(false)}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  Save Entry
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* UI SECTION 8: LIVE DATABASE MODAL DIALOG INTEGRATION                  */}
      {/* ===================================================================== */}
      <DatabaseLiveModal isOpen={showDbLive} onClose={() => setShowDbLive(false)} />
    </div>
  );
}
