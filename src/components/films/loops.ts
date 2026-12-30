/**
 * Which silent loop may play. One at a time, on the whole page: the card under
 * the pointer or the keyboard first, else the cards in view, one after the
 * other.
 */
export interface Loop {
  play(): void;
  pause(): void;
}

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
  let playing: Loop | undefined;
  let holds = 0;
  let stopped = false;

  const next = () => (stopped || holds > 0 ? undefined : (near[0] ?? inView[0]));
  const update = () => {
    const loop = next();
    if (loop === playing) return;
    playing?.pause();
    playing = loop;
    loop?.play();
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
      let released = false;
      return () => {
        if (released) return;
        released = true;
        holds--;
        update();
      };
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
