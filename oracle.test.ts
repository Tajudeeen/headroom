import { expect, it } from "vitest";
import { currentOraclePrice, decodePrice } from "./oracle";
import { assess } from "./engine";

const now = 1_800_000_000;
const tick = { price: 1_223_000n, timestamp: BigInt(now - 60) };

it("distinguishes usable, stale, future, and malformed Reflector updates", () => {
  const quote = decodePrice(tick, 7, now);
  expect(quote).toEqual({ status: "live", price: 0.1223, timestamp: now - 60 });
  expect(currentOraclePrice(quote, now + 1200)).toEqual({ status: "stale", timestamp: now - 60 });
  expect(decodePrice({ ...tick, timestamp: BigInt(now - 1201) }, 7, now).status).toBe("stale");
  expect(decodePrice({ ...tick, timestamp: BigInt(now + 61) }, 7, now).status).toBe("unavailable");
  expect(decodePrice({ ...tick, price: 0n }, 7, now).status).toBe("unavailable");
  expect(decodePrice(null, 7, now).status).toBe("unavailable");
});

it("prices or omits XLM without changing USDC payment coverage", () => {
  const initial = { cash: 15000, lent: 20000, cap: 10000, reserve: 5000,
    xlm: 1000, price: .2, items: [{ status: "Due", amount: 10000 }] };
  const baseline = assess(initial);
  expect(assess(initial, { shock: 50 })).toMatchObject({
    total: baseline.total - 10000, coverage: baseline.coverage, gap: baseline.gap,
  });
  expect(assess({ ...initial, price: 0 })).toMatchObject({
    total: baseline.total - 20000, coverage: baseline.coverage, gap: baseline.gap,
  });
  expect(assess(initial, { loss: 100, extra: 10000 })).toMatchObject({ gap: 10000 });
});
