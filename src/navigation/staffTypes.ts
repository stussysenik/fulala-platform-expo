/**
 * Staff navigation param lists.
 *
 * The staff stack is hierarchical — board home, drill into an order — so the
 * only param is the order id on the detail screen. Keeping it here means the
 * board and the detail import one source of truth for the route shape.
 */
export type StaffStackParamList = {
  Board: undefined;
  OrderDetail: { orderId: string };
};
