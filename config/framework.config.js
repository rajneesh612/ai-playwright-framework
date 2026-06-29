const path = require('path');
const { loadEnvironment } = require('./env');

function buildFrameworkConfig() {
  const env = loadEnvironment();

  const reportsRoot = path.join(env.projectRoot, 'reports');

  return {
    env,
    app: {
      baseUrl: env.baseUrl,
      headless: env.headless,
      credentials: {
        username: env.username,
        password: env.password,
      },
    },
    paths: {
      reportsRoot,
      logsDir: path.join(reportsRoot, 'logs'),
      screenshotsDir: path.join(env.projectRoot, 'screenshots'),
      tracesDir: path.join(env.projectRoot, 'traces'),
      aiMemoryDir: path.join(env.projectRoot, 'ai', 'memory'),
      promptsDir: path.join(env.projectRoot, 'ai', 'prompts'),
      pagesDir: path.join(env.projectRoot, 'pages'),
      testsDir: path.join(env.projectRoot, 'tests'),
      testDataDir: path.join(env.projectRoot, 'test-data'),
    },
    ai: {
      provider: env.aiProvider,
      maxHealRetries: env.maxHealRetries,
    },
    logging: {
      level: env.logLevel,
      enableConsole: env.enableConsoleLogs,
      enableFile: env.enableFileLogs,
      fileName: `framework-${env.runId}.log`,
    },
    artifacts: {
      retainDays: env.retainArtifactsDays,
    },
  };
}

module.exports = {
  buildFrameworkConfig,
};
