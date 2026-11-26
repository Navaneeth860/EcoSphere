import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Train,
  Home,
  Utensils,
  ShoppingBag,
  Trash2,
  ArrowRight,
  ArrowLeft,
  Check,
  Sparkles,
  ArrowRightLeft,
  Info
} from 'lucide-react';
import { useCarbon } from '../context/CarbonContext';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import confetti from 'canvas-confetti';
import ProgressBar from '../components/ui/ProgressBar';

export default function OnboardingPage() {
  const { setOnboardingData } = useCarbon();
  const { currentUser, completeOnboarding } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);

  const [formData, setFormData] = useState({
    commuteMode: 'metro',
    goingDistanceKm: 8,
    comingDistanceKm: 8,
    commuteDaysPerWeek: 5,
    housingType: 'hostel_room',
    electricityKwh: 65,
    dietType: 'pure_veg',
    clothingItemsPerMonth: 1,
    thriftingPref: 'occasional',
    wasteBagsPerWeek: 1.5,
    recyclesRegularly: true
  });

  const update = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
  };

  const handleFinish = async (e) => {
    e.preventDefault();
    setOnboardingData(formData);
    completeOnboarding();

    if (currentUser?.id) {
      try {
        await api.onboarding.save(formData);
      } catch (err) {
        console.warn('Could not sync onboarding to cloud:', err.message);
      }
    }

    try {
      confetti({
        particleCount: 90,
        spread: 65,
        origin: { y: 0.6 }
      });
    } catch (err) {}

    navigate('/dashboard');
  };

  const roundTripDistance = Number(formData.goingDistanceKm) + Number(formData.comingDistanceKm);

  return (
    <div
      style={{
        minHeight: 'calc(100vh - 12rem)',
        padding: '2.5rem 1.5rem',
        backgroundColor: 'var(--bg-page)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }}
    >
      <div className="card" style={{ maxWidth: '660px', width: '100%', padding: '2.25rem' }}>

        {/* Progress header */}
        <div style={{ marginBottom: '1.75rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.625rem' }}>
            <span style={{ fontSize: '0.8125rem', fontWeight: 700, color: 'var(--accent-primary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Step {step} of 5
            </span>
            <span style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>
              🇮🇳 Indian Student Lifestyle Audit
            </span>
          </div>

          <ProgressBar value={(step / 5) * 100} max={100} />
        </div>

        {/* STEP 1: COMMUTE */}
        {step === 1 && (
          <div className="animate-fade-in">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem' }}>
              <div style={{ padding: '0.625rem', backgroundColor: 'rgba(2, 132, 199, 0.12)', color: '#0284c7', borderRadius: 'var(--radius-sm)' }}>
                <Train size={22} />
              </div>
              <div>
                <h2 style={{ fontSize: '1.3rem', color: 'var(--text-primary)' }}>College Commute & Travel</h2>
                <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>How do you travel between home/hostel and college?</p>
              </div>
            </div>

            <label className="form-label" style={{ marginBottom: '0.5rem' }}>Select Main Travel Mode:</label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.625rem', marginBottom: '1.25rem' }}>
              {[
                { id: 'metro', label: 'Metro Rail (DMRC/Namma)', desc: '0.0125 kg CO₂/pax-km', icon: '🚇' },
                { id: 'bus_city', label: 'City Bus (DTC/BEST/BMTC)', desc: '0.0152 kg CO₂/pax-km (Govt Factor)', icon: '🚌' },
                { id: 'scooter_petrol', label: 'Petrol Scooter (Activa/Jupiter)', desc: '0.0368 kg CO₂/km (India GHG)', icon: '🛵' },
                { id: 'bike_100cc', label: 'Motorcycle (Splendor/Platina)', desc: '0.0358 kg CO₂/km (India GHG)', icon: '🏍️' },
                { id: 'auto_cng', label: 'Auto Rickshaw (CNG)', desc: '0.1077 kg CO₂/km (India GHG)', icon: '🛺' },
                { id: 'ev_scooter', label: 'Electric Scooter (Ather 450X / Ola S1)', desc: '0.012 kg CO₂/km (Low Carbon)', icon: '⚡' },
                { id: 'bicycle', label: 'Cycle / Walking', desc: '0.00 kg CO₂ (Cleanest)', icon: '🚲' },
                { id: 'car_hatchback_petrol', label: 'Car (Swift/i10/Santro)', desc: '0.127 kg CO₂/km (India GHG)', icon: '🚗' }
              ].map((item) => {
                const active = formData.commuteMode === item.id;
                return (
                  <button
                    type="button"
                    key={item.id}
                    onClick={() => update('commuteMode', item.id)}
                    style={{
                      padding: '0.75rem',
                      borderRadius: 'var(--radius-md)',
                      border: `2px solid ${active ? 'var(--accent-primary)' : 'var(--border-color)'}`,
                      backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-surface)',
                      textAlign: 'left',
                      cursor: 'pointer'
                    }}
                  >
                    <div style={{ fontSize: '1.15rem', marginBottom: '0.2rem' }}>{item.icon}</div>
                    <div style={{ fontWeight: 700, fontSize: '0.84rem', color: 'var(--text-primary)' }}>{item.label}</div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>{item.desc}</div>
                  </button>
                );
              })}
            </div>

            <div
              style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-color)',
                borderRadius: 'var(--radius-md)',
                padding: '1.15rem',
                marginBottom: '1rem'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.875rem', color: 'var(--text-primary)', fontWeight: 700, fontSize: '0.9rem' }}>
                <ArrowRightLeft size={16} color="var(--accent-primary)" /> Daily Commute Distances (Going & Coming)
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.25rem' }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>
                    <span>Going to College:</span>
                    <strong className="tabular-nums" style={{ color: 'var(--accent-primary)' }}>{formData.goingDistanceKm} km</strong>
                  </div>
                  <input
                    type="range"
                    min="0.5"
                    max="40"
                    step="0.5"
                    value={formData.goingDistanceKm}
                    onChange={(e) => update('goingDistanceKm', Number(e.target.value))}
                    style={{ width: '100%', accentColor: 'var(--accent-primary)' }}
                  />
                </div>

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>
                    <span>Coming Back:</span>
                    <strong className="tabular-nums" style={{ color: 'var(--accent-primary)' }}>{formData.comingDistanceKm} km</strong>
                  </div>
                  <input
                    type="range"
                    min="0.5"
                    max="40"
                    step="0.5"
                    value={formData.comingDistanceKm}
                    onChange={(e) => update('comingDistanceKm', Number(e.target.value))}
                    style={{ width: '100%', accentColor: 'var(--accent-primary)' }}
                  />
                </div>
              </div>

              <div className="tabular-nums" style={{ marginTop: '0.75rem', fontSize: '0.8125rem', color: 'var(--text-secondary)', display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--border-color)', paddingTop: '0.5rem' }}>
                <span>Total Round-Trip: <strong style={{ color: 'var(--text-primary)' }}>{roundTripDistance} km / day</strong></span>
                <span style={{ color: 'var(--accent-primary)', fontWeight: 600 }}>5 Days / Week</span>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
              <Info size={14} color="var(--accent-primary)" /> Emission factors sourced directly from Govt of India & India GHG Program (2015).
            </div>
          </div>
        )}

        {/* STEP 2: HOSTEL / PG / APARTMENT ELECTRICITY */}
        {step === 2 && (
          <div className="animate-fade-in">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem' }}>
              <div style={{ padding: '0.625rem', backgroundColor: 'rgba(245, 158, 11, 0.12)', color: '#f59e0b', borderRadius: 'var(--radius-sm)' }}>
                <Home size={22} />
              </div>
              <div>
                <h2 style={{ fontSize: '1.3rem', color: 'var(--text-primary)' }}>Hostel / PG & Electricity</h2>
                <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>Where do you stay during college semesters?</p>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1.25rem' }}>
              {[
                { id: 'hostel_room', title: 'College Hostel Room (Non-AC)', desc: 'Ceiling fan, LED tubelight, laptop charging (~65 kWh/mo)', kwh: 65 },
                { id: 'hostel_ac_room', title: 'Hostel Room with Air Conditioner', desc: 'Summer cooler / AC in peak months (~140 kWh/mo)', kwh: 140 },
                { id: 'pg_sharing', title: 'Shared PG (Paying Guest Flat)', desc: 'Fridge share, geyser, study room (~90 kWh/mo personal share)', kwh: 90 },
                { id: 'independent_flat', title: 'Rented 1BHK / 2BHK Apartment', desc: 'Kitchen appliances, induction, shared utilities (~180 kWh/mo)', kwh: 180 }
              ].map((h) => {
                const active = formData.housingType === h.id;
                return (
                  <div
                    key={h.id}
                    onClick={() => {
                      update('housingType', h.id);
                      update('electricityKwh', h.kwh);
                    }}
                    style={{
                      padding: '1rem',
                      borderRadius: 'var(--radius-md)',
                      border: `2px solid ${active ? 'var(--accent-primary)' : 'var(--border-color)'}`,
                      backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-surface)',
                      cursor: 'pointer'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{h.title}</div>
                      {active && <Check size={18} color="var(--accent-primary)" />}
                    </div>
                    <div style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>{h.desc}</div>
                  </div>
                );
              })}
            </div>

            <div className="form-group">
              <label className="form-label tabular-nums">Estimated Monthly Units (kWh): {formData.electricityKwh} units</label>
              <input
                type="range"
                min="30"
                max="250"
                value={formData.electricityKwh}
                onChange={(e) => update('electricityKwh', Number(e.target.value))}
                style={{ width: '100%', accentColor: 'var(--accent-primary)' }}
              />
              <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                Computed using Central Electricity Authority (CEA) BESCOM grid factor (0.708 kg CO₂/kWh).
              </span>
            </div>
          </div>
        )}

        {/* STEP 3: DESI FOOD & MESS HABITS */}
        {step === 3 && (
          <div className="animate-fade-in">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem' }}>
              <div style={{ padding: '0.625rem', backgroundColor: 'var(--accent-soft)', color: 'var(--accent-primary)', borderRadius: 'var(--radius-sm)' }}>
                <Utensils size={22} />
              </div>
              <div>
                <h2 style={{ fontSize: '1.3rem', color: 'var(--text-primary)' }}>Mess & Food Habits</h2>
                <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>What is your typical diet pattern at the hostel/canteen?</p>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {[
                { id: 'pure_veg', title: 'Traditional Indian Vegetarian Thali', factor: '1.7 kg CO₂e / day', desc: 'Roti, Dal, Seasonal Sabzi, Rice, Dahi/Paneer' },
                { id: 'jain_veg', title: 'Jain Vegetarian', factor: '1.5 kg CO₂e / day', desc: 'Plant crops, lentils, dairy without underground roots' },
                { id: 'vegan_indian', title: '100% Plant-Based Vegan', factor: '1.25 kg CO₂e / day', desc: 'No cow milk, dahi, or ghee (lowest emissions)' },
                { id: 'occasional_nonveg', title: 'Eggitarian / Weekend Non-Veg', factor: '2.8 kg CO₂e / day', desc: 'Eggs daily or chicken once/twice a week' },
                { id: 'regular_nonveg', title: 'Regular Non-Vegetarian', factor: '4.6 kg CO₂e / day', desc: 'Chicken/Mutton/Fish in most lunch & dinner meals' }
              ].map((f) => {
                const active = formData.dietType === f.id;
                return (
                  <div
                    key={f.id}
                    onClick={() => update('dietType', f.id)}
                    style={{
                      padding: '1rem',
                      borderRadius: 'var(--radius-md)',
                      border: `2px solid ${active ? 'var(--accent-primary)' : 'var(--border-color)'}`,
                      backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-surface)',
                      cursor: 'pointer'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{f.title}</div>
                      <span className="tabular-nums" style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--accent-primary)' }}>{f.factor}</span>
                    </div>
                    <div style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>{f.desc}</div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* STEP 4: SHOPPING & TEXTILES */}
        {step === 4 && (
          <div className="animate-fade-in">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem' }}>
              <div style={{ padding: '0.625rem', backgroundColor: 'rgba(139, 92, 246, 0.12)', color: '#8b5cf6', borderRadius: 'var(--radius-sm)' }}>
                <ShoppingBag size={22} />
              </div>
              <div>
                <h2 style={{ fontSize: '1.3rem', color: 'var(--text-primary)' }}>Clothing & Shopping</h2>
                <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>Wardrobe purchasing and thrift market habits</p>
              </div>
            </div>

            <div className="form-group" style={{ marginBottom: '1.25rem' }}>
              <label className="form-label">Average new garments purchased per month:</label>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                {[0, 1, 2, 4].map((num) => {
                  const active = formData.clothingItemsPerMonth === num;
                  return (
                    <button
                      key={num}
                      type="button"
                      onClick={() => update('clothingItemsPerMonth', num)}
                      style={{
                        flex: 1,
                        padding: '0.625rem',
                        borderRadius: 'var(--radius-sm)',
                        border: `1px solid ${active ? 'var(--accent-primary)' : 'var(--border-color)'}`,
                        backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-surface)',
                        color: active ? 'var(--accent-primary)' : 'var(--text-secondary)',
                        fontWeight: 700,
                        cursor: 'pointer'
                      }}
                    >
                      {num === 0 ? '0 (Flea/Thrift)' : `${num}`}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Thrifting & Local Flea Market Habits</label>
              <select
                value={formData.thriftingPref}
                onChange={(e) => update('thriftingPref', e.target.value)}
                className="form-select"
              >
                <option value="mostly_thrift">Frequently thrift / borrow / swap (Low Carbon)</option>
                <option value="occasional">Mix of local street shops and retail malls</option>
                <option value="mostly_new">Fast fashion brands (Zara, H&M, Myntra)</option>
              </select>
            </div>
          </div>
        )}

        {/* STEP 5: WASTE & KABADIWALA DIVERSION */}
        {step === 5 && (
          <div className="animate-fade-in">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem' }}>
              <div style={{ padding: '0.625rem', backgroundColor: 'rgba(239, 68, 68, 0.12)', color: '#ef4444', borderRadius: 'var(--radius-sm)' }}>
                <Trash2 size={22} />
              </div>
              <div>
                <h2 style={{ fontSize: '1.3rem', color: 'var(--text-primary)' }}>Waste & Raddi / Kabadiwala</h2>
                <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>Hostel waste disposal and scrap recycling</p>
              </div>
            </div>

            <div className="form-group" style={{ marginBottom: '1.25rem' }}>
              <label className="form-label">Weekly dustbin bag count produced:</label>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                {[1, 2, 3].map((bags) => {
                  const active = formData.wasteBagsPerWeek === bags;
                  return (
                    <button
                      key={bags}
                      type="button"
                      onClick={() => update('wasteBagsPerWeek', bags)}
                      style={{
                        flex: 1,
                        padding: '0.625rem',
                        borderRadius: 'var(--radius-sm)',
                        border: `1px solid ${active ? 'var(--accent-primary)' : 'var(--border-color)'}`,
                        backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-surface)',
                        color: active ? 'var(--accent-primary)' : 'var(--text-secondary)',
                        fontWeight: 700,
                        cursor: 'pointer'
                      }}
                    >
                      {bags} {bags === 1 ? 'bag' : 'bags'}
                    </button>
                  );
                })}
              </div>
            </div>

            <div
              style={{
                padding: '1.15rem',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border-color)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '1rem',
                backgroundColor: 'var(--bg-surface)'
              }}
            >
              <div>
                <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '0.9rem' }}>
                  Do you give paper, exam notes & plastic to the Kabadiwala / Raddi?
                </div>
                <div style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
                  Recycles virgin material and keeps landfill emissions down by 60%
                </div>
              </div>
              <input
                type="checkbox"
                checked={formData.recyclesRegularly}
                onChange={(e) => update('recyclesRegularly', e.target.checked)}
                style={{ width: '1.25rem', height: '1.25rem', accentColor: 'var(--accent-primary)', flexShrink: 0 }}
              />
            </div>
          </div>
        )}

        {/* Footer Navigation Buttons */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginTop: '2rem',
            paddingTop: '1.25rem',
            borderTop: '1px solid var(--border-color)'
          }}
        >
          {step > 1 ? (
            <button type="button" onClick={() => setStep(step - 1)} className="btn-secondary">
              <ArrowLeft size={16} /> Back
            </button>
          ) : <div />}

          {step < 5 ? (
            <button type="button" onClick={() => setStep(step + 1)} className="btn-primary">
              Next Step <ArrowRight size={16} />
            </button>
          ) : (
            <button type="button" onClick={handleFinish} className="btn-primary">
              <Sparkles size={16} /> Compute My Indian Student Footprint
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
