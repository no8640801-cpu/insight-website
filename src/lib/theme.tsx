"use client";

import { Moon, Sun } from "lucide-react";
import { useSyncExternalStore } from "react";
import { LanguageSwitcher, useLang } from "@/lib/i18n";

export type Theme = "light" | "dark";

export const THEME_COOKIE = "insight_theme";

const listeners = new Set<() => void>();

function readTheme(): Theme {
  if (typeof document === "undefined") return "light";

  const entry = document.cookie
    .split("; ")
    .find((item) => item.startsWith(`${THEME_COOKIE}=`));

  return entry?.split("=")[1] === "dark" ? "dark" : "light";
}

function subscribe(callback: () => void) {
  listeners.add(callback);
  return () => {
    listeners.delete(callback);
  };
}

function getServerSnapshot(): Theme {
  return "light";
}

function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
}

function writeTheme(theme: Theme) {
  document.cookie = `${THEME_COOKIE}=${theme}; path=/; max-age=31536000; samesite=lax`;
  applyTheme(theme);
  listeners.forEach((listener) => listener());
}

export function useTheme() {
  const theme = useSyncExternalStore(subscribe, readTheme, getServerSnapshot);
  return { theme, setTheme: writeTheme };
}

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const { t } = useLang();
  const isDark = theme === "dark";

  return (
    <button
      type="button"
      className="theme-toggle"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      aria-label={t(
        isDark ? "Switch to light mode" : "Switch to dark mode",
        isDark ? "التبديل إلى الوضع الفاتح" : "التبديل إلى الوضع الداكن"
      )}
      title={t(
        isDark ? "Light mode" : "Dark mode",
        isDark ? "الوضع الفاتح" : "الوضع الداكن"
      )}
    >
      {isDark ? <Sun size={16} /> : <Moon size={16} />}
    </button>
  );
}

/** Dark-mode toggle + language switch, grouped. Use this in headers/nav bars. */
export function SiteControls({
  variant = "inline",
  className = "",
}: {
  /** "inline" sits inside a header/nav bar; "floating" is a fixed pill group in the top corner for pages without a bar. */
  variant?: "inline" | "floating";
  className?: string;
}) {
  return (
    <div className={`site-controls site-controls--${variant} ${className}`.trim()}>
      <ThemeToggle />
      <LanguageSwitcher />
    </div>
  );
}

/** Runs before first paint so there is no light-to-dark flash on load. */
export const THEME_BOOT_SCRIPT = `(function(){try{var m=document.cookie.match(/(?:^|; )${THEME_COOKIE}=(dark|light)/);if(m&&m[1]==="dark"){document.documentElement.dataset.theme="dark";}}catch(e){}})();`;
