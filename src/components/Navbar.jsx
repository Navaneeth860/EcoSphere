/**
 * ============================================================================
 * FILE: src/components/Navbar.jsx
 * MODULE: Theme-Aware Top Navigation Bar with Light/Dark Toggle
 * ============================================================================
 */

import React, { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import {
  Globe2,
  LayoutDashboard,
  Activity,
  Sliders,
  Sparkles,
  Target,
  GraduationCap,
  LogOut,
  Menu,
  X,
  Sun,
  Moon,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import DatabaseLiveModal from "./DatabaseLiveModal";

export default function Navbar() {
  const { currentUser, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [dbModalOpen, setDbModalOpen] = useState(false);
  const [systemStatus, setSystemStatus] = useState({
    dbConnected: false,
    geminiConnected: false,
    dbDetail: "Checking database...",
    geminiDetail: "Checking Gemini AI...",
    backendOnline: false,
  });

  useEffect(() => {
    let active = true;
    const fetchHealth = async () => {
      try {
        const res = await fetch("http://localhost:5000/api/health");
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (!active) return;
        const dbOk = Boolean(data?.database?.connected);
        const aiOk = Boolean(data?.gemini?.connected);
        setSystemStatus({
          backendOnline: true,
          dbConnected: dbOk,
          geminiConnected: aiOk,
          dbDetail: dbOk
            ? `Supabase PostgreSQL connected (${data.database.latencyMs ?? 0}ms)`
            : `Database offline: ${data?.database?.error || "unreachable"}`,
          geminiDetail: aiOk
            ? `Gemini AI connected (${data?.gemini?.model || "active"})`
            : `Gemini AI offline: ${data?.gemini?.reason || "not configured"}`,
        });
      } catch {
        if (!active) return;
        setSystemStatus({
          backendOnline: false,
          dbConnected: false,
          geminiConnected: false,
          dbDetail: "Backend API unreachable",
          geminiDetail: "Backend API unreachable",
        });
      }
    };

    fetchHealth();
    const interval = setInterval(fetchHealth, 30000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const navLinks = [
    {
      name: "Dashboard",
      path: "/dashboard",
      icon: LayoutDashboard,
      protected: true,
    },
    {
      name: "Activities",
      path: "/activities",
      icon: Activity,
      protected: true,
    },
    {
      name: "Simulator",
      path: "/simulator",
      icon: Sliders,
      protected: true,
    },
    {
      name: "AI Coach",
      path: "/ai-assistant",
      icon: Sparkles,
      protected: true,
    },
    { name: "Goals", path: "/goals", icon: Target, protected: true },
    {
      name: "Colleges",
      path: "/colleges",
      icon: GraduationCap,
      isPublic: true,
    },
  ];

  const visibleLinks = navLinks.filter((item) => {
    if (item.isPublic) return true;
    return Boolean(currentUser);
  });

  return (
    <nav
      style={{
        backgroundColor: "var(--bg-nav)",
        backdropFilter: "blur(10px)",
        borderBottom: "1px solid var(--border-color)",
        position: "sticky",
        top: 0,
        zIndex: 50,
        transition: "background-color 0.2s ease, border-color 0.2s ease",
      }}
    >
      <div
        className='container'
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          height: "4rem",
          gap: "0.75rem",
        }}
      >
        {/* Brand Logo */}
        <Link
          to='/'
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.625rem",
            textDecoration: "none",
            flexShrink: 0,
          }}
        >
          <div
            style={{
              width: "2.25rem",
              height: "2.25rem",
              borderRadius: "0.625rem",
              backgroundColor: "var(--primary-light)",
              color: "var(--primary)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              border: "1px solid var(--primary-border)",
            }}
          >
            <Globe2 size={20} strokeWidth={2.2} />
          </div>
          <div>
            <span
              style={{
                fontSize: "1.15rem",
                fontWeight: 800,
                color: "var(--text-primary)",
                letterSpacing: "-0.02em",
              }}
            >
              Eco<span style={{ color: "var(--primary)" }}>Sphere</span>
            </span>
            <span
              style={{
                display: "block",
                fontSize: "0.6rem",
                fontWeight: 700,
                color: "var(--primary)",
                letterSpacing: "0.05em",
                textTransform: "uppercase",
                marginTop: "-2px",
              }}
            >
              India Student Climate Hub
            </span>
          </div>
        </Link>

        {/* Desktop Links */}
        <div
          style={{ display: "none", alignItems: "center", gap: "0.15rem" }}
          className='desktop-nav'
        >
          {visibleLinks.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                aria-current={isActive ? "page" : undefined}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.35rem",
                  padding: "0.38rem 0.58rem",
                  borderRadius: "var(--radius-sm)",
                  fontSize: "0.8rem",
                  fontWeight: 600,
                  color: isActive ? "var(--primary)" : "var(--text-secondary)",
                  backgroundColor:
                    isActive ? "var(--primary-light)" : "transparent",
                  border:
                    isActive ?
                      "1px solid var(--primary-border)"
                    : "1px solid transparent",
                  transition: "all 0.15s ease",
                  whiteSpace: "nowrap",
                }}
              >
                <Icon
                  size={14}
                  color={isActive ? "var(--primary)" : "var(--text-secondary)"}
                />
                {item.name}
              </Link>
            );
          })}
        </div>

        {/* User / Auth & Theme Controls */}
        <div
          style={{ display: "none", alignItems: "center", gap: "0.625rem" }}
          className='desktop-auth'
        >
          {/* Theme Toggle */}
          <button
            type='button'
            onClick={(e) => toggleTheme(e)}
            className='icon-btn theme-toggle-btn'
            aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
            aria-pressed={isDark}
            title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
          >
            <span className='theme-icon-stack' aria-hidden='true'>
              <span
                className={`theme-icon-sun ${isDark ? "is-active" : "is-inactive"}`}
              >
                <Sun size={17} />
              </span>
              <span
                className={`theme-icon-moon ${!isDark ? "is-active" : "is-inactive"}`}
              >
                <Moon size={17} />
              </span>
            </span>
          </button>

          {/* Live Database & Gemini AI Status Pills (Horizontal Compact) */}
          <div style={{ display: "flex", flexDirection: "row", alignItems: "center", gap: "0.3rem", flexShrink: 0 }}>
            <button
              type='button'
              onClick={() => setDbModalOpen(true)}
              title={systemStatus.dbDetail}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.32rem",
                padding: "0.28rem 0.52rem",
                borderRadius: "9999px",
                backgroundColor: systemStatus.dbConnected
                  ? "var(--primary-light)"
                  : "var(--badge-rose-bg)",
                border: `1px solid ${
                  systemStatus.dbConnected
                    ? "var(--primary-border)"
                    : "rgba(239, 68, 68, 0.35)"
                }`,
                color: systemStatus.dbConnected
                  ? "var(--primary)"
                  : "var(--badge-rose-fg)",
                fontSize: "0.7rem",
                fontWeight: 700,
                cursor: "pointer",
                whiteSpace: "nowrap",
              }}
            >
              <span
                className={`status-dot ${
                  systemStatus.dbConnected ? "status-dot--live" : "status-dot--off"
                }`}
              />
              {systemStatus.dbConnected ? "DB" : "DB Off"}
            </button>

            <Link
              to='/ai-assistant'
              title={systemStatus.geminiDetail}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.32rem",
                padding: "0.28rem 0.52rem",
                borderRadius: "9999px",
                backgroundColor: systemStatus.geminiConnected
                  ? "var(--primary-light)"
                  : "var(--badge-rose-bg)",
                border: `1px solid ${
                  systemStatus.geminiConnected
                    ? "var(--primary-border)"
                    : "rgba(239, 68, 68, 0.35)"
                }`,
                color: systemStatus.geminiConnected
                  ? "var(--primary)"
                  : "var(--badge-rose-fg)",
                fontSize: "0.7rem",
                fontWeight: 700,
                whiteSpace: "nowrap",
              }}
            >
              <span
                className={`status-dot ${
                  systemStatus.geminiConnected
                    ? "status-dot--live"
                    : "status-dot--off"
                }`}
              />
              {systemStatus.geminiConnected ? "AI" : "AI Off"}
            </Link>
          </div>

          {currentUser ?
            <div
              style={{ display: "flex", alignItems: "center", gap: "0.625rem" }}
            >
              <div
                style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}
              >
                <img
                  src={currentUser.avatarUrl}
                  alt={currentUser.name}
                  style={{
                    width: "2rem",
                    height: "2rem",
                    borderRadius: "9999px",
                    objectFit: "cover",
                    border: "2px solid var(--primary-border)",
                  }}
                />
                <div style={{ textAlign: "left" }}>
                  <div
                    style={{
                      fontSize: "0.8125rem",
                      fontWeight: 700,
                      color: "var(--text-primary)",
                      lineHeight: 1.2,
                    }}
                  >
                    {currentUser.name}
                  </div>
                  <div
                    style={{
                      fontSize: "0.7rem",
                      color: "var(--text-secondary)",
                      maxWidth: "150px",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                    title={currentUser.university || "Bengaluru Student"}
                  >
                    {currentUser.university || "Bengaluru Student"}
                  </div>
                </div>
              </div>
              <button
                onClick={handleLogout}
                className='icon-btn'
                title='Log Out'
                aria-label='Log Out'
              >
                <LogOut size={16} />
              </button>
            </div>
          : <div
              style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}
            >
              <Link
                to='/login'
                className='btn-secondary'
                style={{ padding: "0.45rem 0.9rem", fontSize: "0.84rem" }}
              >
                Log In
              </Link>
              <Link
                to='/register'
                className='btn-primary'
                style={{ padding: "0.45rem 1rem", fontSize: "0.84rem" }}
              >
                Get Started
              </Link>
            </div>
          }
        </div>

        {/* Mobile Controls (Theme + Menu) */}
        <div
          style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}
          className='mobile-toggle'
        >
          <button
            type='button'
            onClick={(e) => toggleTheme(e)}
            className='icon-btn theme-toggle-btn'
            aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
            aria-pressed={isDark}
          >
            <span className='theme-icon-stack' aria-hidden='true'>
              <span
                className={`theme-icon-sun ${isDark ? "is-active" : "is-inactive"}`}
              >
                <Sun size={17} />
              </span>
              <span
                className={`theme-icon-moon ${!isDark ? "is-active" : "is-inactive"}`}
              >
                <Moon size={17} />
              </span>
            </span>
          </button>
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className='icon-btn'
            aria-label='Toggle menu'
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ?
              <X size={20} />
            : <Menu size={20} />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown */}
      {mobileMenuOpen && (
        <div
          style={{
            backgroundColor: "var(--bg-card)",
            borderBottom: "1px solid var(--border-color)",
            padding: "1rem 1.25rem",
            display: "flex",
            flexDirection: "column",
            gap: "0.5rem",
          }}
        >
          {currentUser ?
            <>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.75rem",
                  paddingBottom: "0.75rem",
                  borderBottom: "1px solid var(--border-color)",
                }}
              >
                <img
                  src={currentUser.avatarUrl}
                  alt={currentUser.name}
                  style={{
                    width: "2.25rem",
                    height: "2.25rem",
                    borderRadius: "9999px",
                    objectFit: "cover",
                  }}
                />
                <div>
                  <div
                    style={{ fontWeight: 700, color: "var(--text-primary)" }}
                  >
                    {currentUser.name}
                  </div>
                  <div
                    style={{
                      fontSize: "0.75rem",
                      color: "var(--text-secondary)",
                    }}
                  >
                    {currentUser.email}
                  </div>
                </div>
              </div>
              {visibleLinks.map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setMobileMenuOpen(false)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.75rem",
                    padding: "0.5rem 0.5rem",
                    borderRadius: "var(--radius-sm)",
                    fontWeight: 600,
                    backgroundColor:
                      location.pathname === item.path ?
                        "var(--primary-light)"
                      : "transparent",
                    color:
                      location.pathname === item.path ?
                        "var(--primary)"
                      : "var(--text-primary)",
                  }}
                >
                  <item.icon size={17} />
                  {item.name}
                </Link>
              ))}
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  handleLogout();
                }}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.75rem",
                  padding: "0.5rem",
                  color: "var(--waste-color)",
                  fontWeight: 600,
                  marginTop: "0.25rem",
                }}
              >
                <LogOut size={17} />
                Sign Out
              </button>
            </>
          : <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "0.75rem",
                paddingTop: "0.5rem",
              }}
            >
              <Link
                to='/login'
                onClick={() => setMobileMenuOpen(false)}
                className='btn-secondary'
              >
                Log In
              </Link>
              <Link
                to='/register'
                onClick={() => setMobileMenuOpen(false)}
                className='btn-primary'
              >
                Create Student Account
              </Link>
            </div>
          }

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.5rem", marginTop: "0.5rem" }}>
            <button
              type='button'
              onClick={() => {
                setDbModalOpen(true);
                setMobileMenuOpen(false);
              }}
              className='btn-soft'
              style={{ width: "100%", fontSize: "0.78rem", justifyContent: "center", gap: "0.4rem" }}
            >
              <span
                className={`status-dot ${
                  systemStatus.dbConnected ? "status-dot--live" : "status-dot--off"
                }`}
              />
              {systemStatus.dbConnected ? "DB Live" : "DB Offline"}
            </button>
            <Link
              to='/ai-assistant'
              onClick={() => setMobileMenuOpen(false)}
              className='btn-soft'
              style={{ width: "100%", fontSize: "0.78rem", justifyContent: "center", gap: "0.4rem" }}
            >
              <span
                className={`status-dot ${
                  systemStatus.geminiConnected ? "status-dot--live" : "status-dot--off"
                }`}
              />
              {systemStatus.geminiConnected ? "Gemini AI" : "AI Offline"}
            </Link>
          </div>
        </div>
      )}

      {/* Live Database Modal */}
      <DatabaseLiveModal
        isOpen={dbModalOpen}
        onClose={() => setDbModalOpen(false)}
      />

      <style>{`
        @media (min-width: 960px) {
          .desktop-nav { display: flex !important; }
          .desktop-auth { display: flex !important; }
          .mobile-toggle { display: none !important; }
        }
      `}</style>
    </nav>
  );
}
