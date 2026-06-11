/**
 * HTTP-Loopback-Transport zum Engine-Sidecar (Server-Modus).
 * Transport-agnostische Schicht: kennt weder Fachlogik noch den Umschlag,
 * liefert nur rohes JSON bzw. wirft bei Netzwerk-/HTTP-Problemen.
 */
import { ENGINE_BASE_URL } from "@/shared/config/env";
import { EngineError } from "@/api/engine-error";

export interface RawResponse {
  httpStatus: number;
  body: unknown;
}

async function parseJsonSafe(response: Response): Promise<unknown> {
  const text = await response.text();
  if (text === "") return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return text;
  }
}

export async function httpSend(
  httpMethod: "GET" | "POST",
  path: string,
  body: unknown,
  signal: AbortSignal,
): Promise<RawResponse> {
  let response: Response;
  try {
    response = await fetch(`${ENGINE_BASE_URL}${path}`, {
      method: httpMethod,
      headers: httpMethod === "POST" ? { "Content-Type": "application/json" } : undefined,
      body: httpMethod === "POST" ? JSON.stringify(body ?? {}) : undefined,
      signal,
    });
  } catch (cause) {
    if (signal.aborted) {
      throw new EngineError({ code: "engine.timeout", message: "Anfrage abgebrochen / Zeitueberschreitung." });
    }
    throw new EngineError({
      code: "engine.unreachable",
      message: "Engine nicht erreichbar.",
      details: cause,
    });
  }

  return { httpStatus: response.status, body: await parseJsonSafe(response) };
}
