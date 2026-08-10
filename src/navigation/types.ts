/**
 * Shared navigation param lists.
 *
 * The root native stack owns the screens that must be reachable from inside the
 * guest tabs (ItemDetail, Checkout) — a tab can only push onto its own parent
 * stack. The guest tabs own Menu/Cart/Tracker. Keeping the lists here means a
 * screen file imports its params instead of re-declaring them, and the compiler
 * catches a bad `navigate` call everywhere at once.
 */
import type { MenuItem } from "../lib/api";
import type { OrderType } from "../domain/orderType";

/** Fields the cart hands checkout: the chosen type, the table (dine_in), or the
 *  guest's contact (preorder/delivery/retail). Checkout turns these into the
 *  typed active order via createOrder(shape). */
export type CheckoutParams = {
  orderType: OrderType;
  tableNumber?: string;
  contact?: { name: string; phone?: string };
};

export type RootStackParamList = {
  Guest: undefined;
  ItemDetail: { itemId: string };
  Checkout: CheckoutParams;
  Login: undefined;
};

export type GuestTabParamList = {
  Menu: undefined;
  Cart: undefined;
  Track: undefined;
};

/** A menu item resolved for the detail screen (the live query result). */
export type MenuItemDetail = MenuItem;
