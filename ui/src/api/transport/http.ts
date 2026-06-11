/**
 * HTTP-Loopback-Transport zum Engine-Sidecar (Server-Modus).
 * Transport-agnostische Schicht: kennt weder Fachlogik noch den Umschlag,
 * liefert nur rohes JSON bzw. wirft bei Netzwerk-/HTTP-Problemen.
 */
import { getEngineBaseUrl } from "@/shared/config/env";
import { isTauriRuntime } from "@/shared/lib/tauri";
import { EngineError } from "@/api/engine-error";

export interface RawResponse {
  httpStatus: number;
  body: unknown;
}

async function sendViaTauri(
  httpMethod: "GET" | "POST",
  path: string,
  body: unknown,
): Promise<RawResponse> {
  const { invoke } = await import("@tauri-apps/api/core");
  return invoke<RawResponse>("engine_http_request", {
    request: {
      httpMethod,
      path,
      body: body ?? null,
    },
  });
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
  if (isTauriRuntime()) {
    try {
      return await sendViaTauri(httpMethod, path, body);
    } catch (cause) {
      throw new EngineError({
        code: "engine.unreachable",
        message: "Engine-Sidecar nicht erreichbar.",
        details: cause,
      });
    }
  }

  let response: Response;
  try {
    response = await fetch(`${getEngineBaseUrl()}${path}`, {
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
