/** Vertrags-/Engine-Version (einmalig pro Session). */
import { useQuery } from "@tanstack/react-query";
import { getVersion, queryKeys } from "@/api";

export function useEngineVersion() {
  return useQuery({
    queryKey: queryKeys.version,
    queryFn: ({ signal }) => getVersion({ signal }),
    staleTime: Infinity,
    retry: 1,
  });
}
