// RFC 4180 CSV: comma-separated, fields quoted when they hold a comma, quote or line break; a header row names the columns.

export type CsvRow = Record<string, string>;

const field = (value: string) => /[",\r\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value;

/** Writes rows under the given columns, in order. Missing or nullish values become empty fields. */
export function toCsv(columns: readonly string[], rows: readonly Record<string, unknown>[]): string {
  const line = (values: unknown[]) => values.map((v) => field(v === undefined || v === null ? '' : String(v))).join(',');
  return [line([...columns]), ...rows.map((row) => line(columns.map((c) => row[c])))].join('\n') + '\n';
}

/** Parses CSV text with a header row into one object per record. */
export function parseCsv(text: string): CsvRow[] {
  const records: string[][] = [];
  let record: string[] = [];
  let value = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { value += '"'; i++; }
      else if (c === '"') quoted = false;
      else value += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { record.push(value); value = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      record.push(value);
      records.push(record);
      record = [];
      value = '';
    } else value += c;
  }
  if (value || record.length) { record.push(value); records.push(record); }
  const [header = [], ...body] = records.filter((r) => r.some((v) => v !== ''));
  return body.map((r) => Object.fromEntries(header.map((name, i) => [name, r[i] ?? ''])));
}
