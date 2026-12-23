#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { formatAmount } from "./amount.js";
import { type Entry, type Finding, readLedger, readTransfers, reconcile } from "./reconcile.js";

const [ledgerPath, transfersPath] = process.argv.slice(2);
if (!ledgerPath || !transfersPath) {
  console.error("Usage: ledger-reconcile <ledger.csv> <transfers.csv>");
  process.exit(2);
}

const money = (e: Entry) => `${formatAmount(e.amount)} ${e.asset}`;

function describe(f: Finding): string {
  switch (f.type) {
    case "missing":
      return `MISSING     ${f.entry.reference}: ${money(f.entry)} to ${f.entry.account} was never sent`;
    case "unexpected":
      return `UNEXPECTED  ${f.transfer.hash}: ${money(f.transfer)} to ${f.transfer.account} is not in the ledger`;
    case "duplicate":
      return `DUPLICATE   ${f.entry.reference}: also paid by ${f.transfer.hash}, ${money(f.transfer)}`;
    case "different": {
      const show = (e: Entry) => `${money(e)} to ${e.account}`;
      return `DIFFERENT   ${f.entry.reference}: expected ${show(f.entry)}, sent ${show(f.transfer)} (${f.fields.join(", ")})`;
    }
  }
}

try {
  const report = reconcile(
    readLedger(readFileSync(ledgerPath, "utf8")),
    readTransfers(readFileSync(transfersPath, "utf8")),
  );
  for (const finding of report.findings) console.log(describe(finding));
  console.log(`${report.matched} matched, ${report.findings.length} to look at`);
  if (report.findings.length > 0) process.exitCode = 1;
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 2;
}
