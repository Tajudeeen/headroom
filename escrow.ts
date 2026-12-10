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
