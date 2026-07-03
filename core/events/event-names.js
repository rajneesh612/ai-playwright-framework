const EngineEvents = {
  RUN_STARTED: 'engine.run.started',
  PLAN_LOADED: 'engine.plan.loaded',
  PLAN_TRANSLATED: 'engine.plan.translated',
  STEP_COMPLETED: 'engine.step.completed',
  STEP_FAILED: 'engine.step.failed',
  SCENARIO_STATUS_UPDATED: 'engine.scenario.status.updated',
  RUN_COMPLETED: 'engine.run.completed',
  RUN_FAILED: 'engine.run.failed',
};

const HealerEvents = {
  RECOVERY_REQUESTED: 'healer.recovery.requested',
  RECOVERY_ATTEMPTED: 'healer.recovery.attempted',
  RECOVERY_COMPLETED: 'healer.recovery.completed',
  RECOVERY_FAILED: 'healer.recovery.failed',
  HEALED_LOCATOR_UPDATED: 'healer.healed.locator.updated',
};

module.exports = {
  EngineEvents,
  HealerEvents,
};
