const { createMemoryRepository } = require('./memory-repository');
const { EngineEvents, HealerEvents } = require('../../core/events');

function toScenarioId(name) {
  return String(name || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

function subscribeMemoryToEvents(eventBus, options = {}) {
  const memoryRepository = options.memoryRepository || createMemoryRepository(options);
  const unsubs = [];

  unsubs.push(
    eventBus.subscribe(EngineEvents.RUN_COMPLETED, (event) => {
      memoryRepository.recordExecution({
        type: 'plan',
        ...event.payload,
      });
    })
  );

  unsubs.push(
    eventBus.subscribe(EngineEvents.STEP_COMPLETED, (event) => {
      memoryRepository.recordExecution({
        type: 'step',
        ...event.payload,
      });
    })
  );

  unsubs.push(
    eventBus.subscribe(EngineEvents.STEP_FAILED, (event) => {
      memoryRepository.recordExecution({
        type: 'step',
        ...event.payload,
      });
    })
  );

  unsubs.push(
    eventBus.subscribe(EngineEvents.SCENARIO_STATUS_UPDATED, (event) => {
      const payload = event.payload || {};
      memoryRepository.upsertScenarioStatus({
        scenarioId: payload.scenarioId || toScenarioId(payload.name || ''),
        ...payload,
      });
    })
  );

  unsubs.push(
    eventBus.subscribe(HealerEvents.HEALED_LOCATOR_UPDATED, (event) => {
      const payload = event.payload || {};
      const healedLocator = payload.healedLocator || {};

      if (!healedLocator.page || !healedLocator.key) {
        return;
      }

      memoryRepository.upsertHealedLocator({
        page: healedLocator.page,
        key: healedLocator.key,
        original: healedLocator.original || null,
        healed: healedLocator.healed || null,
        strategy: payload.strategy || null,
        sourceEvent: payload.sourceEvent || null,
        lastStepId: payload.stepId || null,
      });
    })
  );

  return () => {
    for (const unsub of unsubs) {
      unsub();
    }
  };
}

module.exports = {
  subscribeMemoryToEvents,
};
