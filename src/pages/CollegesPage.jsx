import React, { useState } from 'react';
import { GraduationCap, Train, Bus, CheckCircle2, MapPin, Leaf, Sparkles } from 'lucide-react';
import { BENGALURU_COLLEGES } from '../data/bengaluruColleges';
import { useAuth } from '../context/AuthContext';
import SectionHeader from '../components/ui/SectionHeader';
import StatusBadge from '../components/ui/StatusBadge';

export default function CollegesPage() {
  const { currentUser, updateCollege } = useAuth();
  const [selectedNotice, setSelectedNotice] = useState('');

  const activeUniversity = currentUser?.university || BENGALURU_COLLEGES[0].name;

  const handleSelectCampus = (collegeName) => {
    updateCollege(collegeName);
    setSelectedNotice(`Active campus updated to ${collegeName}`);
    setTimeout(() => setSelectedNotice(''), 3000);
  };

  return (
    <div className="container animate-fade-in" style={{ paddingTop: '2rem', paddingBottom: '4rem' }}>
      <SectionHeader
        eyebrow="Made by Students • For Bengaluru Campuses"
        title="Bengaluru Top 5 Colleges"
        subtitle="Pick your campus to tailor Namma Metro, BMTC bus & student carbon benchmarks. Any student account can join and switch campuses anytime."
        actions={
          <StatusBadge variant="emerald">
            <GraduationCap size={14} /> Bengaluru Student Network
          </StatusBadge>
        }
      />

      {selectedNotice && (
        <div
          role="status"
          style={{
            marginBottom: '1.25rem',
            padding: '0.85rem 1rem',
            borderRadius: 'var(--radius-md)',
            backgroundColor: 'var(--primary-light)',
            border: '1px solid var(--primary-border)',
            color: 'var(--primary)',
            fontSize: '0.875rem',
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem'
          }}
        >
          <CheckCircle2 size={16} />
          {selectedNotice}
        </div>
      )}

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 330px), 1fr))',
          gap: '1.25rem'
        }}
      >
        {BENGALURU_COLLEGES.map((college) => {
          const isCurrent =
            activeUniversity.toLowerCase().includes(college.shortName.toLowerCase()) ||
            activeUniversity.toLowerCase().includes(college.name.toLowerCase());

          return (
            <div
              key={college.id}
              className={isCurrent ? 'card-featured' : 'card'}
              style={{
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '1rem'
              }}
            >
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
                  <StatusBadge variant={isCurrent ? 'emerald' : 'blue'}>
                    #{college.rank} • {college.shortName}
                  </StatusBadge>
                  <span className="tabular-nums" style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--accent-primary)', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                    <Leaf size={13} /> Eco Score {college.greenScore}/100
                  </span>
                </div>

                <h2 style={{ fontSize: '1.1rem', color: 'var(--text-primary)', marginBottom: '0.35rem', lineHeight: 1.3 }}>
                  {college.name}
                </h2>

                <div style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.35rem', marginBottom: '0.9rem' }}>
                  <MapPin size={14} color="var(--accent-primary)" />
                  {college.area}
                </div>

                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.45rem',
                    padding: '0.75rem',
                    borderRadius: 'var(--radius-sm)',
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-color)',
                    marginBottom: '0.875rem',
                    fontSize: '0.8rem'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', color: 'var(--text-primary)' }}>
                    <Train size={14} color="var(--transport-color)" />
                    <span>
                      <strong>{college.metroLine}:</strong> {college.nearestMetro}
                    </span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', color: 'var(--text-secondary)' }}>
                    <Bus size={14} color="var(--energy-color)" />
                    <span>{college.bmtcHub}</span>
                  </div>
                </div>

                <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                  {college.highlights.map((item) => (
                    <li
                      key={item}
                      style={{
                        fontSize: '0.8rem',
                        color: 'var(--text-secondary)',
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: '0.4rem'
                      }}
                    >
                      <Sparkles size={13} color="var(--accent-primary)" style={{ marginTop: '0.2rem', flexShrink: 0 }} />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div
                style={{
                  paddingTop: '0.875rem',
                  borderTop: '1px solid var(--border-color)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '0.75rem'
                }}
              >
                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                  Avg Benchmark:{' '}
                  <strong className="tabular-nums" style={{ color: 'var(--text-primary)' }}>
                    {college.studentAvgKg.toLocaleString()} kg/yr
                  </strong>
                </div>

                {currentUser ? (
                  <button
                    type="button"
                    onClick={() => handleSelectCampus(college.name)}
                    className={isCurrent ? 'btn-soft' : 'btn-primary'}
                    style={{ padding: '0.45rem 0.85rem', fontSize: '0.8rem' }}
                    disabled={isCurrent}
                  >
                    {isCurrent ? (
                      <>
                        <CheckCircle2 size={14} /> My Campus
                      </>
                    ) : (
                      'Select Campus'
                    )}
                  </button>
                ) : (
                  <StatusBadge variant="neutral">Sign in to select</StatusBadge>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
