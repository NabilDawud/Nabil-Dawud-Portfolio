/**
 * The rules of the booking demo, as plain data and functions. They follow Mishwar's outbox: a booking stays on the
 * phone until the server has saved it, and the server recognises one that arrives a second time.
 */
export type BookingAction =
  | "disconnect"
  | "connect"
  | "book"
  /** The internet returns only for a moment: the booking arrives, the answer does not. */
  | "flicker"
  | "restart";

export interface BookingState {
  online: boolean;
  /** What Rana's phone says about her booking. */
  phone: "none" | "waiting" | "confirmed";
  /** Bookings on the server. */
  saved: number;
  /** How often the booking has arrived at the server. */
  sent: number;
  /** Free seats in Sami's car. */
  seats: number;
  /** What happened last; picks the explanation text. */
  last: "start" | "offline" | "online" | "waiting" | "confirmed" | "sentItself" | "answerLost" | "sentAgain";
}

const SEATS = 3;

export const START: BookingState = { online: true, phone: "none", saved: 0, sent: 0, seats: SEATS, last: "start" };

/** The booking arrives at the server, which saves it only the first time. */
const arrive = (state: BookingState) => ({ saved: 1, sent: state.sent + 1, seats: SEATS - 1 });

/** The buttons to offer now, the best one first. */
export function nextActions({ online, phone, saved }: BookingState): BookingAction[] {
  if (phone === "confirmed") return ["restart"];
  if (phone === "waiting") return saved === 0 ? ["connect", "flicker", "restart"] : ["connect", "restart"];
  return online ? ["disconnect", "book"] : ["book", "connect"];
}

/** Apply a step. A step that is not possible now changes nothing. */
export function applyAction(state: BookingState, action: BookingAction): BookingState {
  const { online, phone, saved } = state;
  switch (action) {
    case "disconnect":
      if (!online) return state;
      return { ...state, online: false, last: phone === "none" ? "offline" : state.last };
    case "connect":
      if (online) return state;
      if (phone === "waiting") {
        return { ...arrive(state), online: true, phone: "confirmed", last: saved === 0 ? "sentItself" : "sentAgain" };
      }
      return { ...state, online: true, last: phone === "none" ? "online" : state.last };
    case "book":
      if (phone !== "none") return state;
      return online
        ? { ...arrive(state), online, phone: "confirmed", last: "confirmed" }
        : { ...state, phone: "waiting", last: "waiting" };
    case "flicker":
      if (online || phone !== "waiting" || saved > 0) return state;
      return { ...arrive(state), online, phone, last: "answerLost" };
    case "restart":
      return START;
  }
}
