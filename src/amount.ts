const DECIMALS = 7;

/** Turns "12.5" into 125000000n. Stellar amounts have 7 decimal places. */
export function parseAmount(text: string): bigint {
  const match = /^(\d+)(?:\.(\d{1,7}))?$/.exec(text.trim());
  if (!match) throw new Error(`not a valid amount: "${text}"`);
  return BigInt(match[1]! + (match[2] ?? "").padEnd(DECIMALS, "0"));
}

export function formatAmount(value: bigint): string {
  const digits = (value < 0n ? -value : value).toString().padStart(DECIMALS + 1, "0");
  const fraction = digits.slice(-DECIMALS).replace(/0+$/, "").padEnd(2, "0");
  return `${value < 0n ? "-" : ""}${digits.slice(0, -DECIMALS)}.${fraction}`;
}
