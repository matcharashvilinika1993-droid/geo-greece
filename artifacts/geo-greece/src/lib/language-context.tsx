import { createContext, useContext, useState, useEffect, ReactNode } from "react";

export type Language = "el" | "ka";

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (el: string, ka: string) => string;
}

const STORAGE_KEY = "geoLang";
const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

// Resolve the initial language synchronously. Georgian is the product default
// for any first-time visitor; a previously chosen language is restored from
// localStorage and survives refresh + login.
function resolveInitialLanguage(): Language {
  if (typeof window === "undefined") return "ka";
  const stored = window.localStorage.getItem(STORAGE_KEY);
  return stored === "el" || stored === "ka" ? stored : "ka";
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(resolveInitialLanguage);

  // Reflect the active language on <html lang> so screen readers + font
  // stacks behave correctly per language.
  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.lang = language;
    }
  }, [language]);

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    try { window.localStorage.setItem(STORAGE_KEY, lang); } catch { /* private mode */ }
  };

  const t = (el: string, ka: string) => (language === "el" ? el : ka);

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return context;
}
