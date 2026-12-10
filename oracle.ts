export type OraclePrice =
  | { status: "live"; price: number; timestamp: number }
  | { status: "stale"; timestamp: number }
  | { status: "unavailable" };

export function decodePrice(tick: unknown, decimals: unknown, now: number): OraclePrice {
  if (typeof tick !== "object" || tick === null || !("price" in tick) ||
      !("timestamp" in tick) || typeof tick.price !== "bigint" ||
      tick.price <= 0n || typeof tick.timestamp !== "bigint" ||
      typeof decimals !== "number" || !Number.isInteger(decimals) ||
      decimals < 0 || decimals > 38) return { status: "unavailable" };

  const timestamp = Number(tick.timestamp);
  const price = Number(tick.price) / 10 ** decimals;
  if (!Number.isSafeInteger(timestamp) || timestamp <= 0 || timestamp > now + 60 ||
      !Number.isFinite(price) || price <= 0) return { status: "unavailable" };

  return now - timestamp > 1200
    ? { status: "stale", timestamp }
    : { status: "live", price, timestamp };
}

export function currentOraclePrice(quote: OraclePrice | undefined, now: number): OraclePrice {
  if (!quote) return { status: "unavailable" };
  if (quote.status === "live" && now - quote.timestamp > 1200) {
    return { status: "stale", timestamp: quote.timestamp };
  }
  return quote;
}
