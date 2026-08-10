/**
 * Order types — how an order ENTERS the restaurant. Ported verbatim from web.
 *
 * The axis this module owns is deliberately *not* the payment axis. An order
 * type says where the guest is and what the promise is; a tender (stripe /
 * qerko / cash) says how the money arrived. Nothing here branches on tender.
 */
import type { PaymentStatus } from "./orderPayments";

export type OrderType = "dine_in" | "preorder" | "delivery" | "retail";

export const ORDER_TYPES: readonly OrderType[] = ["dine_in", "preorder", "delivery", "retail"];

/** Where the food is eaten. A flag on the order, never a fifth order type (D13). */
export type Fulfilment = "eat_in" | "takeaway";

export const DEFAULT_FULFILMENT: Record<OrderType, Fulfilment> = {
  dine_in: "eat_in",
  preorder: "eat_in",
  delivery: "takeaway",
  retail: "takeaway",
};

const FORCED_FULFILMENT: Partial<Record<OrderType, Fulfilment>> = {
  delivery: "takeaway",
};

export function requiresPaymentBeforePrepare(orderType: OrderType): boolean {
  return orderType !== "dine_in";
}

export function heldForPayment(orderType: OrderType, paymentStatus: PaymentStatus): boolean {
  return requiresPaymentBeforePrepare(orderType) && paymentStatus !== "paid";
}

export interface OrderContact {
  name: string;
  phone?: string;
  email?: string;
}

export interface OrderAddress {
  line1: string;
  city: string;
  postcode: string;
  note?: string;
}

export interface OrderShapeInput {
  orderType: OrderType;
  createdAt: number;
  tableId?: string;
  dueAt?: number;
  fulfilment?: Fulfilment;
  contact?: OrderContact;
  address?: OrderAddress;
}

export interface OrderShape {
  orderType: OrderType;
  fulfilment: Fulfilment;
  dueAt: number;
  tableId?: string;
  contact?: OrderContact;
  address?: OrderAddress;
}

export type OrderShapeErrorCode = "missing_field" | "illegal_value" | "due_in_past";

export interface OrderShapeError {
  code: OrderShapeErrorCode;
  field: string;
  message: string;
}

export type OrderShapeResult = { ok: true; value: OrderShape } | { ok: false; error: OrderShapeError };

const REQUIRED_FIELDS: Record<OrderType, readonly string[]> = {
  dine_in: ["tableId"],
  preorder: ["dueAt", "contact"],
  delivery: ["dueAt", "contact", "contact.phone", "address"],
  retail: ["contact"],
};

function fieldPresent(input: OrderShapeInput, path: string): boolean {
  switch (path) {
    case "tableId":
      return typeof input.tableId === "string" && input.tableId.length > 0;
    case "dueAt":
      return typeof input.dueAt === "number" && Number.isFinite(input.dueAt);
    case "contact":
      return !!input.contact && input.contact.name.trim().length > 0;
    case "contact.phone":
      return !!input.contact?.phone && input.contact.phone.trim().length > 0;
    case "address":
      return !!input.address && input.address.line1.trim().length > 0;
    default:
      return false;
  }
}

function fail(code: OrderShapeErrorCode, field: string, message: string): OrderShapeResult {
  return { ok: false, error: { code, field, message } };
}

export function validateOrderShape(input: OrderShapeInput): OrderShapeResult {
  const { orderType, createdAt } = input;
  if (!ORDER_TYPES.includes(orderType)) {
    return fail("illegal_value", "orderType", `Unknown order type "${orderType}"`);
  }
  for (const path of REQUIRED_FIELDS[orderType]) {
    if (!fieldPresent(input, path)) {
      return fail("missing_field", path, `${orderType} requires ${path}`);
    }
  }
  const forced = FORCED_FULFILMENT[orderType];
  if (forced && input.fulfilment && input.fulfilment !== forced) {
    return fail("illegal_value", "fulfilment", `${orderType} is always ${forced}, not ${input.fulfilment}`);
  }
  const fulfilment = forced ?? input.fulfilment ?? DEFAULT_FULFILMENT[orderType];
  const dueAt = orderType === "dine_in" ? createdAt : (input.dueAt ?? createdAt);
  if (dueAt < createdAt) {
    return fail("due_in_past", "dueAt", `dueAt ${dueAt} precedes createdAt ${createdAt}`);
  }
  return { ok: true, value: { orderType, fulfilment, dueAt, tableId: input.tableId, contact: input.contact, address: input.address } };
}

export type HoldState = "held" | "queued" | "overdue";

export function kitchenHoldState(dueAt: number, now: number, leadMinutes: number): HoldState {
  if (dueAt < now) return "overdue";
  return dueAt - now > leadMinutes * 60_000 ? "held" : "queued";
}

export const ORDER_TYPE_LABEL_KEY = {
  dine_in: "order.type.dine_in",
  preorder: "order.type.preorder",
  delivery: "order.type.delivery",
  retail: "order.type.retail",
} as const satisfies Record<OrderType, string>;
