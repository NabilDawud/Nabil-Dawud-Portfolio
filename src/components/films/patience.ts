/**
 * How long a film is stuck. The seconds count only while it waits for its next
 * pictures: they stand still while the visitor pauses, and begin again from
 * zero when the film plays.
 */
export type Waiting = "no" | "loading" | "slow";

/** From here on the visitor hears that the internet is slow. The film goes on loading. */
const SLOW_SECONDS = 15;
/** Nobody should download longer than this without seeing anything. */
const GIVE_UP_SECONDS = 60;

export function createPatience(show: (waiting: Waiting) => void) {
  let seconds = 0;
  let clock: ReturnType<typeof setInterval> | undefined;

  const rest = () => {
    clearInterval(clock);
    clock = undefined;
    show("no");
  };

  return {
    /** The film is stuck, until one of the other two is called. */
    wait(giveUp: () => void) {
      if (clock !== undefined) return;
      show(seconds < SLOW_SECONDS ? "loading" : "slow");
      clock = setInterval(() => {
        seconds++;
        if (seconds === SLOW_SECONDS) show("slow");
        if (seconds === GIVE_UP_SECONDS) giveUp();
      }, 1000);
    },
    /** The visitor pauses, or the film only twitches. */
    rest,
    /** The film plays, or it is over. */
    clear() {
      rest();
      seconds = 0;
    },
  };
}
