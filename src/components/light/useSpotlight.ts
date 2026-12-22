import { useCallback, useEffect, useRef, type PointerEvent } from "react";

/** How far the light may travel, as shares of the portrait's width. */
interface Reach {
  /** Outside this range the light goes back to the face. */
  from: number;
  to: number;
  top: number;
  bottom: number;
  left: (low: number) => number;
  right: (low: number) => number;
}

const STACKED: Reach = { from: -0.05, to: 1.05, top: 0.12, bottom: 0.65, left: () => 0.28, right: () => 0.72 };
// Beside the headline the light keeps off the text, except low on the jacket.
const WIDE: Reach = { from: 0.04, to: 1.2, top: 0.18, bottom: 0.73, left: (low) => 0.44 - 0.16 * low, right: () => 0.725 };
const WIDE_RTL: Reach = { from: -0.2, to: 0.96, top: 0.18, bottom: 0.73, left: () => 0.28, right: (low) => 0.57 + 0.155 * low };

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

/** The light follows the pointer over the portrait and returns to the face. */
export function useSpotlight(isRTL: boolean) {
  const spotRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const portraitRef = useRef<HTMLImageElement>(null);
  const frame = useRef(0);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const rest = useCallback(() => {
    cancelAnimationFrame(frame.current);
    spotRef.current?.style.removeProperty("--lx");
    spotRef.current?.style.removeProperty("--ly");
  }, []);

  const follow = useCallback(
    (event: PointerEvent) => {
      const { clientX, clientY } = event;
      cancelAnimationFrame(frame.current);
      frame.current = requestAnimationFrame(() => {
        const spot = spotRef.current;
        const stage = stageRef.current;
        const portrait = portraitRef.current;
        if (!spot || !stage || !portrait) return;

        const box = stage.getBoundingClientRect();
        const { offsetLeft, offsetTop, offsetWidth: width } = portrait;
        const across = (clientX - box.left - offsetLeft) / width;
        const down = (clientY - box.top - offsetTop) / width;
        const wide = window.matchMedia("(min-width: 1024px)").matches;
        const reach = !wide ? STACKED : isRTL ? WIDE_RTL : WIDE;
        if (across < reach.from || across > reach.to || (!wide && down < -0.05)) {
          rest();
          return;
        }
        const y = clamp(down, reach.top, reach.bottom);
        const low = clamp((y - 0.33) / 0.25, 0, 1);
        const x = clamp(across, reach.left(low), reach.right(low));
        spot.style.setProperty("--lx", `${offsetLeft + x * width}px`);
        spot.style.setProperty("--ly", `${offsetTop + y * width}px`);
      });
    },
    [isRTL, rest]
  );

  // A finger leaves the light where it was; a mouse takes it away.
  const leave = useCallback(
    (event: PointerEvent) => {
      if (event.pointerType !== "touch") rest();
    },
    [rest]
  );

  return {
    spotRef,
    stageRef,
    portraitRef,
    handlers: { onPointerMove: follow, onPointerDown: follow, onPointerLeave: leave },
  };
}
