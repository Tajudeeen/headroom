import type { LedgerEvent } from "./settlement";

export interface EscrowSnapshot {
  id: string;
  title: string;
  receiver: string;
  token: string;
  status: "Released" | "Disputed" | "Resolved" | "Open";
  milestones: { description: string; status: string }[];
}

function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("The contract does not return a supported single-release escrow.");
  }
  return value as Record<string, unknown>;
}

export function decodeEscrow(id: string, value: unknown): EscrowSnapshot {
  const data = object(value);
  const roles = object(data.roles);
  const dispute = object(data.dispute);
  const trustline = object(data.trustline);
  if (typeof data.title !== "string" || typeof roles.receiver !== "string" ||
    typeof trustline.address !== "string" || typeof data.released !== "boolean" ||
    typeof dispute.is_disputed !== "boolean" || typeof dispute.resolved !== "boolean" ||
    !Array.isArray(data.milestones)) {
    throw new Error("The contract does not return a supported single-release escrow.");
  }
  return {
    id,
    title: data.title,
    receiver: roles.receiver,
    token: trustline.address,
    status: data.released ? "Released" : dispute.resolved ? "Resolved" : dispute.is_disputed ? "Disputed" : "Open",
    milestones: data.milestones.map((value) => {
      const item = object(value);
      if (typeof item.description !== "string" || typeof item.status !== "string") {
        throw new Error("The contract returned an unsupported milestone.");
      }
      return { description: item.description, status: item.status };
    }),
  };
}

export function tokenAmount(raw: bigint, decimals: number): string {
  if (raw < 0n || !Number.isInteger(decimals) || decimals < 0 || decimals > 38) {
    throw new Error("Unsupported token balance or precision.");
  }
  if (!decimals) return raw.toString();
  const digits = raw.toString().padStart(decimals + 1, "0");
  const fraction = digits.slice(-decimals).replace(/0+$/, "");
  return digits.slice(0, -decimals) + (fraction ? "." + fraction : "");
}

export type MilestoneAction = "deliver" | "approve";

export function milestoneActions(value: unknown, actor: string, index: number): MilestoneAction[] {
  const escrow = object(value);
  const snapshot = decodeEscrow("", escrow);
  if (snapshot.status !== "Open" || !Number.isSafeInteger(index) || index < 0 ||
      !Array.isArray(escrow.milestones) || index >= escrow.milestones.length) return [];
  const roles = object(escrow.roles);
  const milestone = object(escrow.milestones[index]);
  const approvals = object(milestone.approvals);
  if (!Array.isArray(roles.service_providers) || !Array.isArray(roles.approvers) ||
      !Array.isArray(approvals.approved_by) || typeof approvals.target !== "number") return [];
  const actions: MilestoneAction[] = [];
  if (milestone.status === "pending" && roles.service_providers.includes(actor)) actions.push("deliver");
  if (milestone.status === "completed" && roles.approvers.includes(actor) &&
      !approvals.approved_by.includes(actor) && approvals.approved_by.length < approvals.target) {
    actions.push("approve");
  }
  return actions;
}

export function fundingShortfall(value: unknown, balance: bigint): bigint | null {
  const raw = object(value);
  const escrow = decodeEscrow("", raw);
  if (escrow.status !== "Open" || typeof raw.amount !== "bigint" || balance < 0n || balance >= raw.amount) {
    return null;
  }
  return raw.amount - balance;
}

export function releaseTerms(value: unknown, actor: string, balance: bigint) {
  const raw = object(value);
  const escrow = decodeEscrow("", raw);
  const roles = object(raw.roles);
  if (escrow.status !== "Open" || !Array.isArray(roles.release_signers) ||
      !roles.release_signers.includes(actor) || !Array.isArray(raw.milestones) ||
      raw.milestones.length === 0 || typeof raw.amount !== "bigint" ||
      raw.amount <= 0n || balance < raw.amount || typeof roles.platform !== "string" ||
      typeof raw.platform_fee !== "number" || !Number.isInteger(raw.platform_fee) ||
      raw.platform_fee < 0 || raw.platform_fee > 9970) return null;
  const allApproved = raw.milestones.every((entry) => {
    const approval = object(object(entry).approvals);
    return Number.isSafeInteger(approval.target) && Number(approval.target) > 0 &&
      Number.isSafeInteger(approval.approval_count) && Number(approval.approval_count) >= Number(approval.target);
  });
  if (!allApproved) return null;
  const providerFee = raw.amount * 30n / 10000n;
  const platformFee = raw.amount * BigInt(raw.platform_fee) / 10000n;
  return { token: escrow.token, receiver: escrow.receiver, platform: roles.platform,
    gross: raw.amount, providerFee, platformFee, net: raw.amount - providerFee - platformFee };
}

export interface EscrowPayout {
  recipient: string;
  amount: string;
}

export function verifyEscrowPayout(
  events: LedgerEvent[],
  token: string,
  escrow: string,
  payouts: EscrowPayout[],
) {
  const expected = new Map<string, bigint>();
  for (const { recipient, amount } of payouts) {
    const units = BigInt(amount);
    if (units > 0n) expected.set(recipient, (expected.get(recipient) ?? 0n) + units);
  }
  for (const event of events) {
    const [kind, from, to] = event.topics;
    if (event.contractId !== token || kind !== "transfer" || from !== escrow) continue;
    const remaining = typeof to === "string" ? expected.get(to) : undefined;
    if (typeof to !== "string" || remaining === undefined || typeof event.data !== "bigint" ||
        event.data <= 0n || event.data > remaining) {
      throw new Error("Escrow transfer differs from the reviewed payout.");
    }
    expected.set(to, remaining - event.data);
  }
  if ([...expected.values()].some((remaining) => remaining !== 0n)) {
    throw new Error("The reviewed escrow payout is missing from the ledger receipt.");
  }
}
