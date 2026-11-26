/**
 * ============================================================================
 * FILE: src/context/ThemeContext.jsx
 * MODULE: Global Light & Dark Theme Provider
 * ============================================================================
 *
 * DESCRIPTION:
 *   Manages EcoSphere's Light/Dark theme state. Uses the OS preference as the
 *   initial default when no manual preference is saved in localStorage, persists
 *   manual selections across reloads, and syncs `data-theme` on `<html>`.
 *
 * WHAT IS INSIDE THIS FILE:
 *   - ThemeProvider: React context provider wrapping the app
 *   - useTheme(): Hook returning { theme, isDark, toggleTheme, setTheme }
 * ============================================================================
 */

import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";

const STORAGE_KEY = "ecosphere_theme";
const ThemeContext = createContext({
  theme: "light",
  isDark: false,
  toggleTheme: () => {},
  setTheme: () => {},
});

function getInitialTheme() {
  if (typeof window === "undefined") return "light";
  const stored = window.localStorage.getItem(STORAGE_KEY);
  if (stored === "light" || stored === "dark") {
    return stored;
  }
  return (
      window.matchMedia &&
        window.matchMedia("(prefers-color-scheme: dark)").matches
    ) ?
      "dark"
    : "light";
}

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(getInitialTheme);
  const isTransitioningRef = useRef(false);
  const fallbackTimerRef = useRef(null);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  useEffect(() => {
    return () => {
      if (fallbackTimerRef.current) {
        clearTimeout(fallbackTimerRef.current);
      }
    };
  }, []);

  // Listen to OS theme changes if user has not manually overridden preference
  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-color-scheme: dark)");
    if (!mq) return;
    const handleChange = (e) => {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (!stored) {
        setThemeState(e.matches ? "dark" : "light");
      }
    };
    mq.addEventListener("change", handleChange);
    return () => mq.removeEventListener("change", handleChange);
  }, []);

  const applyThemeImmediate = (resolved) => {
    window.localStorage.setItem(STORAGE_KEY, resolved);
    document.documentElement.setAttribute("data-theme", resolved);
    setThemeState(resolved);
  };

  const runFallbackSpotlight = (resolved) => {
    const root = document.documentElement;
    root.classList.add("theme-transitioning");

    const overlay = document.createElement("div");
    overlay.className = "theme-spotlight-fallback";
    overlay.setAttribute("aria-hidden", "true");
    overlay.style.backgroundColor = resolved === "dark" ? "#0B1220" : "#F7F9FC";
    document.body.appendChild(overlay);

    // Force style recalculation before applying the expanded state
    overlay.getBoundingClientRect();
    overlay.classList.add("is-expanding");

    applyThemeImmediate(resolved);

    if (fallbackTimerRef.current) {
      clearTimeout(fallbackTimerRef.current);
    }

    fallbackTimerRef.current = setTimeout(() => {
      overlay.classList.add("is-fading");
      setTimeout(() => {
        overlay.remove();
        root.classList.remove("theme-transitioning");
        isTransitioningRef.current = false;
      }, 180);
    }, 860);
  };

  const setTheme = (nextTheme, clickEvent) => {
    const resolved = nextTheme === "dark" ? "dark" : "light";
    if (resolved === theme || isTransitioningRef.current) return;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

    if (prefersReducedMotion || typeof document === "undefined") {
      applyThemeImmediate(resolved);
      return;
    }

    // Calculate exact center coordinates of clicked toggle (or top-right fallback)
    let x = window.innerWidth - 48;
    let y = 32;
    const targetEl = clickEvent?.currentTarget || clickEvent?.target?.closest?.("button");
    if (targetEl && typeof targetEl.getBoundingClientRect === "function") {
      const rect = targetEl.getBoundingClientRect();
      x = rect.left + rect.width / 2;
      y = rect.top + rect.height / 2;
    }

    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    const root = document.documentElement;
    root.style.setProperty("--theme-clip-x", `${x}px`);
    root.style.setProperty("--theme-clip-y", `${y}px`);
    root.style.setProperty("--theme-clip-r", `${endRadius}px`);

    isTransitioningRef.current = true;

    if (typeof document.startViewTransition === "function") {
      try {
        const transition = document.startViewTransition(() => {
          flushSync(() => {
            applyThemeImmediate(resolved);
          });
        });

        transition.finished
          .catch(() => {})
          .finally(() => {
            isTransitioningRef.current = false;
          });
      } catch {
        runFallbackSpotlight(resolved);
      }
    } else {
      runFallbackSpotlight(resolved);
    }
  };

  const toggleTheme = (clickEvent) => {
    setTheme(theme === "dark" ? "light" : "dark", clickEvent);
  };

  return (
    <ThemeContext.Provider
      value={{
        theme,
        isDark: theme === "dark",
        toggleTheme,
        setTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
