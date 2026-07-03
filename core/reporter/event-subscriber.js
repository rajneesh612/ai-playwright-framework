const { createLogger } = require('./logger');
const { buildFrameworkConfig } = require('../../config');
const { EngineEvents } = require('../events');

function createReporterServices() {
  const frameworkConfig = buildFrameworkConfig();
  const logger = createLogger({
    level: frameworkConfig.logging.level,
    enableConsole: frameworkConfig.logging.enableConsole,
    enableFile: frameworkConfig.logging.enableFile,
    fileName: frameworkConfig.logging.fileName,
    logsDir: frameworkConfig.paths.logsDir,
  });

  return {
    logger,
    frameworkConfig,
  };
}

function subscribeReporterToEvents(eventBus, options = {}) {
  const services = options.reporterServices || createReporterServices();
  const logger = services.logger;

  const unsubs = [];

  unsubs.push(
    eventBus.subscribe(EngineEvents.RUN_STARTED, (event) => {
      logger.info('Engine run started', event.payload);
    })
  );

  unsubs.push(
    eventBus.subscribe(EngineEvents.PLAN_TRANSLATED, (event) => {
      logger.info('Engine plan translated', event.payload);
    })
  );

  unsubs.push(
    eventBus.subscribe(EngineEvents.STEP_COMPLETED, (event) => {
      logger.info('Engine step completed', event.payload);
    })
  );

  unsubs.push(
    eventBus.subscribe(EngineEvents.STEP_FAILED, (event) => {
      logger.error('Engine step failed', event.payload);
    })
  );

  unsubs.push(
    eventBus.subscribe(EngineEvents.RUN_COMPLETED, (event) => {
      logger.info('Engine run completed', event.payload);
    })
  );

  unsubs.push(
    eventBus.subscribe(EngineEvents.RUN_FAILED, (event) => {
      logger.error('Engine run failed', event.payload);
    })
  );

  return () => {
    for (const unsub of unsubs) {
      unsub();
    }
  };
}

module.exports = {
  subscribeReporterToEvents,
};
