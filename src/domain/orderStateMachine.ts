/**
 * Order state machine — ported verbatim from the web app.
 *
 * One lifecycle, typed (CANON law 5). Every order type walks the same states and
 * may skip one (retail skips `preparing`), never invent one. Illegal transitions
 * throw. Pure TS — identical rules run here (the tracker/board), in the Convex
 * mutations (authoritative), and in unit tests.
 */
import type { OrderType } from "./orderType";

export type OrderStatus =
  | "active"
  | "submitted"
  | "preparing"
  | "ready"
  | "served"
  | "completed"
  | "cancelled";

export const ORDER_STATUSES: readonly OrderStatus[] = [
  "active",
  "submitted",
  "preparing",
  "ready",
  "served",
  "completed",
  "cancelled",
];

/** The states a ticket can sit in on the kitchen board / tracker. */
export type KdsStatus = "preparing" | "ready" | "served";

export type ProjectedStatus = OrderStatus;

const BASE_TRANSITIONS: Record<string, OrderStatus> = {
  active: "submitted",
  submitted: "preparing",
  preparing: "ready",
  ready: "served",
  served: "completed",
};

/** Per-type states to skip on the way through. */
export const SKIPPED_STATES: Partial<Record<OrderType, OrderStatus[]>> = {
  // Retail is a pick ticket — never cooked. Goes submitted→ready in one move.
  retail: ["preparing"],
  // Delivery hands off once ready — no "served at table" moment.
  delivery: ["served"],
};

export function projectStatus(status: OrderStatus, kdsStatus?: KdsStatus | null): ProjectedStatus {
  // The kitchen stages live `under` submitted: a submitted order with a kdsStatus
  // of `ready` is projected as `ready`. Once completed/cancelled, that's the state.
  if (status === "completed" || status === "cancelled") return status;
  if (status === "submitted" && kdsStatus) return kdsStatus;
  return status;
}

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  if (from === to) return true;
  if (from === "completed" || from === "cancelled") return false;
  // Cancellation is allowed from any pre-served state. (completed/cancelled
  // from-states already returned above, so only `served` blocks here.)
  if (to === "cancelled") return from !== "served";
  return BASE_TRANSITIONS[from] === to;
}

export function canTransitionForType(orderType: OrderType, from: ProjectedStatus, to: OrderStatus): boolean {
  if (to === "cancelled") {
    return from !== "served" && from !== "completed" && from !== "cancelled";
  }
  const skipped = SKIPPED_STATES[orderType] ?? [];
  let cur = from;
  // Walk the base chain, skipping this type's skipped states, until we either
  // land on `to` (allowed) or pass it (not allowed).
  const order: OrderStatus[] = ["active", "submitted", "preparing", "ready", "served", "completed"];
  const start = order.indexOf(cur);
  for (let i = start + 1; i < order.length; i++) {
    const s = order[i];
    if (skipped.includes(s)) continue;
    if (s === to) return true;
    if (s === cur) continue;
    cur = s;
    if (s === to) return true;
  }
  return false;
}

export function assertTransitionForType(orderType: OrderType, from: ProjectedStatus, to: OrderStatus): void {
  if (!canTransitionForType(orderType, from, to)) {
    throw new Error(`Illegal transition for ${orderType}: ${from} → ${to}`);
  }
}

export function nextStatus(orderType: OrderType, from: ProjectedStatus): OrderStatus | null {
  const skipped = SKIPPED_STATES[orderType] ?? [];
  const order: OrderStatus[] = ["submitted", "preparing", "ready", "served", "completed"];
  const start = order.indexOf(from as OrderStatus);
  for (let i = start + 1; i < order.length; i++) {
    const s = order[i];
    if (skipped.includes(s)) continue;
    return s;
  }
  return null;
}

export function isTerminal(status: OrderStatus): boolean {
  return status === "completed" || status === "cancelled";
}

/** Human stage label key, looked up from i18n. */
export function stageLabelKey(status: ProjectedStatus): string {
  switch (status) {
    case "submitted":
      return "order.status.submitted";
    case "preparing":
      return "order.status.preparing";
    case "ready":
      return "order.status.ready";
    case "served":
      return "order.status.served";
    case "completed":
      return "order.status.completed";
    case "cancelled":
      return "order.status.cancelled";
    default:
      return "order.status.active";
  }
}
