export class EventBus<T> {
  private listeners = new Set<(data: T) => void>();
  on(fn: (data: T) => void) {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }
  emit(data: T) {
    this.listeners.forEach((fn) => fn(data));
  }
}
