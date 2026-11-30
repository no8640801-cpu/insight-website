"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";

export type Lang = "en" | "ar";

export const LANG_COOKIE = "insight_lang";

const listeners = new Set<() => void>();

function readCookie(): Lang {
  if (typeof document === "undefined") return "en";

  const entry = document.cookie
    .split("; ")
    .find((item) => item.startsWith(`${LANG_COOKIE}=`));

  return entry?.split("=")[1] === "ar" ? "ar" : "en";
}

function subscribe(callback: () => void) {
  listeners.add(callback);
  return () => {
    listeners.delete(callback);
  };
}

function getServerSnapshot(): Lang {
  return "en";
}

function writeLang(lang: Lang) {
  document.cookie = `${LANG_COOKIE}=${lang}; path=/; max-age=31536000; samesite=lax`;
  listeners.forEach((listener) => listener());
}

type LanguageContextValue = {
  lang: Lang;
  dir: "ltr" | "rtl";
  isArabic: boolean;
  setLang: (lang: Lang) => void;
  /** Pick the text for the active language: t("Dashboard", "لوحة التحكم") */
  t: (en: string, ar: string) => string;
};

const LanguageContext = createContext<LanguageContextValue>({
  lang: "en",
  dir: "ltr",
  isArabic: false,
  setLang: () => {},
  t: (en) => en,
});

export function LanguageProvider({ children }: { children: ReactNode }) {
  const lang = useSyncExternalStore(subscribe, readCookie, getServerSnapshot);

  const dir = lang === "ar" ? "rtl" : "ltr";

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
  }, [lang, dir]);

  const value = useMemo<LanguageContextValue>(
    () => ({
      lang,
      dir,
      isArabic: lang === "ar",
      setLang: writeLang,
      t: (en, ar) => (lang === "ar" ? ar : en),
    }),
    [lang, dir]
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLang() {
  return useContext(LanguageContext);
}

/**
 * Inline bilingual text. Works inside Server Components too:
 *   <T en="Dashboard" ar="لوحة التحكم" />
 */
export function T({ en, ar }: { en: string; ar: string }) {
  const { t } = useLang();
  return <>{t(en, ar)}</>;
}

export function LanguageSwitcher({
  variant = "inline",
  className = "",
}: {
  /** "inline" sits inside a header/nav bar; "floating" is a fixed pill in the top corner for pages without a bar. */
  variant?: "inline" | "floating";
  className?: string;
}) {
  const { lang, setLang } = useLang();
  const next: Lang = lang === "ar" ? "en" : "ar";

  return (
    <button
      type="button"
      className={`lang-switcher lang-switcher--${variant} ${className}`.trim()}
      onClick={() => setLang(next)}
      aria-label={lang === "ar" ? "Switch to English" : "التبديل إلى العربية"}
    >
      {lang === "ar" ? "English" : "العربية"}
    </button>
  );
}

/** Runs before first paint so the page direction does not jump on load. */
export const LANG_BOOT_SCRIPT = `(function(){try{var m=document.cookie.match(/(?:^|; )${LANG_COOKIE}=(ar|en)/);if(m&&m[1]==="ar"){var d=document.documentElement;d.lang="ar";d.dir="rtl";}}catch(e){}})();`;
