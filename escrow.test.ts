import { expect, it } from "vitest";
import { decodeEscrow, fundingShortfall, milestoneActions, releaseTerms, tokenAmount, verifyEscrowPayout } from "./escrow";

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

it("requires the right role and milestone state for each write", () => {
  const escrow = {
    ...input,
    roles: { receiver: "receiver", service_providers: ["provider"], approvers: ["approver"] },
    milestones: [{ ...input.milestones[0], approvals: { approved_by: [] as string[], target: 1 } }],
  };
  expect(milestoneActions(escrow, "provider", 0)).toEqual(["deliver"]);
  expect(milestoneActions(escrow, "approver", 0)).toEqual([]);
  expect(milestoneActions(escrow, "provider", -1)).toEqual([]);
  expect(milestoneActions({ ...escrow, released: true }, "provider", 0)).toEqual([]);
  const completed = { ...escrow, milestones: [{ ...escrow.milestones[0], status: "completed" }] };
  expect(milestoneActions(completed, "approver", 0)).toEqual(["approve"]);
  completed.milestones[0].approvals.approved_by.push("approver");
  expect(milestoneActions(completed, "approver", 0)).toEqual([]);
});

const approvedEscrow = {
  ...input,
  amount: 100001n,
  platform_fee: 125,
  roles: { ...input.roles, platform: "platform", release_signers: ["signer"] },
  milestones: [{ description: "Delivery", status: "completed", approvals: { target: 2, approval_count: 2 } }],
};

it("rounds individual fees down in token units and pays the remainder", () => {
  expect(releaseTerms(approvedEscrow, "signer", 100002n)).toEqual({
    token: "token", receiver: "receiver", platform: "platform",
    gross: 100001n, providerFee: 300n, platformFee: 1250n, net: 98451n,
  });
});

it("requires the release role, full funding, an open escrow, and approval of every milestone", () => {
  expect(releaseTerms(approvedEscrow, "receiver", 100001n)).toBeNull();
  expect(releaseTerms(approvedEscrow, "signer", 100000n)).toBeNull();
  expect(releaseTerms({ ...approvedEscrow, released: true }, "signer", 100001n)).toBeNull();
  const pending = { description: "Handoff", status: "completed", approvals: { target: 2, approval_count: 1 } };
  expect(releaseTerms({ ...approvedEscrow, milestones: [...approvedEscrow.milestones, pending] }, "signer", 100001n)).toBeNull();
});

it("reconciles every outgoing token transfer, including recipients shared by multiple payouts", () => {
  const payouts = [
    { recipient: "receiver", amount: "98451" },
    { recipient: "platform", amount: "1250" },
    { recipient: "platform", amount: "300" },
  ];
  const transfer = (to: string, data: bigint) => ({ contractId: "token", topics: ["transfer", "escrow", to], data });
  const receiver = transfer("receiver", 98451n);
  const fees = [transfer("platform", 1250n), transfer("platform", 300n)];
  expect(() => verifyEscrowPayout([receiver, ...fees], "token", "escrow", payouts)).not.toThrow();
  expect(() => verifyEscrowPayout([receiver, fees[0]], "token", "escrow", payouts)).toThrow(/missing/);
  expect(() => verifyEscrowPayout([receiver, fees[0], transfer("other", 300n)], "token", "escrow", payouts)).toThrow(/differs/);
  expect(() => verifyEscrowPayout([receiver, ...fees, transfer("receiver", 1n)], "token", "escrow", payouts)).toThrow(/differs/);
});

it("calculates only the exact remaining balance of an open escrow", () => {
  expect(fundingShortfall(approvedEscrow, 100000n)).toBe(1n);
  expect(fundingShortfall(approvedEscrow, 100001n)).toBeNull();
  expect(fundingShortfall(approvedEscrow, 100002n)).toBeNull();
  expect(fundingShortfall({ ...approvedEscrow, released: true }, 0n)).toBeNull();
});
