/**
 * The order rules shown in the storefront demo, as plain data and functions.
 * They follow the real system: stock leaves the shelf when the order is placed,
 * and comes back only through a clear step.
 */
export type OrderStatus =
  | "PendingReview"
  | "Processing"
  | "Shipped"
  | "Delivered"
  | "Completed"
  | "Cancelled"
  | "Rejected"
  | "Returned";
export type PaymentStatus = "ProofSubmitted" | "Paid" | "ProofRejected";
export type StockStatus = "Reserved" | "AwaitingReturn" | "Restored" | "NotRestockable";
export type RefundStatus = "RNone" | "RefundPending" | "Refunded";

export type OrderAction =
  | "place"
  | "accept"
  | "reject"
  | "cancel"
  | "resend"
  | "expire"
  | "ship"
  | "deliver"
  | "refuse"
  | "confirm"
  | "ret"
  | "good"
  | "bad"
  | "refund";

export interface OrderState {
  order: OrderStatus | null;
  payment: PaymentStatus | null;
  stock: StockStatus | null;
  refund: RefundStatus | null;
  /** Bags on the shelf. */
  shelf: number;
  /** The step that led here; picks the explanation text. */
  last: OrderAction | "start";
  /** The rejection is final. */
  expired: boolean;
  /** Furthest step on the normal path, -1 before the order exists. */
  reached: number;
}

/** Huda has one bag left. */
export const SHELF_SIZE = 1;

/** The path of an order when nothing goes wrong. */
export const ORDER_PATH: OrderStatus[] = ["PendingReview", "Processing", "Shipped", "Delivered", "Completed"];

export const START: OrderState = {
  order: null,
  payment: null,
  stock: null,
  refund: null,
  shelf: SHELF_SIZE,
  last: "start",
  expired: false,
  reached: -1,
};

const FROM_ORDER: Record<OrderStatus, OrderAction[]> = {
  PendingReview: ["accept", "reject", "cancel"],
  Processing: ["ship"],
  Shipped: ["deliver", "refuse"],
  Delivered: ["confirm", "ret"],
  Rejected: ["resend", "expire"],
  Completed: [],
  Cancelled: [],
  Returned: [],
};

/** What can happen next. An empty list means the order is finished. */
export function nextActions(state: OrderState): OrderAction[] {
  if (state.order === null) return ["place"];
  const actions =
    state.stock === "AwaitingReturn"
      ? (["good", "bad"] satisfies OrderAction[])
      : state.order === "Rejected" && state.expired
        ? []
        : FROM_ORDER[state.order];
  return state.refund === "RefundPending" ? [...actions, "refund"] : [...actions];
}

const EFFECTS: Record<OrderAction, (s: OrderState) => Partial<OrderState>> = {
  place: (s) => ({ order: "PendingReview", payment: "ProofSubmitted", stock: "Reserved", refund: "RNone", shelf: s.shelf - 1 }),
  accept: () => ({ order: "Processing", payment: "Paid" }),
  reject: (s) => ({ order: "Rejected", payment: "ProofRejected", stock: "Restored", shelf: s.shelf + 1 }),
  cancel: (s) => ({ order: "Cancelled", stock: "Restored", refund: "RefundPending", shelf: s.shelf + 1 }),
  resend: (s) => ({ order: "PendingReview", payment: "ProofSubmitted", stock: "Reserved", shelf: s.shelf - 1 }),
  expire: () => ({ expired: true }),
  ship: () => ({ order: "Shipped" }),
  deliver: () => ({ order: "Delivered" }),
  refuse: () => ({ order: "Cancelled", stock: "AwaitingReturn", refund: "RefundPending" }),
  confirm: () => ({ order: "Completed" }),
  ret: () => ({ order: "Returned", stock: "AwaitingReturn", refund: "RefundPending" }),
  good: (s) => ({ stock: "Restored", shelf: s.shelf + 1 }),
  bad: () => ({ stock: "NotRestockable" }),
  refund: () => ({ refund: "Refunded" }),
};

/** Apply a step. A step that is not allowed now changes nothing. */
export function applyAction(state: OrderState, action: OrderAction): OrderState {
  if (!nextActions(state).includes(action)) return state;
  const next: OrderState = { ...state, ...EFFECTS[action](state), last: action };
  const step = next.order === null ? -1 : ORDER_PATH.indexOf(next.order);
  return { ...next, reached: step >= 0 ? step : state.reached };
}
