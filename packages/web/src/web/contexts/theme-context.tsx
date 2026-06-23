import { createContext, useContext, useEffect, useState, ReactNode } from "react";

type Theme = "dark" | "light" | "auto";

interface ThemeContextType {
  theme: Theme;
  resolvedTheme: "dark" | "light";
  setTheme: (t: Theme) => void;
}

const ThemeContext = createContext<ThemeContextType>({
  theme: "dark",
  resolvedTheme: "dark",
  setTheme: () => {},
});

const THEME_KEY = "sigem_theme";

function getSystemTheme(): "dark" | "light" {
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(() => {
    return (localStorage.getItem(THEME_KEY) as Theme) ?? "dark";
  });

  const resolvedTheme: "dark" | "light" = theme === "auto" ? getSystemTheme() : theme;

  const setTheme = (t: Theme) => {
    setThemeState(t);
    localStorage.setItem(THEME_KEY, t);
  };

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute("data-theme", resolvedTheme);

    if (resolvedTheme === "light") {
      // Light theme overrides
      root.style.setProperty("--bg-root", "#F8FAFC");
      root.style.setProperty("--bg-card", "#FFFFFF");
      root.style.setProperty("--bg-sidebar", "#FFFFFF");
      root.style.setProperty("--border", "#E2E8F0");
      root.style.setProperty("--border-muted", "#F1F5F9");
      root.style.setProperty("--text-primary", "#0F172A");
      root.style.setProperty("--text-secondary", "#334155");
      root.style.setProperty("--text-muted", "#64748B");
    } else {
      // Dark theme (defaults)
      root.style.setProperty("--bg-root", "#070B14");
      root.style.setProperty("--bg-card", "#111827");
      root.style.setProperty("--bg-sidebar", "#0D1219");
      root.style.setProperty("--border", "#1E2A3A");
      root.style.setProperty("--border-muted", "#141E2D");
      root.style.setProperty("--text-primary", "#F1F5F9");
      root.style.setProperty("--text-secondary", "#CBD5E1");
      root.style.setProperty("--text-muted", "#64748B");
    }
  }, [resolvedTheme]);

  // Listen to system theme changes when auto
  useEffect(() => {
    if (theme !== "auto") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = () => setThemeState("auto"); // trigger re-render
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, [theme]);

  return (
    <ThemeContext.Provider value={{ theme, resolvedTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
