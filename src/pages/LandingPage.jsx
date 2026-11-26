import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Calculator,
  Sparkles,
  CheckCircle2,
  Train,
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
  const annualHostelAndOtherKg = 510 + 40 + 20;

  const calculatedEstimate = Math.round(annualCommuteKg + annualDietKg + annualHostelAndOtherKg);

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
                  <Sparkles size={14} /> B.M.S. College of Engineering (BMSCE), Bengaluru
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
                Track your student carbon footprint. <br />
                <span style={{ color: 'var(--accent-primary)' }}>
                  Built for South Bengaluru.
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
                <strong style={{ color: 'var(--text-primary)' }}>EcoSphere</strong> gives students of{' '}
                <strong style={{ color: 'var(--text-primary)' }}>BMSCE (Bull Temple Road, Basavanagudi)</strong> and Karnataka universities precision carbon tracking calibrated to{' '}
                <strong style={{ color: 'var(--text-primary)' }}>Namma Metro</strong>,{' '}
                <strong style={{ color: 'var(--text-primary)' }}>BMTC City Buses</strong>,{' '}
                <strong style={{ color: 'var(--text-primary)' }}>BESCOM electricity metrics</strong>, and{' '}
                <strong style={{ color: 'var(--text-primary)' }}>Govt of India GHG Program factors</strong>.
              </p>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.875rem', marginBottom: '2rem' }}>
                <Link to="/register" className="btn-primary" style={{ padding: '0.8rem 1.5rem', fontSize: '0.95rem' }}>
                  Start 2-Min BMSCE Audit <ArrowRight size={17} />
                </Link>
                <Link to="/dashboard" className="btn-secondary" style={{ padding: '0.8rem 1.35rem', fontSize: '0.95rem' }}>
                  View Demo Student Hub
                </Link>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1.25rem', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                  <CheckCircle2 size={15} color="var(--accent-primary)" /> Namma Metro & BMTC Calibrated
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                  <CheckCircle2 size={15} color="var(--accent-primary)" /> BESCOM Karnataka Grid (CEA)
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                  <CheckCircle2 size={15} color="var(--accent-primary)" /> India GHG Program (WRI / TERI)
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
                        { id: 'metro', label: 'Namma Metro', icon: '🚇' },
                        { id: 'bus_city', label: 'BMTC Bus', icon: '🚌' },
                        { id: 'scooter_petrol', label: 'Honda Activa', icon: '🛵' },
                        { id: 'auto_cng', label: 'Namma Auto', icon: '🛺' }
                      ].map((item) => {
                        const active = commuteMode === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => setCommuteMode(item.id)}
                            style={{
                              padding: '0.5rem 0.25rem',
                              borderRadius: 'var(--radius-sm)',
                              border: `1px solid ${active ? 'var(--accent-primary)' : 'var(--border-color)'}`,
                              backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-surface)',
                              color: active ? 'var(--accent-primary)' : 'var(--text-secondary)',
                              fontWeight: 600,
                              fontSize: '0.74rem',
                              display: 'flex',
                              flexDirection: 'column',
                              alignItems: 'center',
                              gap: '0.2rem',
                              cursor: 'pointer'
                            }}
                          >
                            <span style={{ fontSize: '1.1rem' }}>{item.icon}</span>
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
                    {calculatedEstimate < 1750 ? (
                      <span>🌿 <strong>{Math.round(1750 - calculatedEstimate)} kg lower</strong> than Bengaluru student avg (1,750 kg)</span>
                    ) : (
                      <span>⚠️ <strong>{Math.round(calculatedEstimate - 1750)} kg higher</strong> than Bengaluru student avg. Easy to optimize with Namma Metro!</span>
                    )}
                  </div>
                </div>

                <div style={{ textAlign: 'center', marginTop: '0.875rem' }}>
                  <Link to="/onboarding" style={{ fontSize: '0.84rem', color: 'var(--accent-primary)', fontWeight: 600 }}>
                    Take complete 5-step BMSCE student baseline survey →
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
              <div style={{ padding: '0.75rem', backgroundColor: 'rgba(245, 158, 11, 0.12)', borderRadius: 'var(--radius-sm)', width: 'fit-content', color: '#f59e0b', marginBottom: '0.875rem' }}>
                <span style={{ fontSize: '1.35rem' }}>⚡</span>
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
