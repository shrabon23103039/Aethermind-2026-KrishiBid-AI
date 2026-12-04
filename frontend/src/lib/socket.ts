/**
 * Simulated local event hub for Round 1 static demonstration.
 * No WebSocket or Socket.IO connections are opened.
 */

type Listener = (...args: unknown[]) => void;

const listeners = new Map<string, Set<Listener>>();

export interface LocalSocketStub {
  connected: boolean;
  on: (event: string, fn: Listener) => void;
  off: (event: string, fn: Listener) => void;
  emit: (event: string, ...args: unknown[]) => void;
  disconnect: () => void;
}

const stub: LocalSocketStub = {
  connected: false,
  on(event, fn) {
    let set = listeners.get(event);
    if (!set) {
      set = new Set();
      listeners.set(event, set);
    }
    set.add(fn);
  },
  off(event, fn) {
    listeners.get(event)?.delete(fn);
  },
  emit(event, ...args) {
    listeners.get(event)?.forEach((fn) => fn(...args));
  },
  disconnect() {
    listeners.clear();
  },
};

export function getSocket(): LocalSocketStub {
  return stub;
}

export function disconnectSocket(): void {
  stub.disconnect();
}

export function emitLocalBidUpdate(listingId: string, payload: unknown): void {
  stub.emit(`listing:${listingId}:bid`, payload);
}

export function watchListing(listingId: string, onUpdate?: () => void): () => void {
  const event = `listing:${listingId}:bid`;
  const handler = () => onUpdate?.();
  stub.on(event, handler);
  return () => stub.off(event, handler);
}
