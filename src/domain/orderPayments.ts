/**
 * Payment status types — the money axis, independent of order type (D10).
 *
 * `paymentStatus` is a DERIVED fold over the `orderPayments` settlement rows,
 * computed server-side at read time by `paymentStatusOf`. The order document
 * carries no payment flag to drift from the money. This module owns only the
 * shared types so the client tracker/board can type the badge it renders.
 */

export type Tender = "stripe" | "qerko" | "cash";

/** Derived at read time from the signed settlement rows. */
export type PaymentStatus = "unpaid" | "paid" | "refunded";

export const TENDER_LABEL_KEY: Record<Tender, string> = {
  stripe: "tender.stripe",
  qerko: "tender.qerko",
  cash: "tender.cash",
};

export const PAYMENT_STATUS_KEY: Record<PaymentStatus, string> = {
  unpaid: "payment.unpaid",
  paid: "payment.paid",
  refunded: "payment.refunded",
};
