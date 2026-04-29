import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { Platform, useColorScheme } from "react-native";
import * as SecureStore from "expo-secure-store";

export const lightColors = {
  bg: "#FAFAFA",
  surface: "#FFFFFF",
  sand: "#F5EBE0",
  primary: "#00B4D8",
  primaryDark: "#0096C7",
  accent: "#D4A373",
  text: "#03045E",
  muted: "#4A4E69",
  border: "#EAE0D5",
  success: "#2D6A4F",
  whatsapp: "#25D366",
  instagram: "#E4405F",
  facebook: "#1877F2",
  featured: "#48CAE4",
  closed: "#D62828",
  open: "#2D6A4F",
};

export const darkColors: typeof lightColors = {
  bg: "#0B1424",
  surface: "#15203A",
  sand: "#1F2B47",
  primary: "#48CAE4",
  primaryDark: "#00B4D8",
  accent: "#E5B575",
  text: "#F5F7FF",
  muted: "#9AA4C7",
  border: "#23304E",
  success: "#52B788",
  whatsapp: "#25D366",
  instagram: "#FF6B8B",
  facebook: "#3A8CF8",
  featured: "#48CAE4",
  closed: "#FF6363",
  open: "#74C69D",
};

export const radius = {
  card: 24,
  button: 999,
  small: 12,
};

export const shadow = {
  card: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 20,
    elevation: 4,
  },
  featured: {
    shadowColor: "#00B4D8",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 20,
    elevation: 6,
  },
};

export type ThemeMode = "light" | "dark" | "auto";
type ResolvedMode = "light" | "dark";

type Ctx = {
  mode: ThemeMode;
  setMode: (m: ThemeMode) => void;
  resolved: ResolvedMode;
  colors: typeof lightColors;
  toggle: () => void;
};

// Mutable runtime export so legacy `import { colors } from theme` still works (best-effort).
// Components should ideally use useTheme() to react to changes.
export let colors = { ...lightColors };

const KEY = "holbox_theme_mode";
const ThemeCtx = createContext<Ctx>({
  mode: "auto",
  setMode: () => {},
  resolved: "light",
  colors: lightColors,
  toggle: () => {},
});

async function loadMode(): Promise<ThemeMode> {
  try {
    if (Platform.OS === "web") return ((typeof localStorage !== "undefined" && localStorage.getItem(KEY)) as ThemeMode) || "auto";
    return ((await SecureStore.getItemAsync(KEY)) as ThemeMode) || "auto";
  } catch {
    return "auto";
  }
}
function loadModeSync(): ThemeMode {
  try {
    if (Platform.OS === "web" && typeof localStorage !== "undefined") {
      return (localStorage.getItem(KEY) as ThemeMode) || "auto";
    }
  } catch {}
  return "auto";
}
async function saveMode(m: ThemeMode) {
  try {
    if (Platform.OS === "web") localStorage.setItem(KEY, m);
    else await SecureStore.setItemAsync(KEY, m);
  } catch {}
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const system = useColorScheme();
  // On web init synchronously from localStorage so first paint is correct
  const [mode, setModeState] = useState<ThemeMode>(loadModeSync);

  useEffect(() => {
    if (Platform.OS !== "web") loadMode().then(setModeState);
  }, []);

  const resolved: ResolvedMode = mode === "auto" ? (system === "dark" ? "dark" : "light") : mode;
  const palette = useMemo(() => (resolved === "dark" ? { ...darkColors } : { ...lightColors }), [resolved]);

  // Mutate the legacy export so older static styles get fresh values on next StyleSheet.create call.
  Object.assign(colors, palette);

  const setMode = (m: ThemeMode) => {
    setModeState(m);
    saveMode(m);
  };
  const toggle = () => setMode(resolved === "dark" ? "light" : "dark");

  return (
    <ThemeCtx.Provider value={{ mode, setMode, resolved, colors: palette, toggle }}>
      {children}
    </ThemeCtx.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeCtx);
}
