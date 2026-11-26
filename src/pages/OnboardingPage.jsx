import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Train,
  Bus,
  Bike,
  Car,
  Zap,
  Navigation,
  Home,
  Utensils,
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
import ProgressBar from '../components/ui/ProgressBar';

export default function OnboardingPage() {
  const { setOnboardingData } = useCarbon();
  const { currentUser, completeOnboarding } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [homeTotalKwh, setHomeTotalKwh] = useState(220);

  const [formData, setFormData] = useState({
    studentType: 'day_scholar',
    householdSize: 4,
    commuteMode: 'metro',
    goingDistanceKm: 12,
    comingDistanceKm: 12,
    commuteDaysPerWeek: 5,
    housingType: 'family_home',
    electricityKwh: 55,
    dietType: 'pure_veg'
  });

  const update = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
  };

  const handleStudentTypeChange = (type) => {
    if (type === 'day_scholar') {
      const share = Math.max(15, Math.round(homeTotalKwh / (formData.householdSize || 4)));
      setFormData((prev) => ({
        ...prev,
        studentType: 'day_scholar',
        housingType: 'family_home',
        electricityKwh: share,
        goingDistanceKm: prev.goingDistanceKm < 3 ? 12 : prev.goingDistanceKm,
        comingDistanceKm: prev.comingDistanceKm < 3 ? 12 : prev.comingDistanceKm
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        studentType: 'hostel_pg',
        housingType: 'hostel_room',
        electricityKwh: 65,
        goingDistanceKm: prev.goingDistanceKm > 8 ? 1.5 : prev.goingDistanceKm,
        comingDistanceKm: prev.comingDistanceKm > 8 ? 1.5 : prev.comingDistanceKm
      }));
    }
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
              Step {step} of 3
            </span>
            <span style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>
              Bengaluru Student Lifestyle Audit
            </span>
          </div>

          <ProgressBar value={(step / 3) * 100} max={100} />
        </div>

        {/* STEP 1: COMMUTE */}
        {step === 1 && (
          <div className="animate-fade-in">
            {/* Living Mode Selector: Day Scholar vs Hostelite / PG */}
            <div style={{ marginBottom: '1.25rem' }}>
              <label className="form-label" style={{ marginBottom: '0.5rem' }}>How do you attend college?</label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.625rem' }}>
                {[
                  { id: 'day_scholar', title: 'Day Scholar', desc: 'Commute daily from family home' },
                  { id: 'hostel_pg', title: 'Hostelite / PG', desc: 'Stay in campus hostel or nearby PG' }
                ].map((opt) => {
                  const active = formData.studentType === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleStudentTypeChange(opt.id)}
                      style={{
                        padding: '0.75rem 0.9rem',
                        borderRadius: 'var(--radius-md)',
                        border: `2px solid ${active ? 'var(--primary)' : 'var(--border-color)'}`,
                        backgroundColor: active ? 'var(--primary-light)' : 'var(--bg-surface)',
                        textAlign: 'left',
                        cursor: 'pointer'
                      }}
                    >
                      <div style={{ fontWeight: 700, fontSize: '0.9rem', color: active ? 'var(--primary)' : 'var(--text-primary)' }}>
                        {opt.title}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.15rem' }}>
                        {opt.desc}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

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
                { id: 'metro', label: 'Namma Metro', desc: '0.0125 kg CO₂/pax-km', Icon: Train, color: '#10B981', softBg: 'rgba(16, 185, 129, 0.16)', borderTint: 'rgba(16, 185, 129, 0.38)' },
                { id: 'bus_city', label: 'BMTC City Bus', desc: '0.0152 kg CO₂/pax-km (Govt Factor)', Icon: Bus, color: '#0EA5E9', softBg: 'rgba(14, 165, 233, 0.16)', borderTint: 'rgba(14, 165, 233, 0.38)' },
                { id: 'scooter_petrol', label: 'Petrol Scooter (Activa/Jupiter)', desc: '0.0368 kg CO₂/km (India GHG)', Icon: Bike, color: '#F59E0B', softBg: 'rgba(245, 158, 11, 0.16)', borderTint: 'rgba(245, 158, 11, 0.38)' },
                { id: 'bike_100cc', label: 'Motorcycle (Splendor/Platina)', desc: '0.0358 kg CO₂/km (India GHG)', Icon: Bike, color: '#F59E0B', softBg: 'rgba(245, 158, 11, 0.16)', borderTint: 'rgba(245, 158, 11, 0.38)' },
                { id: 'bike_bullet', label: 'Royal Enfield / Bullet 350cc', desc: '0.0597 kg CO₂/km (India GHG)', Icon: Bike, color: '#F97316', softBg: 'rgba(249, 115, 22, 0.16)', borderTint: 'rgba(249, 115, 22, 0.38)' },
                { id: 'auto_cng', label: 'Auto Rickshaw (CNG)', desc: '0.1077 kg CO₂/km (India GHG)', Icon: Navigation, color: '#8B5CF6', softBg: 'rgba(139, 92, 246, 0.16)', borderTint: 'rgba(139, 92, 246, 0.38)' },
                { id: 'ev_scooter', label: 'Electric Scooter (Ather 450X / Ola S1)', desc: '0.012 kg CO₂/km (Low Carbon)', Icon: Zap, color: '#10B981', softBg: 'rgba(16, 185, 129, 0.16)', borderTint: 'rgba(16, 185, 129, 0.38)' },
                { id: 'bicycle', label: 'Cycle / Walking', desc: '0.00 kg CO₂ (Cleanest)', Icon: Bike, color: '#22C55E', softBg: 'rgba(34, 197, 94, 0.16)', borderTint: 'rgba(34, 197, 94, 0.38)' },
                { id: 'car_hatchback_petrol', label: 'Car (Swift/i10/Santro)', desc: '0.127 kg CO₂/km (India GHG)', Icon: Car, color: '#EF4444', softBg: 'rgba(239, 68, 68, 0.16)', borderTint: 'rgba(239, 68, 68, 0.38)' }
              ].map((item) => {
                const active = formData.commuteMode === item.id;
                const ModeIcon = item.Icon;
                return (
                  <button
                    type="button"
                    key={item.id}
                    onClick={() => update('commuteMode', item.id)}
                    style={{
                      padding: '0.8rem',
                      borderRadius: 'var(--radius-md)',
                      border: `2px solid ${active ? item.color : 'var(--border-color)'}`,
                      backgroundColor: active ? item.softBg : 'var(--bg-surface)',
                      textAlign: 'left',
                      cursor: 'pointer',
                      transition: 'border-color 150ms ease, background-color 150ms ease'
                    }}
                  >
                    <div
                      style={{
                        width: '2.25rem',
                        height: '2.25rem',
                        borderRadius: 'var(--radius-sm)',
                        backgroundColor: active ? item.color : item.softBg,
                        color: active ? '#ffffff' : item.color,
                        border: `1px solid ${active ? item.color : item.borderTint}`,
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginBottom: '0.5rem'
                      }}
                    >
                      <ModeIcon size={18} strokeWidth={2.2} />
                    </div>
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

              <div className="tabular-nums" style={{ marginTop: '0.75rem', fontSize: '0.8125rem', color: 'var(--text-secondary)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--border-color)', paddingTop: '0.65rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                <span>Total Round-Trip: <strong style={{ color: 'var(--text-primary)' }}>{roundTripDistance} km / day</strong></span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <span>College days/week:</span>
                  {[5, 6].map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => update('commuteDaysPerWeek', d)}
                      style={{
                        padding: '0.2rem 0.55rem',
                        borderRadius: 'var(--radius-sm)',
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        border: `1px solid ${formData.commuteDaysPerWeek === d ? 'var(--primary)' : 'var(--border-color)'}`,
                        backgroundColor: formData.commuteDaysPerWeek === d ? 'var(--primary-light)' : 'var(--bg-card)',
                        color: formData.commuteDaysPerWeek === d ? 'var(--primary)' : 'var(--text-secondary)'
                      }}
                    >
                      {d} days
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
              <Info size={14} color="var(--accent-primary)" /> Emission factors sourced directly from Govt of India & India GHG Program (2015).
            </div>
          </div>
        )}

        {/* STEP 2: HOME / HOSTEL / PG ELECTRICITY */}
        {step === 2 && (
          <div className="animate-fade-in">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem' }}>
              <div style={{ padding: '0.625rem', backgroundColor: 'rgba(245, 158, 11, 0.12)', color: '#f59e0b', borderRadius: 'var(--radius-sm)' }}>
                <Home size={22} />
              </div>
              <div>
                <h2 style={{ fontSize: '1.3rem', color: 'var(--text-primary)' }}>
                  {formData.studentType === 'day_scholar' ? 'Home & BESCOM Electricity' : 'Hostel / PG & Electricity'}
                </h2>
                <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                  {formData.studentType === 'day_scholar'
                    ? 'Your personal share of your family home BESCOM bill.'
                    : 'Where do you stay during college semesters?'}
                </p>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1.25rem' }}>
              {(formData.studentType === 'day_scholar'
                ? [
                    { id: 'family_home', title: 'Family Home (BESCOM Grid)', desc: 'Standard Bengaluru home power split across family members', kwh: Math.max(15, Math.round(homeTotalKwh / (formData.householdSize || 4))) },
                    { id: 'family_home_solar', title: 'Family Home with Rooftop Solar', desc: 'Home powered partly/fully by rooftop solar or solar geyser (0.045 kg/kWh)', kwh: Math.max(15, Math.round(homeTotalKwh / (formData.householdSize || 4))) }
                  ]
                : [
                    { id: 'hostel_room', title: 'College Hostel Room (Non-AC)', desc: 'Ceiling fan, LED tubelight, laptop charging (~65 kWh/mo)', kwh: 65 },
                    { id: 'hostel_ac_room', title: 'Hostel Room with Air Conditioner', desc: 'Summer cooler / AC in peak months (~140 kWh/mo)', kwh: 140 },
                    { id: 'pg_sharing', title: 'Shared PG (Paying Guest Flat)', desc: 'Fridge share, geyser, study room (~90 kWh/mo personal share)', kwh: 90 },
                    { id: 'independent_flat', title: 'Rented 1BHK / 2BHK Apartment', desc: 'Kitchen appliances, induction, shared utilities (~180 kWh/mo)', kwh: 180 }
                  ]
              ).map((h) => {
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

            {formData.studentType === 'day_scholar' && (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: '0.75rem',
                  padding: '0.9rem',
                  borderRadius: 'var(--radius-md)',
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-color)',
                  marginBottom: '1rem'
                }}
              >
                <div>
                  <label className="form-label" style={{ fontSize: '0.78rem' }}>Total Home Bill (kWh/mo)</label>
                  <input
                    type="number"
                    min="40"
                    max="1500"
                    value={homeTotalKwh}
                    onChange={(e) => {
                      const total = Math.max(40, Number(e.target.value) || 40);
                      setHomeTotalKwh(total);
                      update('electricityKwh', Math.max(15, Math.round(total / (formData.householdSize || 4))));
                    }}
                    className="form-input"
                  />
                </div>
                <div>
                  <label className="form-label" style={{ fontSize: '0.78rem' }}>People at Home</label>
                  <input
                    type="number"
                    min="1"
                    max="15"
                    value={formData.householdSize}
                    onChange={(e) => {
                      const members = Math.max(1, Math.min(15, Number(e.target.value) || 1));
                      update('householdSize', members);
                      update('electricityKwh', Math.max(15, Math.round(homeTotalKwh / members)));
                    }}
                    className="form-input"
                  />
                </div>
              </div>
            )}

            <div className="form-group">
              <label className="form-label tabular-nums">
                {formData.studentType === 'day_scholar'
                  ? `Your Personal Share (kWh/mo): ${formData.electricityKwh} units`
                  : `Estimated Monthly Units (kWh): ${formData.electricityKwh} units`}
              </label>
              <input
                type="range"
                min="15"
                max="250"
                value={formData.electricityKwh}
                onChange={(e) => update('electricityKwh', Number(e.target.value))}
                style={{ width: '100%', accentColor: 'var(--accent-primary)' }}
              />
              <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                {formData.housingType === 'family_home_solar'
                  ? 'Computed using Karnataka Rooftop Solar lifecycle factor (0.045 kg CO₂/kWh).'
                  : 'Computed using Central Electricity Authority (CEA) BESCOM grid factor (0.708 kg CO₂/kWh).'}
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
                <h2 style={{ fontSize: '1.3rem', color: 'var(--text-primary)' }}>
                  {formData.studentType === 'day_scholar' ? 'Home & Canteen Meals' : 'Mess & Food Habits'}
                </h2>
                <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                  {formData.studentType === 'day_scholar'
                    ? 'What is your typical diet pattern across home tiffin and college canteen?'
                    : 'What is your typical diet pattern at the hostel/canteen?'}
                </p>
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

          {step < 3 ? (
            <button type="button" onClick={() => setStep(step + 1)} className="btn-primary">
              Next Step <ArrowRight size={16} />
            </button>
          ) : (
            <button type="button" onClick={handleFinish} className="btn-primary">
              <Sparkles size={16} /> Compute My Student Footprint
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
