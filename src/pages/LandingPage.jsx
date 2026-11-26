import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Calculator,
  Sparkles,
  CheckCircle2,
  Train,
  Bus,
  Bike,
  Navigation,
  Leaf,
  AlertTriangle,
  Zap,
  ArrowRightLeft
} from 'lucide-react';
import { INDIA_EMISSION_FACTORS } from '../services/carbonEngine';
import StatusBadge from '../components/ui/StatusBadge';

export default function LandingPage() {
  const [goingKm, setGoingKm] = useState(7.5);
  const [comingKm, setComingKm] = useState(7.5);
  const [commuteDays] = useState(5);
  const [commuteMode, setCommuteMode] = useState('metro');
  const [dietChoice, setDietChoice] = useState('pure_veg');

  const roundTripKm = Number(goingKm) + Number(comingKm);
  const transportFactor = INDIA_EMISSION_FACTORS.transport[commuteMode]?.factor || 0.0125;
  const annualCommuteKg = roundTripKm * transportFactor * (commuteDays * 36);
  const annualDietKg = (INDIA_EMISSION_FACTORS.food[dietChoice]?.factor || 1.7) * 365;
  const annualElectricityKg = 510;

  const calculatedEstimate = Math.round(annualCommuteKg + annualDietKg + annualElectricityKg);

  return (
    <div className="animate-fade-in">

      {/* HERO SECTION */}
      <section
        style={{
          backgroundColor: 'var(--bg-page)',
          paddingTop: '4rem',
          paddingBottom: '4.5rem',
          borderBottom: '1px solid var(--border-color)'
        }}
      >
        <div className="container">
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))',
              gap: '3rem',
              alignItems: 'center'
            }}
          >
            {/* Left Content */}
            <div>
              <div style={{ marginBottom: '1.25rem' }}>
                <StatusBadge variant="emerald">
                  <Sparkles size={14} /> Built by Students • Bengaluru Campuses
                </StatusBadge>
              </div>

              <h1
                style={{
                  fontSize: 'clamp(2.15rem, 4.5vw, 3.35rem)',
                  lineHeight: 1.12,
                  marginBottom: '1.15rem',
                  color: 'var(--text-primary)'
                }}
              >
                Know your carbon footprint. <br />
                <span style={{ color: 'var(--accent-primary)' }}>
                  Cut it every semester.
                </span>
              </h1>

              <p
                style={{
                  fontSize: '1.05rem',
                  color: 'var(--text-secondary)',
                  lineHeight: 1.65,
                  marginBottom: '1.75rem',
                  maxWidth: '540px'
                }}
              >
                <strong style={{ color: 'var(--text-primary)' }}>EcoSphere</strong> helps Bengaluru college students track daily commutes, hostel electricity, canteen meals, and waste using real Indian emission numbers.
              </p>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.875rem', marginBottom: '2rem' }}>
                <Link to="/register" className="btn-primary" style={{ padding: '0.8rem 1.5rem', fontSize: '0.95rem' }}>
                  Start 2-Min Survey <ArrowRight size={17} />
                </Link>
                <Link to="/dashboard" className="btn-secondary" style={{ padding: '0.8rem 1.35rem', fontSize: '0.95rem' }}>
                  Open Demo Dashboard
                </Link>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1.25rem', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                  <CheckCircle2 size={15} color="var(--accent-primary)" /> Namma Metro & BMTC
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                  <CheckCircle2 size={15} color="var(--accent-primary)" /> BESCOM Grid Data
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                  <CheckCircle2 size={15} color="var(--accent-primary)" /> India GHG Factors
                </span>
              </div>
            </div>

            {/* Right Mini Interactive Preview Card */}
            <div>
              <div className="card-featured" style={{ padding: '1.75rem', position: 'relative' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.15rem', gap: '0.5rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Calculator size={19} color="var(--accent-primary)" />
                    <h2 style={{ fontSize: '1.15rem', color: 'var(--text-primary)' }}>BMSCE Commute & Footprint</h2>
                  </div>
                  <StatusBadge variant="emerald">Live Estimator</StatusBadge>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '1.25rem' }}>
                  <div>
                    <label className="form-label">Primary Commute to Basavanagudi / BMSCE</label>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(76px, 1fr))', gap: '0.4rem' }}>
                      {[
                        { id: 'metro', label: 'Namma Metro', Icon: Train, color: '#10B981', softBg: 'rgba(16, 185, 129, 0.16)' },
                        { id: 'bus_city', label: 'BMTC Bus', Icon: Bus, color: '#0EA5E9', softBg: 'rgba(14, 165, 233, 0.16)' },
                        { id: 'scooter_petrol', label: 'Honda Activa', Icon: Bike, color: '#F59E0B', softBg: 'rgba(245, 158, 11, 0.16)' },
                        { id: 'auto_cng', label: 'Namma Auto', Icon: Navigation, color: '#8B5CF6', softBg: 'rgba(139, 92, 246, 0.16)' }
                      ].map((item) => {
                        const active = commuteMode === item.id;
                        const ModeIcon = item.Icon;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => setCommuteMode(item.id)}
                            style={{
                              padding: '0.55rem 0.25rem',
                              borderRadius: 'var(--radius-sm)',
                              border: `1.5px solid ${active ? item.color : 'var(--border-color)'}`,
                              backgroundColor: active ? item.softBg : 'var(--bg-surface)',
                              color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                              fontWeight: 600,
                              fontSize: '0.74rem',
                              display: 'flex',
                              flexDirection: 'column',
                              alignItems: 'center',
                              gap: '0.3rem',
                              cursor: 'pointer'
                            }}
                          >
                            <span
                              style={{
                                width: '1.85rem',
                                height: '1.85rem',
                                borderRadius: '0.45rem',
                                backgroundColor: active ? item.color : item.softBg,
                                color: active ? '#ffffff' : item.color,
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center'
                              }}
                            >
                              <ModeIcon size={15} strokeWidth={2.2} />
                            </span>
                            {item.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Going and Coming Distance Sliders */}
                  <div style={{ backgroundColor: 'var(--bg-surface)', padding: '0.875rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', fontSize: '0.8125rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '0.5rem' }}>
                      <ArrowRightLeft size={14} color="var(--accent-primary)" /> Daily Commute Distances (Going & Coming)
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                          <span>Going:</span>
                          <strong className="tabular-nums" style={{ color: 'var(--accent-primary)' }}>{goingKm} km</strong>
                        </div>
                        <input
                          type="range"
                          min="0.5"
                          max="25"
                          step="0.5"
                          value={goingKm}
                          onChange={(e) => setGoingKm(Number(e.target.value))}
                          style={{ width: '100%', accentColor: 'var(--accent-primary)' }}
                        />
                      </div>

                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                          <span>Returning:</span>
                          <strong className="tabular-nums" style={{ color: 'var(--accent-primary)' }}>{comingKm} km</strong>
                        </div>
                        <input
                          type="range"
                          min="0.5"
                          max="25"
                          step="0.5"
                          value={comingKm}
                          onChange={(e) => setComingKm(Number(e.target.value))}
                          style={{ width: '100%', accentColor: 'var(--accent-primary)' }}
                        />
                      </div>
                    </div>

                    <div className="tabular-nums" style={{ textAlign: 'right', fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                      Round-trip: <strong style={{ color: 'var(--text-primary)' }}>{roundTripKm} km/day</strong>
                    </div>
                  </div>

                  {/* Diet Choice */}
                  <div>
                    <label className="form-label">Campus Canteen / Mess Diet</label>
                    <select
                      value={dietChoice}
                      onChange={(e) => setDietChoice(e.target.value)}
                      className="form-select"
                    >
                      <option value="pure_veg">South Indian Vegetarian (Dosa, Idli, Bisi Bele Bath, Curd Rice)</option>
                      <option value="jain_veg">Jain Vegetarian (Rootless Satvik)</option>
                      <option value="vegan_indian">100% Plant-Based Vegan (Filter coffee with oat/soy milk)</option>
                      <option value="occasional_nonveg">Eggitarian / Military Hotel Non-Veg (1x/week)</option>
                      <option value="regular_nonveg">Regular Non-Vegetarian (Frequent Biryani/Chicken)</option>
                    </select>
                  </div>
                </div>

                {/* Calculation Output Box */}
                <div
                  style={{
                    backgroundColor: 'var(--accent-soft)',
                    borderRadius: 'var(--radius-md)',
                    padding: '1.15rem',
                    border: '1px solid var(--accent-primary)',
                    textAlign: 'center'
                  }}
                >
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--accent-primary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    Estimated Academic Year Footprint
                  </div>
                  <div className="tabular-nums" style={{ fontSize: '2.25rem', fontWeight: 800, color: 'var(--accent-primary)', margin: '0.25rem 0' }}>
                    {calculatedEstimate.toLocaleString()} <span style={{ fontSize: '0.95rem', fontWeight: 600 }}>kg CO₂e / yr</span>
                  </div>
                  <div style={{ fontSize: '0.8125rem', color: 'var(--text-primary)' }}>
                    {calculatedEstimate < 1620 ? (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', justifyContent: 'center' }}>
                        <Leaf size={14} color="var(--accent-primary)" />
                        <span><strong>{Math.round(1620 - calculatedEstimate)} kg lower</strong> than Bengaluru student avg (1,620 kg)</span>
                      </span>
                    ) : (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', justifyContent: 'center' }}>
                        <AlertTriangle size={14} color="var(--energy-color)" />
                        <span><strong>{Math.round(calculatedEstimate - 1620)} kg higher</strong> than Bengaluru student avg. Easy to optimize with Namma Metro!</span>
                      </span>
                    )}
                  </div>
                </div>

                <div style={{ textAlign: 'center', marginTop: '0.875rem' }}>
                  <Link to="/onboarding" style={{ fontSize: '0.84rem', color: 'var(--accent-primary)', fontWeight: 600 }}>
                    Take complete 3-step student baseline survey →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CORE PLATFORM FEATURES */}
      <section style={{ padding: '4rem 0', backgroundColor: 'var(--bg-surface)' }}>
        <div className="container">
          <div style={{ textAlign: 'center', maxWidth: '640px', margin: '0 auto 2.5rem auto' }}>
            <span style={{ fontSize: '0.78rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--accent-primary)', letterSpacing: '0.06em' }}>
              Built For BMSCE Bengaluru
            </span>
            <h2 style={{ fontSize: '2rem', marginTop: '0.4rem', color: 'var(--text-primary)' }}>
              Namma Bengaluru Campus Climate Action
            </h2>
          </div>

          <div className="grid-cols-3">
            <div className="card">
              <div style={{ padding: '0.75rem', backgroundColor: 'rgba(2, 132, 199, 0.12)', borderRadius: 'var(--radius-sm)', width: 'fit-content', color: '#0284c7', marginBottom: '0.875rem' }}>
                <Train size={22} />
              </div>
              <h3 style={{ fontSize: '1.1rem', marginBottom: '0.45rem', color: 'var(--text-primary)' }}>Namma Metro Green Line</h3>
              <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                National College and South End Circle station connectivity. Avoid Gandhi Bazaar traffic and reduce commute emissions by over 65%.
              </p>
            </div>

            <div className="card">
              <div style={{ padding: '0.75rem', backgroundColor: 'var(--accent-soft)', borderRadius: 'var(--radius-sm)', width: 'fit-content', color: 'var(--accent-primary)', marginBottom: '0.875rem' }}>
                <span style={{ fontSize: '1.35rem' }}>☕</span>
              </div>
              <h3 style={{ fontSize: '1.1rem', marginBottom: '0.45rem', color: 'var(--text-primary)' }}>South Indian Canteen Diet</h3>
              <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                Accurate lifecycle data for campus mess thalis, dosas, and filter coffee. Naturally sustainable and nutrient dense.
              </p>
            </div>

            <div className="card">
              <div style={{ padding: '0.75rem', backgroundColor: 'rgba(245, 158, 11, 0.12)', borderRadius: 'var(--radius-sm)', width: 'fit-content', color: '#f59e0b', marginBottom: '0.875rem', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                <Zap size={22} />
              </div>
              <h3 style={{ fontSize: '1.1rem', marginBottom: '0.45rem', color: 'var(--text-primary)' }}>BESCOM Regional Grid Factors</h3>
              <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                Official CEA Karnataka emission calculations (0.708 kg CO₂/kWh) for BMSCE hostel geysers, fans, and Basavanagudi PGs.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
