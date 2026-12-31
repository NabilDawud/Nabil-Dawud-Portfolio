/**
 * Which silent loop may play. One at a time, on the whole page: the card under
 * the pointer or the keyboard first, else the cards in view, one after the
 * other.
 */
export interface Loop {
  play(): void;
  pause(): void;
}

/** A card that only passes by, under the pointer or while scrolling, should download nothing. */
export const REST_MS = 150;

const remove = (list: Loop[], loop: Loop) => {
  const at = list.indexOf(loop);
  if (at >= 0) list.splice(at, 1);
};

export function createLoops() {
  /** Under the pointer or the keyboard, the newest first. */
  const near: Loop[] = [];
  /** In view, in the order of their turns. */
  const inView: Loop[] = [];
  const listeners = new Set<() => void>();
  const holdListeners = new Set<() => void>();
  /** Has the turn; it plays, or it starts in a moment. */
  let playing: Loop | undefined;
  let start: ReturnType<typeof setTimeout> | undefined;
  let holds = 0;
  let stopped = false;

  const next = () => (stopped || holds > 0 ? undefined : (near[0] ?? inView[0]));
  const update = () => {
    const loop = next();
    if (loop === playing) return;
    clearTimeout(start);
    playing?.pause();
    playing = loop;
    if (!loop) return;
    // A card in view starts a moment later: it may only pass by, or be the second one of a
    // row that is just leaving the screen, which gets the turn only to lose it.
    if (near.includes(loop)) loop.play();
    else start = setTimeout(() => loop.play(), REST_MS);
  };

  return {
    /** The light of a card is open. `now` when the pointer or the keyboard is on it. */
    want(loop: Loop, now = false) {
      remove(near, loop);
      if (now) near.unshift(loop);
      else if (!inView.includes(loop)) inView.push(loop);
      update();
    },
    leave(loop: Loop) {
      remove(near, loop);
      remove(inView, loop);
      update();
    },
    ended(loop: Loop) {
      if (inView.includes(loop)) {
        remove(inView, loop);
        inView.push(loop);
      }
      if (next() === loop) loop.play();
      else update();
    },
    /** A film is open. Call the result when it is closed. */
    hold(): () => void {
      holds++;
      update();
      holdListeners.forEach((listener) => listener());
      let released = false;
      return () => {
        if (released) return;
        released = true;
        holds--;
        update();
      };
    },
    /** Runs `listener` each time a film opens, until the result is called. */
    whenHeld(listener: () => void): () => void {
      holdListeners.add(listener);
      return () => void holdListeners.delete(listener);
    },
    /** The visitor's button, for all cards until the page is loaded again. */
    toggle() {
      stopped = !stopped;
      update();
      listeners.forEach((listener) => listener());
    },
    stopped: () => stopped,
    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
}

export const loops = createLoops();
