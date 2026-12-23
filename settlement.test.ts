import { expect, it } from "vitest";
import { verifyTransfer, missingReceipt } from "./settlement";

const expected = { token: "usdc", from: "sender", to: "recipient", stroops: 10_000_000n };
const event = { contractId: "usdc", topics: ["transfer", "sender", "recipient"], data: expected.stroops };

it("requires a matching asset, amount, sender and recipient", () => {
  expect(verifyTransfer([event], expected)).toBe(expected.stroops);
  for (const transfer of [
    { ...event, contractId: "other" },
    { ...event, topics: ["transfer", "sender", "other"] },
    { ...event, topics: ["transfer", "other", "recipient"] },
    { ...event, data: 9_000_000n },
  ]) {
    expect(() => verifyTransfer([transfer], expected)).toThrow(/expected USDC transfer/);
  }
});

it("records the amount actually withdrawn when Blend returns less", () => {
  expect(verifyTransfer([{ ...event, data: 9_900_001n }], { ...expected, allowPartial: true })).toBe(9_900_001n);
});

it("only declares expiry if the full submission window is visible", () => {
  const expiry = { submittedAt: 100, maxTime: 200 };
  const check = (oldestLedgerCloseTime: number, latestLedgerCloseTime: number) =>
    missingReceipt({ oldestLedgerCloseTime, latestLedgerCloseTime }, expiry);
  expect(check(100, 201)).toBe("expired");
  expect(check(100, 200)).toBe("pending");
  expect(check(101, 201)).toBe("unknown");
  expect(check(300, 400)).toBe("unknown");
});

it("keeps incomplete or inconsistent receipt evidence pending", () => {
  const window = { oldestLedgerCloseTime: 10, latestLedgerCloseTime: 400 };
  expect(missingReceipt(window)).toBe("pending");
  expect(missingReceipt(window, { submittedAt: 100, maxTime: 0 })).toBe("pending");
  expect(missingReceipt(window, { submittedAt: 300, maxTime: 200 })).toBe("pending");
  expect(missingReceipt({ ...window, oldestLedgerCloseTime: NaN }, { submittedAt: 100, maxTime: 200 })).toBe("pending");
});
