const path = require('path');
const dotenv = require('dotenv');

function toBoolean(value, fallback) {
  if (value === undefined || value === null || value === '') {
    return fallback;
  }

  return String(value).toLowerCase() === 'true';
}

function toNumber(value, fallback) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function resolveProjectPath(...parts) {
  return path.resolve(process.cwd(), ...parts);
}

function loadDotenv() {
  const envPath = resolveProjectPath('.env');
  dotenv.config({ path: envPath, override: true });
}

function loadEnvironment() {
  loadDotenv();

  return {
    nodeEnv: process.env.NODE_ENV || 'development',
    frameworkEnv: process.env.FRAMEWORK_ENV || 'local',
    baseUrl: process.env.BASE_URL || 'http://localhost:3000',
    username: process.env.USERNAME || 'admin@example.com',
    password: process.env.PASSWORD || 'secret',
    headless: toBoolean(process.env.HEADLESS, true),
    logLevel: process.env.LOG_LEVEL || 'info',
    aiProvider: process.env.AI_PROVIDER || 'mock',
    maxHealRetries: toNumber(process.env.MAX_HEAL_RETRIES, 2),
    retainArtifactsDays: toNumber(process.env.RETAIN_ARTIFACTS_DAYS, 14),
    enableConsoleLogs: toBoolean(process.env.ENABLE_CONSOLE_LOGS, true),
    enableFileLogs: toBoolean(process.env.ENABLE_FILE_LOGS, true),
    runId: process.env.RUN_ID || new Date().toISOString().replace(/[:.]/g, '-'),
    projectRoot: resolveProjectPath(),
  };
}

module.exports = {
  loadEnvironment,
  loadDotenv,
  resolveProjectPath,
};
