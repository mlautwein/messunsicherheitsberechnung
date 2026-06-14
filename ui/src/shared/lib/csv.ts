/**
 * Parser fuer das von der Engine gelieferte, getrennte Textformat (Standard `;`).
 *
 * KEINE Berechnung und KEINE Synthese — nur das Aufspalten des von der Engine
 * erzeugten Rohinhalts in Zeilen/Felder fuer die Tabellenanzeige der Vorschau.
 * Unterstuetzt RFC-4180-artiges Quoting (wie der Engine-Exporter es erzeugt):
 * Felder in `"…"`, doppelte `""` als literales Anfuehrungszeichen, eingebettete
 * Trenn-/Zeilenzeichen innerhalb von Anfuehrungszeichen.
 */
export function parseDelimited(content: string, delimiter = ";"): string[][] {
  const rows: string[][] = [];
  let field = "";
  let row: string[] = [];
  let inQuotes = false;
  let i = 0;
  const n = content.length;

  const pushField = () => {
    row.push(field);
    field = "";
  };
  const pushRow = () => {
    pushField();
    rows.push(row);
    row = [];
  };

  while (i < n) {
    const ch = content[i];

    if (inQuotes) {
      if (ch === '"') {
        if (content[i + 1] === '"') {
          field += '"';
          i += 2;
          continue;
        }
        inQuotes = false;
        i += 1;
        continue;
      }
      field += ch;
      i += 1;
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
      i += 1;
      continue;
    }
    if (ch === delimiter) {
      pushField();
      i += 1;
      continue;
    }
    if (ch === "\r") {
      if (content[i + 1] === "\n") i += 1; // CRLF als ein Zeilenende
      pushRow();
      i += 1;
      continue;
    }
    if (ch === "\n") {
      pushRow();
      i += 1;
      continue;
    }

    field += ch;
    i += 1;
  }

  if (field.length > 0 || row.length > 0) {
    pushRow();
  }

  // Leere Schluss-Zeilen entfernen (Engine-CSV endet mit Zeilenumbruch).
  return rows.filter((r) => !(r.length === 1 && r[0] === ""));
}
