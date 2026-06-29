const { buildReporterServices } = require('../core/reporter');

function run() {
  const { logger, frameworkConfig } = buildReporterServices();
  const moduleLogger = logger.child({ module: 'logger-smoke' });

  moduleLogger.debug('Debug message from smoke harness');
  moduleLogger.info('Logger smoke test started', {
    env: frameworkConfig.env.frameworkEnv,
    provider: frameworkConfig.ai.provider,
  });
  moduleLogger.warn('Sample warning event', { retryable: true });
  moduleLogger.error('Sample error event', { code: 'SMOKE_DEMO' });

  console.log(`Logger smoke completed. Log file: ${logger.getFilePath()}`);
}

run();
