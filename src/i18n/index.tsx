/**
 * i18n accessor.
 *
 * `useT()` returns a `t(key)` function bound to the current language. Language
 * lives in a React context (default `cs` for the Prague audience) and persists
 * to AsyncStorage so a relaunch keeps the guest's choice. Czech is the default;
 * toggling flips to English and back.
 *
 * Keys come from `STRINGS`; requesting one not present falls back to the key
 * itself (visible, so a missing translation is obvious in dev, not a silent
 * blank).
 */
import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { STRINGS, type Lang } from "./strings";

const LANG_KEY = "fulala.lang";

type TFn = (key: keyof typeof STRINGS.en) => string;

interface I18nValue {
  lang: Lang;
  setLang: (l: Lang) => void;
  toggle: () => void;
  t: TFn;
}

const I18nContext = createContext<I18nValue | null>(null);

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("cs");

  useEffect(() => {
    AsyncStorage.getItem(LANG_KEY).then((s) => {
      if (s === "en" || s === "cs" || s === "zh") setLangState(s);
    });
  }, []);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    AsyncStorage.setItem(LANG_KEY, l);
  }, []);

  const toggle = useCallback(() => {
    setLangState((prev) => {
      const next: Lang = prev === "cs" ? "en" : prev === "en" ? "zh" : "cs";
      AsyncStorage.setItem(LANG_KEY, next);
      return next;
    });
  }, []);

  const t = useCallback(
    (key: keyof typeof STRINGS.en): string => {
      const table = STRINGS[lang] as Record<string, string>;
      return table[key] ?? (STRINGS.en as Record<string, string>)[key] ?? String(key);
    },
    [lang],
  );

  return <I18nContext.Provider value={{ lang, setLang, toggle, t }}>{children}</I18nContext.Provider>;
}

export function useT(): I18nValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useT must be used within I18nProvider");
  return ctx;
}
