import { expect, it } from "vitest";
import { verifyTransfer } from "./settlement";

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
