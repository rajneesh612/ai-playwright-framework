const { Engine } = require('./engine');
const { createEventBus } = require('../events');
const { subscribeMemoryToEvents } = require('../../ai/memory');
const { subscribeReporterToEvents } = require('../reporter');
const { subscribeHealerToEvents } = require('../../ai/healer');

function createEngineWithMemory(options = {}) {
  const eventBus = options.eventBus || createEventBus();
  const memoryOptions = options.memoryOptions || {};
  const unsubscribeMemory = subscribeMemoryToEvents(eventBus, memoryOptions);

  const engine = new Engine({
    ...options,
    eventBus,
  });

  return {
    engine,
    eventBus,
    dispose() {
      unsubscribeMemory();
    },
  };
}

function createEngineWithReporter(options = {}) {
  const eventBus = options.eventBus || createEventBus();
  const reporterOptions = options.reporterOptions || {};
  const unsubscribeReporter = subscribeReporterToEvents(eventBus, reporterOptions);

  const engine = new Engine({
    ...options,
    eventBus,
  });

  return {
    engine,
    eventBus,
    dispose() {
      unsubscribeReporter();
    },
  };
}

function createEngineWithMemoryAndReporter(options = {}) {
  const eventBus = options.eventBus || createEventBus();
  const memoryOptions = options.memoryOptions || {};
  const reporterOptions = options.reporterOptions || {};

  const unsubscribeMemory = subscribeMemoryToEvents(eventBus, memoryOptions);
  const unsubscribeReporter = subscribeReporterToEvents(eventBus, reporterOptions);

  const engine = new Engine({
    ...options,
    eventBus,
  });

  return {
    engine,
    eventBus,
    dispose() {
      unsubscribeMemory();
      unsubscribeReporter();
    },
  };
}

function createEngineWithHealer(options = {}) {
  const eventBus = options.eventBus || createEventBus();
  const healerOptions = options.healerOptions || {};
  const unsubscribeHealer = subscribeHealerToEvents(eventBus, healerOptions);

  const engine = new Engine({
    ...options,
    eventBus,
  });

  return {
    engine,
    eventBus,
    dispose() {
      unsubscribeHealer();
    },
  };
}

function createEngineWithMemoryReporterAndHealer(options = {}) {
  const eventBus = options.eventBus || createEventBus();
  const memoryOptions = options.memoryOptions || {};
  const reporterOptions = options.reporterOptions || {};
  const healerOptions = options.healerOptions || {};

  const unsubscribeMemory = subscribeMemoryToEvents(eventBus, memoryOptions);
  const unsubscribeReporter = subscribeReporterToEvents(eventBus, reporterOptions);
  const unsubscribeHealer = subscribeHealerToEvents(eventBus, healerOptions);

  const engine = new Engine({
    ...options,
    eventBus,
  });

  return {
    engine,
    eventBus,
    dispose() {
      unsubscribeMemory();
      unsubscribeReporter();
      unsubscribeHealer();
    },
  };
}

module.exports = {
  Engine,
  createEngineWithMemory,
  createEngineWithReporter,
  createEngineWithMemoryAndReporter,
  createEngineWithHealer,
  createEngineWithMemoryReporterAndHealer,
};
