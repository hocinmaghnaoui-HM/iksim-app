import type { GameToReactEvents, ReactToGameEvents } from "./types";

type EventMap = GameToReactEvents & ReactToGameEvents;
type Handler<T> = (payload: T) => void;

class TypedEventBus {
  private listeners = new Map<keyof EventMap, Set<Handler<unknown>>>();

  on<K extends keyof EventMap>(event: K, handler: Handler<EventMap[K]>) {
    if (!this.listeners.has(event)) this.listeners.set(event, new Set());
    this.listeners.get(event)!.add(handler as Handler<unknown>);
    return () => this.off(event, handler);
  }

  off<K extends keyof EventMap>(event: K, handler: Handler<EventMap[K]>) {
    this.listeners.get(event)?.delete(handler as Handler<unknown>);
  }

  emit<K extends keyof EventMap>(event: K, ...args: EventMap[K] extends undefined ? [] : [EventMap[K]]) {
    const payload = args[0];
    this.listeners.get(event)?.forEach(listener => listener(payload));
  }
}

export const gameEventBus = new TypedEventBus();
