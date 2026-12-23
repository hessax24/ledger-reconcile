import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { formatAmount, parseAmount } from "../src/amount.js";
import { parseCsv } from "../src/csv.js";
import { type Transfer, readLedger, readTransfers, reconcile } from "../src/reconcile.js";

const pay = (hash: string, amount: string, account = "GA"): Transfer => ({
  hash, reference: "R1", account, asset: "USDC", amount: parseAmount(amount),
});
const { hash: _, ...entry } = pay("", "10");

test("the example files show every kind of finding", () => {
  const report = reconcile(
    readLedger(readFileSync("examples/ledger.csv", "utf8")),
    readTransfers(readFileSync("examples/transfers.csv", "utf8")),
  );
  assert.equal(report.matched, 2);
  assert.deepEqual(report.findings.map((f) => f.type), ["different", "duplicate", "missing", "unexpected"]);
});

test("a correct payment wins over a wrong one with the same reference", () => {
  const report = reconcile([entry], [pay("wrong", "9"), pay("right", "10")]);
  assert.equal(report.matched, 1);
  assert.equal(report.findings.length, 1);
  assert.equal(report.findings[0]?.type === "duplicate" && report.findings[0].transfer.hash, "wrong");
});

test("every field that differs is named", () => {
  const [finding] = reconcile([entry], [pay("t", "9", "GB")]).findings;
  assert.deepEqual(finding?.type === "different" && finding.fields, ["account", "amount"]);
});

test("ambiguous input is refused", () => {
  assert.throws(() => reconcile([entry, entry], []), /in the ledger twice/);
  assert.throws(() => reconcile([], [pay("t", "1"), pay("t", "1")]), /listed twice/);
  assert.throws(() => reconcile([{ ...entry, reference: "" }], []), /no reference/);
});

test("amounts are exact", () => {
  assert.equal(parseAmount("0.1") + parseAmount("0.2"), parseAmount("0.3"));
  assert.equal(parseAmount("922337203685.4775807"), 9223372036854775807n);
  assert.equal(formatAmount(parseAmount("10.0000001")), "10.0000001");
  assert.equal(formatAmount(5n), "0.0000005");
  assert.equal(formatAmount(parseAmount("75")), "75.00");
  for (const bad of ["", "-1", "1e3", "1.12345678", "1,000"]) assert.throws(() => parseAmount(bad), /not a valid amount/);
});

test("CSV handles quotes, commas and Windows line endings", () => {
  assert.deepEqual(parseCsv('a,b\r\n"x, ""y""",2\r\n', ["a"]), [{ a: 'x, "y"', b: "2" }]);
  assert.throws(() => parseCsv("a\n1", ["b"]), /missing column: b/);
  assert.throws(() => parseCsv("a,b\n1", ["a"]), /record 1 has 1 fields/);
  assert.throws(() => parseCsv('a,b\n"1,2', ["a"]), /never closed/);
});
