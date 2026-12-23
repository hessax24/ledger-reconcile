import { parseAmount } from "./amount.js";
import { parseCsv } from "./csv.js";

export interface Entry {
  reference: string;
  account: string;
  asset: string;
  amount: bigint;
}

export interface Transfer extends Entry {
  hash: string;
}

export type Finding =
  | { type: "missing"; entry: Entry }
  | { type: "unexpected"; transfer: Transfer }
  | { type: "duplicate"; entry: Entry; transfer: Transfer }
  | { type: "different"; entry: Entry; transfer: Transfer; fields: string[] };

export interface Report {
  matched: number;
  findings: Finding[];
}

const COLUMNS = ["reference", "account", "asset", "amount"];

export function readLedger(csv: string): Entry[] {
  return parseCsv(csv, COLUMNS).map(toEntry);
}

export function readTransfers(csv: string): Transfer[] {
  return parseCsv(csv, ["hash", ...COLUMNS]).map((row) => ({ hash: row.hash!, ...toEntry(row) }));
}

function toEntry(row: Record<string, string>): Entry {
  return { reference: row.reference!, account: row.account!, asset: row.asset!, amount: parseAmount(row.amount!) };
}

/**
 * Matches each ledger entry to the transfer with the same reference.
 * When a reference was paid more than once, the best match counts as the
 * payment and the rest are reported as duplicates.
 */
export function reconcile(ledger: Entry[], transfers: Transfer[]): Report {
  const report: Report = { matched: 0, findings: [] };
  const byReference = new Map<string, Transfer[]>();
  const hashes = new Set<string>();
  for (const transfer of transfers) {
    if (hashes.has(transfer.hash)) throw new Error(`transfer ${transfer.hash} is listed twice`);
    hashes.add(transfer.hash);
    byReference.set(transfer.reference, [...(byReference.get(transfer.reference) ?? []), transfer]);
  }

  const seen = new Set<string>();
  for (const entry of ledger) {
    if (entry.reference === "") throw new Error("a ledger entry has no reference");
    if (seen.has(entry.reference)) throw new Error(`reference ${entry.reference} is in the ledger twice`);
    seen.add(entry.reference);

    const candidates = byReference.get(entry.reference) ?? [];
    byReference.delete(entry.reference);
    const paid = candidates.find((t) => differences(entry, t).length === 0) ?? candidates[0];
    if (!paid) {
      report.findings.push({ type: "missing", entry });
      continue;
    }
    const fields = differences(entry, paid);
    if (fields.length === 0) report.matched++;
    else report.findings.push({ type: "different", entry, transfer: paid, fields });
    for (const transfer of candidates) {
      if (transfer !== paid) report.findings.push({ type: "duplicate", entry, transfer });
    }
  }
  for (const transfer of [...byReference.values()].flat()) report.findings.push({ type: "unexpected", transfer });
  return report;
}

function differences(entry: Entry, transfer: Transfer): string[] {
  return (["account", "asset", "amount"] as const).filter((field) => entry[field] !== transfer[field]);
}
