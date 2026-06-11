/**
 * Transport-Umschlag des Engine-Vertrags (EngineResponse<T>).
 *
 * Der generische Umschlag ist nicht als eigenes JSON-Schema-$def modelliert,
 * daher hand-getippt. Die enthaltenen Bausteine (EngineInfo, EngineError)
 * stammen aus der generierten Vertragsdatei.
 */
import type { EngineInfo, EngineError } from "./generated/engine.types";

export type EngineSchemaVersion = "1.0";

export interface EngineResponse<T> {
  schemaVersion: EngineSchemaVersion;
  engine: EngineInfo;
  /** Genau eines von result/error ist gesetzt; das andere ist null. */
  result: T | null;
  error: EngineError | null;
}

export type EngineErrorPayload = EngineError;
export type EngineErrorCode = EngineError["code"];
export type { EngineInfo };
