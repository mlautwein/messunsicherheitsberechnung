/**
 * Codegen: erzeugt TypeScript-Typen aus dem stabilen Engine-Vertrag.
 *
 * Quelle  : ../../schemas/engine-api/common.schema.json  (single source of truth)
 * Ausgabe : ../src/schemas/generated/engine.types.ts      (read-only, nicht editieren)
 *
 * Vorgehen (vgl. docs/15-ui-architektur.md, Abschnitt 3.6):
 *   1. common.schema.json buendeln (interne $ref aufloesen).
 *   2. json-schema-to-typescript ueber alle $defs (unreachableDefinitions),
 *      damit alle benannten Vertragstypen als Interfaces entstehen.
 *
 * WICHTIG: Hier werden nur *Typen* erzeugt, niemals Daten oder Berechnungen.
 */
import { compile } from "json-schema-to-typescript";
import $RefParser from "@apidevtools/json-schema-ref-parser";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const COMMON_SCHEMA = resolve(here, "../../schemas/engine-api/common.schema.json");
const OUT_FILE = resolve(here, "../src/schemas/generated/engine.types.ts");

const BANNER = `/* eslint-disable */
/**
 * GENERIERTE DATEI - NICHT VON HAND EDITIEREN.
 * Quelle: schemas/engine-api/common.schema.json (Engine.Host-Vertrag, schemaVersion 1.0)
 * Neu erzeugen mit: npm run codegen
 */
`;

async function main(): Promise<void> {
  // 1. Interne $ref aufloesen (common.schema.json referenziert nur sich selbst).
  const bundled = (await $RefParser.bundle(COMMON_SCHEMA)) as Record<string, unknown>;

  // 2. Alle $defs als Interfaces ausgeben.
  const ts = await compile(bundled as never, "EngineContract", {
    additionalProperties: false,
    unreachableDefinitions: true,
    bannerComment: "",
    style: { singleQuote: false, semi: true },
  });

  await mkdir(dirname(OUT_FILE), { recursive: true });
  await writeFile(OUT_FILE, BANNER + "\n" + ts, "utf8");
  // eslint-disable-next-line no-console
  console.log(`[codegen] geschrieben: ${OUT_FILE}`);
}

main().catch((err) => {
  // eslint-disable-next-line no-console
  console.error("[codegen] fehlgeschlagen:", err);
  process.exit(1);
});
