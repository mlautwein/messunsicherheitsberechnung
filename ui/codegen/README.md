# codegen

Erzeugt `src/schemas/generated/engine.types.ts` aus dem Engine-Vertrag
`schemas/engine-api/common.schema.json`.

```bash
npm run codegen
```

Die Ausgabe ist **read-only** und wird im CI gegen den Git-Stand geprueft
(`git diff --exit-code` nach erneutem Lauf). Aenderungen am Vertrag fliessen nur
hier ein — niemals von Hand in der generierten Datei.

Es werden ausschliesslich **Typen** generiert, niemals Daten oder Logik.
