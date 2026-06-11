import { useEffect, type ReactNode } from "react";
import { useUiStore } from "@/stores/ui-store";

/**
 * Synchronisiert den Theme-Zustand (Zustand-Store) mit der `.dark`-Klasse am
 * <html>-Element. Hell/Dunkel, kein Marketing-Look.
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const theme = useUiStore((s) => s.theme);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", theme === "dark");
  }, [theme]);

  return children;
}
