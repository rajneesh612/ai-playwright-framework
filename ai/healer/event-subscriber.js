const { EngineEvents, HealerEvents } = require('../../core/events');

function defaultStrategyResolver(options = {}) {
  const strategies = Array.isArray(options.recoveryStrategies) ? options.recoveryStrategies : [];

  return strategies;
}

function normalizeFailureEvent(event) {
  const payload = event.payload || {};

  return {
    sourceEvent: event.name,
    stepId: payload.stepId || null,
    page: payload.page || null,
    action: payload.action || null,
    error: payload.error || null,
    durationMs: payload.durationMs || null,
    startedAt: payload.startedAt || null,
    finishedAt: payload.finishedAt || null,
    data: payload.data || null,
  };
}

async function runStrategies(eventBus, failureContext, strategies) {
  for (const strategy of strategies) {
    eventBus.publish(HealerEvents.RECOVERY_ATTEMPTED, {
      ...failureContext,
      strategy: strategy.name || 'anonymous-strategy',
    });

    const result = await strategy(failureContext);
    if (!result || !result.recovered) {
      continue;
    }

    eventBus.publish(HealerEvents.RECOVERY_COMPLETED, {
      ...failureContext,
      strategy: result.strategy || strategy.name || 'anonymous-strategy',
      recovery: result,
    });

    if (result.healedLocator) {
      eventBus.publish(HealerEvents.HEALED_LOCATOR_UPDATED, {
        ...failureContext,
        healedLocator: result.healedLocator,
      });
    }

    return result;
  }

  const failure = {
    ...failureContext,
    strategy: null,
    reason: 'No recovery strategy succeeded.',
  };

  eventBus.publish(HealerEvents.RECOVERY_FAILED, failure);
  return { recovered: false, ...failure };
}

function subscribeHealerToEvents(eventBus, options = {}) {
  const strategies = defaultStrategyResolver(options);
  const unsubs = [];

  unsubs.push(
    eventBus.subscribe(EngineEvents.STEP_FAILED, (event) => {
      const failureContext = normalizeFailureEvent(event);

      eventBus.publish(HealerEvents.RECOVERY_REQUESTED, {
        ...failureContext,
        strategyCount: strategies.length,
      });

      void runStrategies(eventBus, failureContext, strategies).catch((error) => {
        eventBus.publish(HealerEvents.RECOVERY_FAILED, {
          ...failureContext,
          strategy: null,
          reason: error && error.message ? error.message : 'Healer strategy execution failed.',
          error: {
            message: error && error.message ? error.message : String(error),
            name: error && error.name ? error.name : 'Error',
            stack: error && error.stack ? error.stack : null,
          },
        });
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
  subscribeHealerToEvents,
};
