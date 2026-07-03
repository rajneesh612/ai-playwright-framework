const fs = require('fs');
const path = require('path');

const STORE_FILES = {
  executionHistory: 'execution-history.json',
  scenarioStatus: 'scenario-status.json',
  plannerHistory: 'planner-history.json',
  healedLocators: 'healed-locators.json',
};

function nowIso() {
  return new Date().toISOString();
}

function createDefaultStore() {
  return {
    version: '1.0.0',
    updatedAt: nowIso(),
    entries: [],
  };
}

function ensureDirectory(dirPath) {
  fs.mkdirSync(dirPath, { recursive: true });
}

function ensureStoreFile(filePath) {
  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, JSON.stringify(createDefaultStore(), null, 2), 'utf8');
  }
}

function readJson(filePath) {
  ensureStoreFile(filePath);
  const raw = fs.readFileSync(filePath, 'utf8');
  const parsed = JSON.parse(raw);

  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.entries)) {
    return createDefaultStore();
  }

  return parsed;
}

function writeJson(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
}

function normalizeRecord(record) {
  return {
    id: record.id || `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
    createdAt: record.createdAt || nowIso(),
    ...record,
  };
}

class JsonStore {
  constructor(filePath) {
    this.filePath = filePath;
    ensureStoreFile(this.filePath);
  }

  getAll() {
    const store = readJson(this.filePath);
    return store.entries;
  }

  add(record) {
    const store = readJson(this.filePath);
    const nextRecord = normalizeRecord(record);
    store.entries.push(nextRecord);
    store.updatedAt = nowIso();
    writeJson(this.filePath, store);
    return nextRecord;
  }

  upsert(matchFn, nextRecord) {
    const store = readJson(this.filePath);
    const index = store.entries.findIndex(matchFn);

    if (index === -1) {
      const created = normalizeRecord(nextRecord);
      store.entries.push(created);
      store.updatedAt = nowIso();
      writeJson(this.filePath, store);
      return created;
    }

    const current = store.entries[index];
    const merged = {
      ...current,
      ...nextRecord,
      id: current.id,
      createdAt: current.createdAt || nowIso(),
      updatedAt: nowIso(),
    };

    store.entries[index] = merged;
    store.updatedAt = nowIso();
    writeJson(this.filePath, store);
    return merged;
  }

  clear() {
    const reset = createDefaultStore();
    writeJson(this.filePath, reset);
    return reset;
  }
}

class MemoryRepository {
  constructor(options = {}) {
    this.memoryDir = options.memoryDir || path.join(process.cwd(), 'ai', 'memory');
    ensureDirectory(this.memoryDir);

    this.executionHistoryStore = new JsonStore(path.join(this.memoryDir, STORE_FILES.executionHistory));
    this.scenarioStatusStore = new JsonStore(path.join(this.memoryDir, STORE_FILES.scenarioStatus));
    this.plannerHistoryStore = new JsonStore(path.join(this.memoryDir, STORE_FILES.plannerHistory));
    this.healedLocatorsStore = new JsonStore(path.join(this.memoryDir, STORE_FILES.healedLocators));
  }

  recordExecution(executionRecord) {
    return this.executionHistoryStore.add(executionRecord);
  }

  listExecutionHistory() {
    return this.executionHistoryStore.getAll();
  }

  upsertScenarioStatus(scenarioRecord) {
    return this.scenarioStatusStore.upsert(
      (entry) => entry.scenarioId === scenarioRecord.scenarioId,
      {
        ...scenarioRecord,
        updatedAt: nowIso(),
      }
    );
  }

  listScenarioStatuses() {
    return this.scenarioStatusStore.getAll();
  }

  recordPlannerRun(plannerRecord) {
    return this.plannerHistoryStore.add(plannerRecord);
  }

  listPlannerHistory() {
    return this.plannerHistoryStore.getAll();
  }

  upsertHealedLocator(locatorRecord) {
    return this.healedLocatorsStore.upsert(
      (entry) => entry.page === locatorRecord.page && entry.key === locatorRecord.key,
      {
        ...locatorRecord,
        updatedAt: nowIso(),
      }
    );
  }

  listHealedLocators() {
    return this.healedLocatorsStore.getAll();
  }

  clearAll() {
    return {
      executionHistory: this.executionHistoryStore.clear(),
      scenarioStatus: this.scenarioStatusStore.clear(),
      plannerHistory: this.plannerHistoryStore.clear(),
      healedLocators: this.healedLocatorsStore.clear(),
    };
  }
}

function createMemoryRepository(options = {}) {
  return new MemoryRepository(options);
}

module.exports = {
  STORE_FILES,
  MemoryRepository,
  createMemoryRepository,
};
