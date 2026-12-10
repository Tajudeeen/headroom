import { expect, it } from "vitest";
import { decodeEscrow, tokenAmount } from "./escrow";

const input = {
  title: "Single-release service agreement",
  roles: { receiver: "receiver" },
  trustline: { address: "token" },
  dispute: { is_disputed: false, resolved: false },
  released: false,
  milestones: [{ description: "Delivery", status: "pending" }],
};

it("displays escrow status independently of the token balance", () => {
  expect(decodeEscrow("contract", input).status).toBe("Open");
  expect(decodeEscrow("contract", { ...input, released: true }).status).toBe("Released");
  expect(decodeEscrow("contract", { ...input, dispute: { is_disputed: true, resolved: false } }).status).toBe("Disputed");
  expect(() => decodeEscrow("contract", { ...input, milestones: [null] })).toThrow();
});

it("preserves token precision for small and large escrow balances", () => {
  expect(tokenAmount(0n, 7)).toBe("0");
  expect(tokenAmount(1n, 7)).toBe("0.0000001");
  expect(tokenAmount(90071992547409931n, 7)).toBe("9007199254.7409931");
  expect(() => tokenAmount(1n, -1)).toThrow();
});
