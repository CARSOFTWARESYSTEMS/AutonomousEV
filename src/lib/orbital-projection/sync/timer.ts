// Repeating timers that keep their rate in a background tab. Browsers throttle setInterval in hidden
// pages (to 1 Hz, and further after minutes), which would starve display clients whenever Mission Control
// is not the front tab. A dedicated worker's timers are not throttled that way, so the console's publish and
// heartbeat ticks come from one; without Worker support (tests, old browsers) setInterval is used.

const SRC = "const t={};onmessage=e=>{const d=e.data;if(d.ms)t[d.id]=setInterval(()=>postMessage(d.id),d.ms);else{clearInterval(t[d.id]);delete t[d.id];}}";
let worker: Worker | null | undefined;
let nextId = 1;
const handlers = new Map<number, () => void>();

function getWorker(): Worker | null {
  if (worker !== undefined) return worker;
  worker = null;
  try {
    if (typeof Worker !== "undefined" && typeof Blob !== "undefined" && typeof URL !== "undefined" && typeof URL.createObjectURL === "function") {
      const url = URL.createObjectURL(new Blob([SRC], { type: "text/javascript" }));
      const w = new Worker(url);
      w.onmessage = (e: MessageEvent<number>) => handlers.get(e.data)?.();
      w.onerror = () => {
        // A CSP or sandbox that blocks blob workers: fall back for timers created after this.
        worker = null;
      };
      worker = w;
    }
  } catch {
    worker = null;
  }
  return worker;
}

/** Call `fn` every `ms` milliseconds; returns a cancel function. */
export function every(ms: number, fn: () => void): () => void {
  const w = getWorker();
  if (!w) {
    const t = setInterval(fn, ms);
    return () => clearInterval(t);
  }
  const id = nextId++;
  handlers.set(id, fn);
  w.postMessage({ id, ms });
  return () => {
    handlers.delete(id);
    w.postMessage({ id, ms: 0 });
  };
}
