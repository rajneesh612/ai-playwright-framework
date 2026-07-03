class EventBus {
  constructor() {
    this.listeners = new Map();
  }

  subscribe(eventName, handler) {
    if (typeof handler !== 'function') {
      throw new Error('Event handler must be a function.');
    }

    const key = String(eventName || '*');
    if (!this.listeners.has(key)) {
      this.listeners.set(key, new Set());
    }

    const set = this.listeners.get(key);
    set.add(handler);

    return () => {
      set.delete(handler);
      if (set.size === 0) {
        this.listeners.delete(key);
      }
    };
  }

  publish(eventName, payload = {}) {
    const event = {
      name: String(eventName),
      payload,
      timestamp: new Date().toISOString(),
    };

    const exact = this.listeners.get(event.name);
    if (exact) {
      for (const handler of exact) {
        handler(event);
      }
    }

    const any = this.listeners.get('*');
    if (any) {
      for (const handler of any) {
        handler(event);
      }
    }

    return event;
  }
}

function createEventBus() {
  return new EventBus();
}

module.exports = {
  EventBus,
  createEventBus,
};
