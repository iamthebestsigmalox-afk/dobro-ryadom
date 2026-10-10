import type { Dictionary } from "@/lib/i18n";
import { Badge, type Tone } from "./badge";

const productTones: Record<string, Tone> = {
  draft: "neutral",
  pending_review: "amber",
  published: "green",
  reserved: "blue",
  completed: "violet",
  expired: "neutral",
  removed: "neutral",
  blocked: "red",
};

const reservationTones: Record<string, Tone> = {
  pending: "amber",
  confirmed: "blue",
  rejected: "red",
  cancelled: "neutral",
  in_transit: "violet",
  delivered: "blue",
  completed: "green",
  expired: "neutral",
};

const deliveryTones: Record<string, Tone> = {
  open: "amber",
  assigned: "blue",
  picked_up: "violet",
  delivered: "green",
  cancelled: "neutral",
};

const orgTones: Record<string, Tone> = { pending: "amber", verified: "green", rejected: "red", suspended: "red" };
const complaintTones: Record<string, Tone> = { open: "red", in_review: "amber", resolved: "green", dismissed: "neutral" };

type Kind = "product" | "reservation" | "delivery" | "org" | "complaint";

export function StatusBadge({ kind, status, t }: { kind: Kind; status: string; t: Dictionary }) {
  const map = {
    product: [productTones, t.productStatus],
    reservation: [reservationTones, t.reservationStatus],
    delivery: [deliveryTones, t.deliveryStatus],
    org: [orgTones, t.orgStatus],
    complaint: [complaintTones, t.complaintStatus],
  } as const;
  const [tones, labels] = map[kind];
  return <Badge tone={tones[status] ?? "neutral"}>{(labels as Record<string, string>)[status] ?? status}</Badge>;
}
