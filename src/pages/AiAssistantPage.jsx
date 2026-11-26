/**
 * ============================================================================
 * FILE: src/pages/AIAssistantPage.jsx
 * MODULE: Persistent AI Sustainability Coach & Action Plan Page
 * ============================================================================
 *
 * DESCRIPTION:
 *   Interactive sustainability advisor backed by Supabase PostgreSQL
 *   recommendations (`recommendations` table) and live student SQL telemetry.
 *   Students can chat with the EcoSphere AI Coach, adopt recommendations into
 *   active Sustainability Goals, or dismiss suggestions.
 *
 * WHAT IS INSIDE THIS FILE:
 *   - Compact SectionHeader
 *   - Theme-aware chat interface connected to POST /api/v1/recommendations/chat
 *   - Persistent BMSCE Action Plan cards with Adopt-as-Goal & Dismiss actions
 * ============================================================================
 */

import React, { useState } from 'react';
import {
  Sparkles,
  Send,
  Bot,
  ShieldCheck,
  Leaf,
  Clock,
  CheckCircle2,
  X
} from 'lucide-react';
import { useCarbon } from '../context/CarbonContext';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { generateSmartRecommendations, answerStudentQuestion } from '../services/aiAssistantService';
import SectionHeader from '../components/ui/SectionHeader';
import StatusBadge from '../components/ui/StatusBadge';

const CATEGORY_VARIANT = {
  food: 'emerald',
  transport: 'blue',
  energy: 'amber',
  shopping: 'purple',
  waste: 'rose'
};

export default function AiAssistantPage() {
  // ============================================================================
  // HOOKS: AUTHENTICATION & PERSISTENT CARBON CONTEXT
  // ============================================================================
  const { currentUser } = useAuth();
  const {
    baseline,
    activities,
    recommendations: cloudRecs,
    recommendationsMeta,
    adoptRecommendation,
    dismissRecommendation,
    dbConnected
  } = useCarbon();

  const localFallback = generateSmartRecommendations(baseline, activities);
  const activeCloudRecs = (cloudRecs || []).filter((r) => r.status !== 'dismissed');
  const recommendations = activeCloudRecs.length > 0 ? activeCloudRecs : localFallback.recommendations;
  const highestCategory = recommendationsMeta?.highestCategory || localFallback.highestCategory;

  const [messages, setMessages] = useState([
    {
      sender: 'bot',
      text: `Namaskara ${currentUser?.name?.split(' ')[0] || 'Student'}! I'm your EcoSphere AI Sustainability Coach for BMSCE (Basavanagudi, Bengaluru). I've analyzed your academic year profile (${baseline.total.toLocaleString()} kg CO₂e). In the South Bengaluru college context, your largest impact area is ${highestCategory.toUpperCase()} (~${baseline.breakdown[highestCategory]} kg). How can I help you optimize your Namma Metro Green Line commute, hostel geyser power, or canteen diet today?`,
      tags: ['BMSCE Bengaluru', 'Namma Metro', 'BESCOM Grid']
    }
  ]);

  const [inputQuery, setInputQuery] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [aiEngineStatus, setAiEngineStatus] = useState('ready');

  // ============================================================================
  // EVENT HANDLER: SEND QUERY TO LIVE TELEMETRY COACH (WITH LOCAL FALLBACK)
  // ============================================================================
  const handleSend = async (textToSend) => {
    const query = textToSend || inputQuery;
    if (!query.trim()) return;

    const userMsg = { sender: 'user', text: query };
    setMessages((prev) => [...prev, userMsg]);
    setInputQuery('');
    setIsTyping(true);

    if (currentUser?.id) {
      try {
        const res = await api.recommendations.askCoach(query);
        if (res?.success && res.data) {
          setAiEngineStatus(res.data.source || 'gemini');
          setMessages((prev) => [
            ...prev,
            {
              sender: 'bot',
              text: res.data.answer,
              savings: res.data.estimatedSavings,
              tags: res.data.tags,
              source: res.data.source,
              model: res.data.model
            }
          ]);
          setIsTyping(false);
          return;
        }
      } catch (err) {
        console.warn('AI Coach falling back to local engine:', err.message);
      }
    }

    setAiEngineStatus('fallback');
    setTimeout(() => {
      const response = answerStudentQuestion(query, baseline);
      setMessages((prev) => [
        ...prev,
        {
          sender: 'bot',
          text: response.answer,
          savings: response.estimatedSavings,
          tags: response.tags
        }
      ]);
      setIsTyping(false);
    }, 350);
  };

  const samplePrompts = [
    'How can a Day Scholar cut daily Bengaluru commute CO₂ with Namma Metro or BMTC?',
    'What are the best home and hostel electricity saving tips for Bengaluru weather?',
    'Why is a home-cooked South Indian meal (Idli/Dosa/Rice) low in carbon?',
    'How much CO₂ do I save by switching from a petrol scooter to Namma Metro?'
  ];

  return (
    <div className="container" style={{ paddingTop: '1.5rem', paddingBottom: '4rem' }}>

      {/* Header */}
      <SectionHeader
        compact
        eyebrow="Bengaluru Student Eco Advisor"
        title="AI Sustainability Assistant"
        subtitle="Practical, Bengaluru-specific ways for Day Scholars and Hostelites to cut emissions."
      />

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))',
          gap: '1.5rem',
          alignItems: 'start'
        }}
      >

        {/* CHAT INTERACTION COLUMN */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', height: '620px', padding: 0, overflow: 'hidden' }}>

          {/* Chat Header */}
          <div
            style={{
              padding: '0.875rem 1.25rem',
              borderBottom: '1px solid var(--border-color)',
              backgroundColor: 'var(--bg-surface)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.75rem'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <div
                style={{
                  width: '2.25rem',
                  height: '2.25rem',
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: 'var(--accent-soft)',
                  color: 'var(--accent-primary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <Bot size={20} />
              </div>
              <div>
                <div style={{ fontSize: '0.9375rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                  EcoSphere AI Coach
                </div>
                <div style={{ fontSize: '0.75rem', color: 'var(--accent-primary)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: 'var(--accent-primary)' }} />
                  Connected to {currentUser?.name || 'Student'}&apos;s Profile
                </div>
              </div>
            </div>

            <StatusBadge variant={aiEngineStatus === 'fallback' ? 'amber' : 'emerald'}>
              {aiEngineStatus === 'gemini'
                ? 'Powered by Gemini AI'
                : aiEngineStatus === 'fallback'
                  ? 'Offline Coach'
                  : 'Gemini AI Ready'}
            </StatusBadge>
          </div>

          {/* Messages Area */}
          <div
            style={{
              flex: 1,
              overflowY: 'auto',
              padding: '1.25rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '1rem'
            }}
          >
            {messages.map((m, idx) => (
              <div
                key={idx}
                style={{
                  display: 'flex',
                  gap: '0.625rem',
                  alignSelf: m.sender === 'user' ? 'flex-end' : 'flex-start',
                  maxWidth: '85%'
                }}
              >
                {m.sender === 'bot' && (
                  <div
                    style={{
                      width: '2rem',
                      height: '2rem',
                      borderRadius: '50%',
                      backgroundColor: 'var(--accent-soft)',
                      color: 'var(--accent-primary)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      marginTop: '2px'
                    }}
                  >
                    <Bot size={15} />
                  </div>
                )}

                <div
                  style={{
                    padding: '0.875rem 1rem',
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: m.sender === 'user' ? 'var(--accent-primary)' : 'var(--bg-surface)',
                    color: m.sender === 'user' ? '#ffffff' : 'var(--text-primary)',
                    border: m.sender === 'user' ? 'none' : '1px solid var(--border-color)',
                    fontSize: '0.875rem',
                    lineHeight: 1.55,
                    whiteSpace: 'pre-line'
                  }}
                >
                  {m.text}

                  {m.savings && (
                    <div
                      style={{
                        marginTop: '0.75rem',
                        padding: '0.5rem 0.75rem',
                        backgroundColor: m.sender === 'user' ? 'rgba(255,255,255,0.18)' : 'var(--accent-soft)',
                        borderRadius: 'var(--radius-sm)',
                        color: m.sender === 'user' ? '#ffffff' : 'var(--accent-primary)',
                        fontWeight: 700,
                        fontSize: '0.8125rem',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.35rem'
                      }}
                    >
                      <Leaf size={14} /> Estimated Savings: {m.savings}
                    </div>
                  )}

                  {m.tags && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.375rem', marginTop: '0.5rem' }}>
                      {m.tags.map((t, tidx) => (
                        <span
                          key={tidx}
                          style={{
                            fontSize: '0.7rem',
                            padding: '0.125rem 0.4rem',
                            borderRadius: '4px',
                            backgroundColor: m.sender === 'user' ? 'rgba(255,255,255,0.2)' : 'var(--bg-card)',
                            border: m.sender === 'user' ? 'none' : '1px solid var(--border-color)',
                            color: m.sender === 'user' ? '#ffffff' : 'var(--text-secondary)'
                          }}
                        >
                          #{t}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {isTyping && (
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginLeft: '2.625rem' }}>
                <StatusBadge variant="emerald">Analyzing Namma Metro & BESCOM factors...</StatusBadge>
              </div>
            )}
          </div>

          {/* Quick Prompts */}
          <div
            style={{
              padding: '0.5rem 1rem',
              borderTop: '1px solid var(--border-color)',
              backgroundColor: 'var(--bg-surface)',
              display: 'flex',
              gap: '0.5rem',
              overflowX: 'auto'
            }}
          >
            {samplePrompts.slice(0, 2).map((p, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleSend(p)}
                style={{
                  fontSize: '0.75rem',
                  whiteSpace: 'nowrap',
                  padding: '0.35rem 0.75rem',
                  backgroundColor: 'var(--bg-card)',
                  color: 'var(--text-secondary)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '9999px',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                {p}
              </button>
            ))}
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            style={{
              padding: '0.875rem 1rem',
              borderTop: '1px solid var(--border-color)',
              backgroundColor: 'var(--bg-card)',
              display: 'flex',
              gap: '0.625rem'
            }}
          >
            <input
              type="text"
              placeholder="Ask about Namma Metro Green Line, hostel power, or canteen..."
              value={inputQuery}
              onChange={(e) => setInputQuery(e.target.value)}
              className="form-input"
              style={{ flex: 1 }}
            />
            <button type="submit" className="btn-primary" style={{ padding: '0.625rem 1.125rem' }}>
              <Send size={16} />
            </button>
          </form>
        </div>

        {/* ===================================================================== */}
        {/* UI SECTION 2: PERSISTENT BMSCE ACTION PLAN                            */}
        {/* ===================================================================== */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', gap: '0.75rem' }}>
            <div>
              <h2 style={{ fontSize: '1.15rem', color: 'var(--text-primary)', marginBottom: '0.15rem' }}>
                Action Plan
              </h2>
              <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>
                {dbConnected ? 'Saved to your account based on your logged activities' : 'Tailored for Bengaluru student routines'}
              </p>
            </div>
            <StatusBadge variant="emerald">{recommendations.length} Action Items</StatusBadge>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {recommendations.map((rec) => (
              <div key={rec.id} className="card" style={{ padding: '1.25rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem', gap: '0.5rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                    <StatusBadge variant={CATEGORY_VARIANT[rec.category] || 'neutral'}>
                      {rec.category}
                    </StatusBadge>
                    {rec.status === 'adopted' && (
                      <StatusBadge variant="emerald">Adopted as Goal ✓</StatusBadge>
                    )}
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem', fontSize: '0.75rem', color: 'var(--text-secondary)', alignItems: 'center' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                      <Clock size={12} /> {rec.difficulty}
                    </span>
                    <span style={{ color: 'var(--accent-primary)', fontWeight: 600 }}>{rec.costSavings}</span>
                  </div>
                </div>

                <h3 style={{ fontSize: '1rem', color: 'var(--text-primary)', marginBottom: '0.35rem' }}>
                  {rec.title}
                </h3>

                <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: '0.875rem' }}>
                  {rec.summary}
                </p>

                <div
                  style={{
                    padding: '0.6rem 0.875rem',
                    backgroundColor: 'var(--accent-soft)',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--border-color)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    fontSize: '0.8125rem',
                    marginBottom: rec.status !== 'adopted' ? '0.75rem' : 0
                  }}
                >
                  <span className="tabular-nums" style={{ fontWeight: 700, color: 'var(--accent-primary)' }}>
                    Avoids ~{rec.impactKg} kg CO₂ / yr
                  </span>
                  <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
                    Ref: {rec.sourceRef}
                  </span>
                </div>

                {rec.status !== 'adopted' && (
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                    <button
                      type="button"
                      onClick={() => dismissRecommendation(rec.id)}
                      className="btn-secondary"
                      style={{ fontSize: '0.75rem', padding: '0.375rem 0.7rem' }}
                    >
                      <X size={13} /> Dismiss
                    </button>
                    <button
                      type="button"
                      onClick={() => adoptRecommendation(rec)}
                      className="btn-primary"
                      style={{ fontSize: '0.75rem', padding: '0.375rem 0.75rem' }}
                    >
                      <CheckCircle2 size={13} /> Adopt as Goal
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '1.25rem', fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>
            <ShieldCheck size={16} color="var(--accent-primary)" />
            <span>All AI prompts are processed securely with zero student PII exposed.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
