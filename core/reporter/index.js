const { createLogger } = require('./logger');
const { buildFrameworkConfig } = require('../../config');
const { subscribeReporterToEvents } = require('./event-subscriber');

function buildReporterServices() {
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

module.exports = {
  buildReporterServices,
  subscribeReporterToEvents,
};
