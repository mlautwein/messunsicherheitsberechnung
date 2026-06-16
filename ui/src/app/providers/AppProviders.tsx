import { useState, type ReactNode } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { createQueryClient } from "./query-client";
import { ThemeProvider } from "./ThemeProvider";
import { ErrorBoundary } from "@/app/ErrorBoundary";
import { TauriEngineProvider } from "@/shared/tauri/TauriEngineProvider";

/** Buendelt globale Provider (Query-Client, Theme) inkl. globalem Fehlerfänger. */
export function AppProviders({ children }: { children: ReactNode }) {
  const [queryClient] = useState(createQueryClient);
  return (
    <QueryClientProvider client={queryClient}>
      <TauriEngineProvider>
        <ThemeProvider>
          <ErrorBoundary>{children}</ErrorBoundary>
        </ThemeProvider>
      </TauriEngineProvider>
    </QueryClientProvider>
  );
}
