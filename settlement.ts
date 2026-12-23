export interface LedgerEvent {
  contractId?: string;
  topics: unknown[];
  data: unknown;
}

export interface ExpectedTransfer {
  token: string;
  from: string;
  to: string;
  stroops: bigint;
  allowPartial?: boolean;
}

export function verifyTransfer(events: LedgerEvent[], expected: ExpectedTransfer): bigint {
  let moved = 0n;

  for (const event of events) {
    const [kind, from, to] = event.topics;
    if (event.contractId !== expected.token || kind !== "transfer") continue;
    if (from !== expected.from || to !== expected.to) continue;
    if (typeof event.data === "bigint" && event.data > 0n) moved += event.data;
  }

  if (moved <= 0n || moved > expected.stroops || (!expected.allowPartial && moved !== expected.stroops)) {
    throw new Error("The confirmed transaction does not show the expected USDC transfer. Review it on the explorer before retrying.");
  }

  return moved;
}

// Absence only proves expiry when the RPC still covers the entire submission window.
export function missingReceipt(
  ledger: { oldestLedgerCloseTime: number; latestLedgerCloseTime: number },
  expiry?: { submittedAt: number; maxTime: number },
) {
  const oldest = Number(ledger.oldestLedgerCloseTime)
  const latest = Number(ledger.latestLedgerCloseTime)
  if (!expiry || ![oldest, latest, expiry.submittedAt, expiry.maxTime].every(n => Number.isSafeInteger(n) && n > 0)
      || oldest > latest || expiry.submittedAt > expiry.maxTime || latest <= expiry.maxTime) return 'pending'
  return oldest <= expiry.submittedAt ? 'expired' : 'unknown'
}
