/**
 * ============================================================================
 * FILE: src/pages/SimulatorPage.jsx
 * MODULE: Interactive What-If Carbon Scenario Simulator
 * ============================================================================
 *
 * DESCRIPTION:
 *   Interactive decision lab where students test lifestyle modifications
 *   (increasing public transit days, adopting vegetarian mess meals,
 *   conserving electricity, or recycling scrap to kabadiwalas) and inspect
 *   projected CO2 reductions and live comparison charts.
 *
 * WHAT IS INSIDE THIS FILE:
 *   - Compact SectionHeader with Reset Default Levers button
 *   - 4 Interactive lifestyle decision lever cards
 *   - Projected Annual Reduction featured card with comparative baseline tiles
 *   - Theme-aware Recharts comparison bar chart
 * ============================================================================
 */

import React, { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Line,
  Legend,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from 'recharts';
import { useCarbon } from '../context/CarbonContext';
import { useTheme } from '../context/ThemeContext';
import { getTreeEquivalents, INDIA_EMISSION_FACTORS } from '../services/carbonEngine';
import SectionHeader from '../components/ui/SectionHeader';
import StatusBadge from '../components/ui/StatusBadge';

export default function SimulatorPage() {
  // ============================================================================
  // HOOKS: USER CURRENT BASELINE STATE & THEME
  // ============================================================================
  const { baseline } = useCarbon();
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const simColor = isDark ? '#34D399' : '#009B70';
  const baselineColor = isDark ? '#60A5FA' : '#2563EB';
  const cardSurface = isDark ? '#0F1C18' : '#FFFFFF';

  // ============================================================================
  // LOCAL COMPONENT STATE: 4 LIFESTYLE DECISION LEVERS
  // ============================================================================
  const [metroDays, setMetroDays] = useState(3);
  const [dietCommitment, setDietCommitment] = useState('veg_all_week');
  const [hostelPowerSavingKwh, setHostelPowerSavingKwh] = useState(15);
  const [kabadiwalaRecyclingKg, setKabadiwalaRecyclingKg] = useState(4);

  // ============================================================================
  // SAVINGS FORMULAS (DERIVED DIRECTLY FROM INDIA_EMISSION_FACTORS)
  // ============================================================================
  const scooterToMetroDelta =
    INDIA_EMISSION_FACTORS.transport.scooter_petrol.factor -
    INDIA_EMISSION_FACTORS.transport.metro.factor;
  const commuteSavedKg = Math.round(metroDays * 36 * 17 * scooterToMetroDelta);

  const nonVegToVegDelta =
    INDIA_EMISSION_FACTORS.food.occasional_nonveg.factor -
    INDIA_EMISSION_FACTORS.food.pure_veg.factor;
  const vegToVeganDelta =
    INDIA_EMISSION_FACTORS.food.pure_veg.factor -
    INDIA_EMISSION_FACTORS.food.vegan_indian.factor;

  let dietSavedKg = 0;
  if (dietCommitment === 'meatless_tuesday') {
    dietSavedKg = Math.round(nonVegToVegDelta * 52);
  } else if (dietCommitment === 'veg_all_week') {
    dietSavedKg = Math.round(nonVegToVegDelta * 365);
  } else if (dietCommitment === 'jain_or_vegan') {
    dietSavedKg = Math.round(vegToVeganDelta * 365);
  }

  const energySavedKg = Math.round(
    hostelPowerSavingKwh * 12 * INDIA_EMISSION_FACTORS.energy.hostel_room.factor
  );
  const wasteDelta =
    INDIA_EMISSION_FACTORS.waste.municipal_dump.factor -
    INDIA_EMISSION_FACTORS.waste.kabadiwala_recycled.factor;
  const wasteSavedKg = Math.round(kabadiwalaRecyclingKg * 12 * wasteDelta);

  // ============================================================================
  // TOTAL PROJECTED REDUCTIONS & BENCHMARKS
  // ============================================================================
  const totalProjectedSavings = commuteSavedKg + dietSavedKg + energySavedKg + wasteSavedKg;
  const simulatedFootprint = Math.max(300, baseline.total - totalProjectedSavings);
  const percentageCut = baseline.total > 0 ? Math.round((totalProjectedSavings / baseline.total) * 100) : 0;
  const treesEquiv = getTreeEquivalents(totalProjectedSavings);

  // ============================================================================
  // DATASET: RECHARTS COMPARISON BAR CHART (CURRENT VS SIMULATED)
  // ============================================================================
  const comparisonData = [
    {
      category: 'Total',
      Current: baseline.total,
      Simulated: simulatedFootprint
    },
    {
      category: 'Commute',
      Current: baseline.breakdown.transport,
      Simulated: Math.max(0, baseline.breakdown.transport - commuteSavedKg)
    },
    {
      category: 'Diet',
      Current: baseline.breakdown.food,
      Simulated: Math.max(0, baseline.breakdown.food - dietSavedKg)
    },
    {
      category: 'Power',
      Current: baseline.breakdown.energy,
      Simulated: Math.max(0, baseline.breakdown.energy - energySavedKg)
    },
    {
      category: 'Waste/Shop',
      Current: baseline.breakdown.shopping + baseline.breakdown.waste,
      Simulated: Math.max(0, (baseline.breakdown.shopping + baseline.breakdown.waste) - wasteSavedKg)
    }
  ];

  const handleReset = () => {
    setMetroDays(3);
    setDietCommitment('veg_all_week');
    setHostelPowerSavingKwh(15);
    setKabadiwalaRecyclingKg(4);
  };

  const tooltipStyle = {
    backgroundColor: 'var(--chart-tooltip-bg)',
    border: '1px solid var(--chart-tooltip-border)',
    borderRadius: '10px',
    color: 'var(--text-primary)',
    boxShadow: 'var(--shadow-md)',
    fontSize: '0.8125rem'
  };

  return (
    <div className="container" style={{ paddingTop: '1.5rem', paddingBottom: '4rem' }}>

      {/* ===================================================================== */}
      {/* UI SECTION 1: HEADER & RESET CONTROL BUTTON                           */}
      {/* ===================================================================== */}
      <SectionHeader
        compact
        eyebrow="Interactive Decision Lab"
        title="What-If Carbon Reduction Simulator"
        subtitle="Simulate realistic Indian student lifestyle changes backed by India GHG Program & CEA factors."
        actions={
          <button type="button" onClick={handleReset} className="btn-secondary">
            <RotateCcw size={15} />
            <span>Reset Default Levers</span>
          </button>
        }
      />

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))',
          gap: '1.5rem',
          alignItems: 'start'
        }}
      >

        {/* =================================================================== */}
        {/* UI SECTION 2: 4 LIFESTYLE DECISION LEVER CARDS                      */}
        {/* =================================================================== */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>

          {/* LEVER CARD 1: METRO COMMUTE SHIFT */}
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem', gap: '0.5rem' }}>
              <h3 style={{ fontSize: '1rem', color: 'var(--text-primary)' }}>1. Shift Commute to Metro / City Bus</h3>
              <StatusBadge variant="blue">+{commuteSavedKg} kg/yr</StatusBadge>
            </div>
            <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', marginBottom: '0.875rem' }}>
              Replace petrol scooter (Activa) or solo car days with Metro Rail / Public Bus:
            </p>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', fontWeight: 700, color: 'var(--accent-primary)', marginBottom: '0.35rem' }}>
              <span className="tabular-nums">{metroDays} days / week via Metro</span>
              <span style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>Save on petrol & traffic</span>
            </div>
            <input
              type="range"
              min="0"
              max="5"
              value={metroDays}
              onChange={(e) => setMetroDays(Number(e.target.value))}
              style={{ width: '100%', accentColor: 'var(--accent-primary)' }}
            />
          </div>

          {/* LEVER CARD 2: CANTEEN MESS DIETARY SWITCH */}
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem', gap: '0.5rem' }}>
              <h3 style={{ fontSize: '1rem', color: 'var(--text-primary)' }}>2. Campus Mess Dietary Switch</h3>
              <StatusBadge variant="emerald">+{dietSavedKg} kg/yr</StatusBadge>
            </div>
            <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', marginBottom: '0.875rem' }}>
              Opt for vegetarian hostel thali and reduce poultry/mutton frequency:
            </p>
            <select
              value={dietCommitment}
              onChange={(e) => setDietCommitment(e.target.value)}
              className="form-select"
            >
              <option value="none">No Change to Current Diet (0 kg saved)</option>
              <option value="meatless_tuesday">Vegetarian Days 2x a week (~57 kg saved)</option>
              <option value="veg_all_week">Full Desi Vegetarian Mess Thali (~400 kg saved)</option>
              <option value="jain_or_vegan">Plant-Based / Jain Transition (~182 kg saved)</option>
            </select>
          </div>

          {/* LEVER CARD 3: HOSTEL ELECTRICITY CONSERVATION */}
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem', gap: '0.5rem' }}>
              <h3 style={{ fontSize: '1rem', color: 'var(--text-primary)' }}>3. Hostel Power Conservation (CEA)</h3>
              <StatusBadge variant="amber">+{energySavedKg} kg/yr</StatusBadge>
            </div>
            <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', marginBottom: '0.875rem' }}>
              Turn off coolers/geysers when leaving, switch to LED lamps, and power off idle monitors:
            </p>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', fontWeight: 700, color: '#f59e0b', marginBottom: '0.35rem' }}>
              <span className="tabular-nums">{hostelPowerSavingKwh} units (kWh) saved / mo</span>
              <span className="tabular-nums" style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>
                Save ₹{Math.round(hostelPowerSavingKwh * 8)}/mo
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="40"
              step="5"
              value={hostelPowerSavingKwh}
              onChange={(e) => setHostelPowerSavingKwh(Number(e.target.value))}
              style={{ width: '100%', accentColor: '#f59e0b' }}
            />
          </div>

          {/* LEVER CARD 4: KABADIWALA SCRAP RECYCLING */}
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem', gap: '0.5rem' }}>
              <h3 style={{ fontSize: '1rem', color: 'var(--text-primary)' }}>4. Scrap to Kabadiwala / Raddi</h3>
              <StatusBadge variant="purple">+{wasteSavedKg} kg/yr</StatusBadge>
            </div>
            <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', marginBottom: '0.875rem' }}>
              Sort old assignments, boxes, and plastic bottles to informal scrap recyclers:
            </p>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', fontWeight: 700, color: '#8b5cf6', marginBottom: '0.35rem' }}>
              <span className="tabular-nums">{kabadiwalaRecyclingKg} kg paper/plastic diverted / mo</span>
              <span style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>Earn ₹40–60/mo</span>
            </div>
            <input
              type="range"
              min="0"
              max="15"
              value={kabadiwalaRecyclingKg}
              onChange={(e) => setKabadiwalaRecyclingKg(Number(e.target.value))}
              style={{ width: '100%', accentColor: '#8b5cf6' }}
            />
          </div>
        </div>

        {/* =================================================================== */}
        {/* UI SECTION 3: SIMULATED RESULTS & COMPARISON CHART                  */}
        {/* =================================================================== */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>

          {/* PROJECTED REDUCTION SUMMARY CARD */}
          <div className="card-featured" style={{ textAlign: 'center', padding: '1.75rem' }}>
            <span style={{ fontSize: '0.78rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--accent-primary)' }}>
              Projected Annual Reduction
            </span>
            <div className="tabular-nums" style={{ fontSize: '2.75rem', fontWeight: 800, color: 'var(--accent-primary)', margin: '0.375rem 0', lineHeight: 1.1 }}>
              -{totalProjectedSavings.toLocaleString()} <span style={{ fontSize: '1.15rem', fontWeight: 600 }}>kg CO₂e</span>
            </div>
            <div style={{ marginTop: '0.35rem' }}>
              <StatusBadge variant="emerald">✓ {percentageCut}% Total Footprint Reduction</StatusBadge>
            </div>

            {/* CURRENT BASELINE VS SIMULATED FOOTPRINT TILES */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.875rem', marginTop: '1.35rem', textAlign: 'left' }}>
              <div style={{ backgroundColor: 'var(--bg-surface)', padding: '0.875rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Current Baseline</div>
                <div className="tabular-nums" style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                  {baseline.total.toLocaleString()} kg
                </div>
              </div>
              <div style={{ backgroundColor: 'var(--bg-surface)', padding: '0.875rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Simulated Footprint</div>
                <div className="tabular-nums" style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--accent-primary)' }}>
                  {simulatedFootprint.toLocaleString()} kg
                </div>
              </div>
            </div>

            <div style={{ marginTop: '1rem', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
              🌳 Equivalent to planting <strong style={{ color: 'var(--text-primary)' }}>{treesEquiv} mature Peepal/Neem trees</strong>
            </div>
          </div>

          {/* SVG COMPARISON BAR CHART (RECHARTS) */}
          <div className="card">
            <h3 style={{ fontSize: '1.05rem', color: 'var(--text-primary)', marginBottom: '0.2rem' }}>
              Baseline vs. Simulated Scenario
            </h3>
            <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
              Deterministic breakdown by lifestyle component
            </p>

            <div style={{ height: '280px', width: '100%' }}>
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={comparisonData} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="simScenarioFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={simColor} stopOpacity={isDark ? 0.35 : 0.22} />
                      <stop offset="95%" stopColor={simColor} stopOpacity={0.03} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke={isDark ? 'rgba(148, 163, 184, 0.16)' : 'rgba(15, 23, 42, 0.08)'}
                  />
                  <XAxis
                    dataKey="category"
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
                  />
                  <Tooltip
                    formatter={(val, name) => [`${val} kg CO₂e`, name]}
                    contentStyle={tooltipStyle}
                  />
                  <Legend wrapperStyle={{ fontSize: '0.8rem', paddingTop: '0.5rem', color: isDark ? '#E2E8F0' : '#334155' }} />
                  <Line
                    type="monotone"
                    dataKey="Current"
                    name="Current Baseline"
                    stroke={baselineColor}
                    strokeWidth={2.5}
                    strokeDasharray="5 5"
                    dot={{ r: 4.5, fill: baselineColor, strokeWidth: 2, stroke: cardSurface }}
                    activeDot={{ r: 6.5, fill: baselineColor, stroke: cardSurface, strokeWidth: 2 }}
                  />
                  <Area
                    type="monotone"
                    dataKey="Simulated"
                    name="Simulated Scenario"
                    stroke={simColor}
                    strokeWidth={3}
                    fill="url(#simScenarioFill)"
                    dot={{ r: 5, fill: simColor, strokeWidth: 2, stroke: cardSurface }}
                    activeDot={{ r: 7, fill: simColor, stroke: cardSurface, strokeWidth: 2 }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
