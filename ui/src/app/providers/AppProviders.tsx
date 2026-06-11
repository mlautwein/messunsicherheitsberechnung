import { useState, type ReactNode } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { createQueryClient } from "./query-client";
import { ThemeProvider } from "./ThemeProvider";
import { TauriEngineProvider } from "@/shared/tauri/TauriEngineProvider";

/** Buendelt globale Provider (Query-Client, Theme). */
export function AppProviders({ children }: { children: ReactNode }) {
  const [queryClient] = useState(createQueryClient);
  return (
    <QueryClientProvider client={queryClient}>
      <TauriEngineProvider>
        <ThemeProvider>{children}</ThemeProvider>
      </TauriEngineProvider>
    </QueryClientProvider>
  );
}
