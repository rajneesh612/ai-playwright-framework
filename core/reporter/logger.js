const fs = require('fs');
const path = require('path');

const LEVELS = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
};

function ensureDir(dirPath) {
  fs.mkdirSync(dirPath, { recursive: true });
}

function normalizeLevel(level) {
  return LEVELS[level] ? level : 'info';
}

function shouldLog(currentLevel, candidateLevel) {
  return LEVELS[candidateLevel] >= LEVELS[currentLevel];
}

function createLogger(loggerConfig) {
  const level = normalizeLevel(loggerConfig.level);
  const logsDir = loggerConfig.logsDir;
  const filePath = path.join(logsDir, loggerConfig.fileName || 'framework.log');

  ensureDir(logsDir);

  function emit(candidateLevel, message, metadata) {
    if (!shouldLog(level, candidateLevel)) {
      return;
    }

    const entry = {
      timestamp: new Date().toISOString(),
      level: candidateLevel,
      message,
      metadata: metadata || {},
    };

    const serialized = JSON.stringify(entry);

    if (loggerConfig.enableConsole) {
      const consoleLine = `[${entry.timestamp}] [${candidateLevel.toUpperCase()}] ${message}`;
      if (candidateLevel === 'error') {
        console.error(consoleLine, entry.metadata);
      } else if (candidateLevel === 'warn') {
        console.warn(consoleLine, entry.metadata);
      } else {
        console.log(consoleLine, entry.metadata);
      }
    }

    if (loggerConfig.enableFile) {
      fs.appendFileSync(filePath, `${serialized}\n`, 'utf8');
    }
  }

  return {
    debug(message, metadata) {
      emit('debug', message, metadata);
    },
    info(message, metadata) {
      emit('info', message, metadata);
    },
    warn(message, metadata) {
      emit('warn', message, metadata);
    },
    error(message, metadata) {
      emit('error', message, metadata);
    },
    child(baseMetadata) {
      const inherited = baseMetadata || {};
      return {
        debug(message, metadata) {
          emit('debug', message, { ...inherited, ...(metadata || {}) });
        },
        info(message, metadata) {
          emit('info', message, { ...inherited, ...(metadata || {}) });
        },
        warn(message, metadata) {
          emit('warn', message, { ...inherited, ...(metadata || {}) });
        },
        error(message, metadata) {
          emit('error', message, { ...inherited, ...(metadata || {}) });
        },
      };
    },
    getFilePath() {
      return filePath;
    },
  };
}

module.exports = {
  LEVELS,
  createLogger,
};
