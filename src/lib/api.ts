/**
 * Typed Convex API surface.
 *
 * The one place that knows the backend function ids and their argument/return
 * shapes. Screens call `api.<group>.<name>(…)` — never raw `convex.mutation`.
 * Keeping the whole contract here means a backend rename is a single-file change
 * and the compiler catches a bad call site everywhere at once.
 *
 * The raw `convex/react` hooks are intentionally NOT used directly: the backend
 * ids are untyped strings, and a live-query layer belongs in a dedicated hook
 * file (lib/hooks), not scattered through components. This file is the seam
 * between "the network" and "the app".
 */
import { useMutation, useQuery } from "convex/react";
import type { FunctionReference } from "convex/server";

export type { FunctionReference };

// ── Data types (mirror convex/schema.ts + the row shapes the fns return) ───────

export interface Category {
  _id: string;
  name: string;
  displayName: string;
  sortOrder: number;
  isActive: boolean;
}

export interface MenuItem {
  _id: string;
  name: string;
  description?: string;
  price: number; // CZK, VAT-inclusive
  categoryId: string;
  isAvailable: boolean;
  sortOrder: number;
  imageUrl?: string;
  nameLocal?: string;
  nameChinese?: string;
  signatureEmoji?: string;
  allergenNumbers?: number[];
  quantity?: string;
  isSweet?: boolean;
  isFeatured?: boolean;
  isGlutenFree?: boolean;
  optionGroups?: {
    key: string;
    label?: string;
    values: string[];
    required: boolean;
    multi?: boolean;
  }[];
}

export interface OrderItem {
  menuItemId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  selectedModifiers?: {
    noodleType?: string;
    temperature?: string;
    spiceLevel?: string;
    brothType?: string;
    fryingDegree?: string;
    sugarLevel?: string;
    addOns?: string[];
  };
  note?: string;
}

export type OrderStatus =
  | "active"
  | "submitted"
  | "preparing"
  | "ready"
  | "served"
  | "completed"
  | "cancelled";

export type OrderType = "dine_in" | "preorder" | "delivery" | "retail";
export type Fulfilment = "eat_in" | "takeaway";
export type Tender = "stripe" | "qerko" | "cash";
export type PaymentStatus = "unpaid" | "paid" | "refunded";

export interface CustomerOrder {
  _id: string;
  sessionId: string;
  status: OrderStatus;
  items: OrderItem[];
  subtotal: number;
  tax: number;
  total: number;
  tableNumber?: string;
  tableId?: string;
  orderType: OrderType;
  fulfilment: Fulfilment;
  dueAt: number;
  contact?: { name: string; phone?: string; email?: string };
  address?: { line1: string; city: string; postcode: string; note?: string };
  source?: "qr" | "staff" | "online";
  paymentStatus?: PaymentStatus;
  paymentMethod?: Tender;
  paymentIntentId?: string;
  paidAt?: number;
  dailyNumber?: number;
  dayKey?: string;
  channel?: "main" | "special";
  createdAt: number;
  updatedAt?: number;
  notes?: string;
}

// ── Function references (the network contract) ──────────────────────────────────

const q = (id: string): FunctionReference<"query", "public"> => ({ fn: id } as any);
const m = (id: string): FunctionReference<"mutation", "public"> => ({ fn: id } as any);
const a = (id: string): FunctionReference<"action", "public"> => ({ fn: id } as any);

export const api = {
  menu: {
    getFullMenu: q("menu:getFullMenu"),
    getCategories: q("menu:getCategories"),
  },
  orders: {
    getOrder: q("orders:getOrder"),
    getOrderById: q("orders:getOrderById"),
    getLatestForSession: q("orders:getLatestForSession"),
    boardQuery: q("orders:boardQuery"),
    createOrder: m("orders:createOrder"),
    addItemToOrder: m("orders:addItemToOrder"),
    updateItemQuantity: m("orders:updateItemQuantity"),
    removeItemFromOrder: m("orders:removeItemFromOrder"),
    submitOrder: m("orders:submitOrder"),
    cancelOrder: m("orders:cancelOrder"),
    clearOrder: m("orders:clearOrder"),
  },
  kds: {
    listKitchen: q("kds:listKitchen"),
    advance: m("kds:advance"),
    complete: m("kds:complete"),
  },
  payments: {
    createPaymentIntent: a("payments:createPaymentIntent"),
    refundOrder: a("payments:refundOrder"),
  },
  auth: {
    login: m("auth:login"),
    logout: m("auth:logout"),
    validateSession: q("auth:validateSession"),
    getCurrentUser: q("auth:getCurrentUser"),
  },
};

// ── Typed React hooks (the seam components actually call) ─────────────────────────

export function useFullMenu() {
  return useQuery(api.menu.getFullMenu as any) as Category[] | null | undefined;
}

export function useActiveOrder(sessionId: string | null) {
  return useQuery(api.orders.getOrder as any, sessionId ? { sessionId } : ("skip" as any)) as
    | CustomerOrder
    | null
    | undefined;
}

export function useOrder(orderId: string | null) {
  return useQuery(api.orders.getOrderById as any, orderId ? { orderId } : ("skip" as any)) as
    | CustomerOrder
    | null
    | undefined;
}

export function useLatestOrder(sessionId: string | null) {
  return useQuery(api.orders.getLatestForSession as any, sessionId ? { sessionId } : ("skip" as any)) as
    | CustomerOrder
    | null
    | undefined;
}

export function useKitchenBoard(_token: string | null) {
  return useQuery(api.kds.listKitchen as any) as KitTicket[] | null | undefined;
}

export function useBoardQuery(token: string | null) {
  return useQuery(api.orders.boardQuery as any, token ? { token } : ("skip" as any)) as
    | BoardFeed
    | null
    | undefined;
}

export const useLogin = () => useMutation(api.auth.login as any);
export const useLogout = () => useMutation(api.auth.logout as any);
export const useCreateOrder = () => useMutation(api.orders.createOrder as any);
export const useAddItem = () => useMutation(api.orders.addItemToOrder as any);
export const useUpdateQty = () => useMutation(api.orders.updateItemQuantity as any);
export const useRemoveItem = () => useMutation(api.orders.removeItemFromOrder as any);
export const useSubmitOrder = () => useMutation(api.orders.submitOrder as any);
export const useCancelOrder = () => useMutation(api.orders.cancelOrder as any);
export const useClearOrder = () => useMutation(api.orders.clearOrder as any);
export const useAdvance = () => useMutation(api.kds.advance as any);
export const useComplete = () => useMutation(api.kds.complete as any);
export const useRefund = () => useMutation(api.payments.refundOrder as any);
export const useCreatePaymentIntent = () => useMutation(api.payments.createPaymentIntent as any);

// ── Board/kitchen view types (projected shapes the fns return) ─────────────────────

export interface KitTicket {
  _id: string;
  tableNumber: string | null;
  source: string;
  orderType: OrderType;
  fulfilment: Fulfilment;
  dueAt: number;
  holdState: "held" | "queued" | "overdue";
  kdsStatus: "preparing" | "ready" | "served" | null;
  paymentStatus: PaymentStatus;
  paymentMethod: Tender | null;
  dailyNumber: number | null;
  channel: string;
  items: { name: string; quantity: number; note: string | null }[];
  total: number;
  createdAt: number;
}

export interface BoardOrder {
  _id: string;
  dailyNumber: number | null;
  orderType: OrderType;
  fulfilment: Fulfilment;
  dueAt: number;
  state: string;
  urgency: "later" | "soon" | "now" | "overdue";
  tableNumber: string | null;
  contact: { name: string; phone?: string } | null;
  total: number;
  paymentStatus: PaymentStatus;
  paymentMethod: Tender | null;
  itemCount: number;
  createdAt: number;
}

export interface BoardFeed {
  now: number;
  leadMinutes: number;
  role: string;
  orders: BoardOrder[];
  summary: {
    open: number;
    overdue: number;
    dueThisHour: number;
    settledToday: number;
    outstanding: number;
  };
}
