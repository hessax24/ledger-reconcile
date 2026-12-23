# ledger-reconcile

Your ledger says who should have been paid. The blockchain says who was. This tool lists where they disagree.

```text
$ node dist/src/cli.js examples/ledger.csv examples/transfers.csv
DIFFERENT   INV-002: expected 75.00 USDC to GBOB, sent 57.00 USDC to GBOB (amount)
DUPLICATE   INV-003: also paid by tx4, 10.0000001 XLM
MISSING     INV-004: 300.00 USDC to GDAVE was never sent
UNEXPECTED  tx5: 20.00 USDC to GERIN is not in the ledger
2 matched, 4 to look at
```

## Run it

Needs Node.js 22.13 or later. There are no runtime dependencies.

```sh
npm install && npm run build
node dist/src/cli.js <ledger.csv> <transfers.csv>
```

| File | Columns |
|---|---|
| Ledger | `reference, account, asset, amount` |
| Transfers | `hash, reference, account, asset, amount` |

The reference links the two. On Stellar, that's usually the transaction memo.

**Exit codes:** `0` everything matches, `1` there is something to look at, `2` the input could not be read.

## Rules

- Amounts are whole numbers of the smallest unit, never floating point. `0.1 + 0.2` is exactly `0.3`.
- If one reference was paid twice, the payment that matches the ledger counts. The other is a duplicate.
- A reference that appears twice in the ledger stops the run, because either answer could be wrong.

## Limits

- You export the transfers yourself. The tool doesn't connect to a network.
- One reference means one payment. Part payments show up as a difference plus a duplicate.
- Assets are compared by the text in the file, so include the issuer if two assets share a code.

## Tests

```sh
npm test
```
