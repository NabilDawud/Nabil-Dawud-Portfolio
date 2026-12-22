export interface Mote {
  /** 0 to 1 across and down the lit area. */
  x: number;
  y: number;
  size: number;
  opacity: number;
  seconds: number;
  delay: number;
}

/**
 * Dust in the beam. The numbers come from a fixed seed, so the server and the
 * browser draw the same picture.
 */
export function dust(count: number, seed: number): Mote[] {
  let state = seed;
  const next = (min: number, max: number) => {
    state = (state * 48271) % 2147483647;
    return min + (state / 2147483647) * (max - min);
  };
  const round = (value: number, digits: number) => Number(value.toFixed(digits));
  return Array.from({ length: count }, () => {
    const seconds = round(next(9, 17), 1);
    return {
      x: round(next(0, 1), 3),
      y: round(next(0, 1), 3),
      size: [2, 2, 2.5, 3, 3.5][Math.floor(next(0, 5))],
      opacity: round(next(0.25, 0.8), 2),
      seconds,
      delay: -round(next(0, seconds), 1),
    };
  });
}
