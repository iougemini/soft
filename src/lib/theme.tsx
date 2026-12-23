import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type ResolvedTheme = "light" | "dark";
export type ThemeChoice = "system" | "light" | "dark";
export type ThemeStyle = "editorial" | "tibosay";

type ThemeContextValue = {
  theme: ResolvedTheme;
  choice: ThemeChoice;
  style: ThemeStyle;
  cycleTheme: () => void;
  cycleStyle: () => void;
  setThemeChoice: (choice: ThemeChoice) => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);
const STORAGE_KEY = "soft-theme";
const STYLE_STORAGE_KEY = "soft-style";

function readStyle(): ThemeStyle {
  try {
    return localStorage.getItem(STYLE_STORAGE_KEY) === "editorial" ? "editorial" : "tibosay";
  } catch {
    return "tibosay";
  }
}

function systemTheme(): ResolvedTheme {
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function readChoice(): ThemeChoice {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === "light" || stored === "dark" || stored === "system") return stored;
  } catch {
    // ignore storage errors
  }
  return "system";
}

function resolveTheme(choice: ThemeChoice): ResolvedTheme {
  return choice === "system" ? systemTheme() : choice;
}

function applyTheme(resolved: ResolvedTheme, choice: ThemeChoice, style: ThemeStyle): void {
  document.documentElement.dataset.theme = resolved;
  document.documentElement.dataset.themeChoice = choice;
  document.documentElement.dataset.style = style;
  document.documentElement.style.colorScheme = resolved;
  document.querySelector('meta[name="theme-color"]')?.setAttribute(
    "content",
    resolved === "dark" ? style === "tibosay" ? "#17130f" : "#141413" : style === "tibosay" ? "#fff6e5" : "#F5EEE0",
  );
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [choice, setChoice] = useState<ThemeChoice>(() => readChoice());
  const [style, setStyle] = useState<ThemeStyle>(() => readStyle());
  const [theme, setTheme] = useState<ResolvedTheme>(() => resolveTheme(choice));

  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (!event.key || event.key === STORAGE_KEY) setChoice(readChoice());
      if (!event.key || event.key === STYLE_STORAGE_KEY) setStyle(readStyle());
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  useEffect(() => {
    const resolved = resolveTheme(choice);
    setTheme(resolved);
    applyTheme(resolved, choice, style);
  }, [choice, style]);

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => {
      if (choice === "system") {
        const next = systemTheme();
        setTheme(next);
        applyTheme(next, "system", style);
      }
    };
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [choice, style]);

  const setThemeChoice = (next: ThemeChoice) => {
    setChoice(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
  };

  const cycleTheme = () => {
    const order: ThemeChoice[] = ["system", "light", "dark"];
    const next = order[(order.indexOf(choice) + 1) % order.length] ?? "system";
    setThemeChoice(next);
  };

  const cycleStyle = () => {
    const next: ThemeStyle = style === "editorial" ? "tibosay" : "editorial";
    setStyle(next);
    try {
      localStorage.setItem(STYLE_STORAGE_KEY, next);
    } catch {
      // 页面当前会话仍可切换，只是不写入偏好。
    }
  };

  return (
    <ThemeContext.Provider value={{ theme, choice, style, cycleTheme, cycleStyle, setThemeChoice }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const value = useContext(ThemeContext);
  if (!value) throw new Error("useTheme 需要 ThemeProvider");
  return value;
}
