/** Reads CSV with a header row. Quoted fields may hold commas, quotes and line breaks. */
export function parseCsv(text: string, required: string[]): Record<string, string>[] {
  const rows = splitRows(text.replace(/^\uFEFF/, "")).filter((r) => r.length > 1 || r[0] !== "");
  const header = rows.shift()?.map((h) => h.trim()) ?? [];
  const missing = required.filter((name) => !header.includes(name));
  if (missing.length > 0) throw new Error(`missing column: ${missing.join(", ")}`);
  return rows.map((row, i) => {
    if (row.length !== header.length) throw new Error(`record ${i + 1} has ${row.length} fields, expected ${header.length}`);
    return Object.fromEntries(header.map((name, j) => [name, row[j]!.trim()]));
  });
}

function splitRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i]!;
    if (quoted) {
      if (c !== '"') field += c;
      else if (text[i + 1] === '"') field += text[++i];
      else quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n") {
      rows.push([...row, field]);
      row = [];
      field = "";
    } else if (c !== "\r") field += c;
  }
  if (quoted) throw new Error("a quoted field is never closed");
  if (field !== "" || row.length > 0) rows.push([...row, field]);
  return rows;
}
