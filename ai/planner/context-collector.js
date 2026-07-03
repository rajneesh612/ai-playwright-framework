const fs = require('fs');
const path = require('path');
const { analyzeNormalizedContext } = require('./scenario-analyzer');

const SUPPORTED_EXTERNAL_SOURCES = {
  excel: ['.xlsx', '.xls'],
  csv: ['.csv'],
  json: ['.json'],
  markdown: ['.md'],
};

const DEFAULT_EXCLUDED_DIRECTORIES = new Set([
  '.git',
  'node_modules',
  'playwright-report',
  'test-results',
  'reports',
  'screenshots',
  'traces',
]);

function normalizeRelativePath(projectRoot, absolutePath) {
  return path.relative(projectRoot, absolutePath).split(path.sep).join('/');
}

function exists(absolutePath) {
  if (typeof absolutePath !== 'string' || absolutePath.length === 0) {
    return false;
  }

  try {
    return fs.existsSync(absolutePath);
  } catch (error) {
    return false;
  }
}

function readTextIfExists(absolutePath) {
  if (!exists(absolutePath)) {
    return null;
  }

  return fs.readFileSync(absolutePath, 'utf8');
}

function resolveRelativePathCaseInsensitive(projectRoot, relativePath) {
  const segments = relativePath.split('/').filter(Boolean);
  let currentPath = projectRoot;

  for (const segment of segments) {
    if (!exists(currentPath)) {
      return null;
    }

    const entries = fs.readdirSync(currentPath, { withFileTypes: true });
    const exactMatch = entries.find((entry) => entry.name === segment);
    const caseInsensitiveMatch = exactMatch
      || entries.find((entry) => entry.name.toLowerCase() === segment.toLowerCase());

    if (!caseInsensitiveMatch) {
      return null;
    }

    currentPath = path.join(currentPath, caseInsensitiveMatch.name);
  }

  return currentPath;
}

function resolveFromCandidatePaths(projectRoot, candidateRelativePaths) {
  for (const candidateRelativePath of candidateRelativePaths) {
    const resolved = resolveRelativePathCaseInsensitive(projectRoot, candidateRelativePath);
    if (resolved) {
      return { resolvedPath: resolved, matchedCandidate: candidateRelativePath };
    }
  }

  return { resolvedPath: null, matchedCandidate: null };
}

function listFilesRecursively(rootDir, options = {}) {
  const excludedDirectories = options.excludedDirectories || DEFAULT_EXCLUDED_DIRECTORIES;
  const files = [];

  function walk(currentDir) {
    const entries = fs.readdirSync(currentDir, { withFileTypes: true });

    for (const entry of entries) {
      const absolutePath = path.join(currentDir, entry.name);

      if (entry.isDirectory()) {
        if (excludedDirectories.has(entry.name)) {
          continue;
        }
        walk(absolutePath);
        continue;
      }

      files.push(absolutePath);
    }
  }

  walk(rootDir);
  return files;
}

function collectJavaScriptMethods(filePath, content) {
  const methods = [];
  const lines = content.split(/\r?\n/);

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];

    const classMethodMatch = line.match(/^\s*(?:async\s+)?([A-Za-z_$][\w$]*)\s*\([^)]*\)\s*\{/);
    if (classMethodMatch) {
      const methodName = classMethodMatch[1];
      if (!['if', 'for', 'while', 'switch', 'catch', 'constructor'].includes(methodName)) {
        methods.push({
          name: methodName,
          type: 'classMethod',
          file: filePath,
          line: index + 1,
        });
      }
      continue;
    }

    const functionMatch = line.match(/^\s*function\s+([A-Za-z_$][\w$]*)\s*\(/);
    if (functionMatch) {
      methods.push({
        name: functionMatch[1],
        type: 'function',
        file: filePath,
        line: index + 1,
      });
    }
  }

  return methods;
}

function collectLocatorDeclarations(filePath, content) {
  const locators = [];
  const lines = content.split(/\r?\n/);

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    const selectorMatch = line.match(/^\s*([A-Za-z_$][\w$]*)\s*:\s*(.+),\s*$/);

    if (selectorMatch && /getBy|locator\(/.test(selectorMatch[2])) {
      locators.push({
        key: selectorMatch[1],
        value: selectorMatch[2].trim(),
        file: filePath,
        line: index + 1,
      });
      continue;
    }

    const locatorAssignmentMatch = line.match(/(page\.locator\(.+\)|page\.getBy[A-Za-z]+\(.+\))/);
    if (locatorAssignmentMatch) {
      locators.push({
        key: null,
        value: locatorAssignmentMatch[1],
        file: filePath,
        line: index + 1,
      });
    }
  }

  return locators;
}

function classifyExternalSource(relativePath) {
  const extension = path.extname(relativePath).toLowerCase();

  for (const [sourceType, extensions] of Object.entries(SUPPORTED_EXTERNAL_SOURCES)) {
    if (extensions.includes(extension)) {
      return sourceType;
    }
  }

  return null;
}

function parseEnvVariables(content) {
  const variables = [];
  const lines = content.split(/\r?\n/);

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) {
      continue;
    }

    const separatorIndex = trimmed.indexOf('=');
    if (separatorIndex <= 0) {
      continue;
    }

    variables.push({
      name: trimmed.slice(0, separatorIndex).trim(),
      value: trimmed.slice(separatorIndex + 1).trim(),
    });
  }

  return variables;
}

class ContextCollector {
  constructor(options = {}) {
    this.projectRoot = options.projectRoot || process.cwd();
  }

  collect() {
    const files = listFilesRecursively(this.projectRoot)
      .map((absolutePath) => ({
        absolutePath,
        relativePath: normalizeRelativePath(this.projectRoot, absolutePath),
      }))
      .sort((left, right) => left.relativePath.localeCompare(right.relativePath));

    const documentationTargets = [
      {
        requestedPath: 'docs/architecture.md',
        candidates: ['docs/architecture.md'],
      },
      {
        requestedPath: 'docs/workflow.md',
        candidates: ['docs/workflow.md'],
      },
      {
        requestedPath: 'docs/project-structure.md',
        candidates: ['docs/project-structure.md', 'docs/project_structure.md'],
      },
      {
        requestedPath: 'ai/planner/planner.md',
        candidates: ['ai/planner/planner.md'],
      },
      {
        requestedPath: 'docs/planner.md',
        candidates: ['docs/planner.md'],
      },
    ];

    const documentation = documentationTargets.map((target) => {
      const resolvedMatch = resolveFromCandidatePaths(this.projectRoot, target.candidates);
      const resolvedPath = resolvedMatch.resolvedPath;
      const content = readTextIfExists(resolvedPath);

      return {
        requestedPath: target.requestedPath,
        matchedCandidatePath: resolvedMatch.matchedCandidate,
        resolvedPath: resolvedPath && exists(resolvedPath)
          ? normalizeRelativePath(this.projectRoot, resolvedPath)
          : null,
        found: content !== null,
        content,
      };
    });

    const testFiles = files.filter((entry) => entry.relativePath.startsWith('tests/') && entry.relativePath.endsWith('.js'));
    const pageFiles = files.filter((entry) => entry.relativePath.startsWith('pages/') && entry.relativePath.endsWith('.js'));
    const configFiles = files.filter((entry) => {
      return (
        entry.relativePath.startsWith('config/') ||
        entry.relativePath === 'playwright.config.js' ||
        entry.relativePath === 'package.json' ||
        entry.relativePath === '.env' ||
        entry.relativePath === '.env.example'
      );
    });

    const memoryFiles = files.filter((entry) => entry.relativePath.startsWith('ai/memory/'));

    const tests = {
      files: [],
      methods: [],
      locatorUsages: [],
    };

    for (const fileEntry of testFiles) {
      const content = fs.readFileSync(fileEntry.absolutePath, 'utf8');
      tests.files.push({ path: fileEntry.relativePath, content });
      tests.methods.push(...collectJavaScriptMethods(fileEntry.relativePath, content));
      tests.locatorUsages.push(...collectLocatorDeclarations(fileEntry.relativePath, content));
    }

    const pages = {
      files: [],
      methods: [],
      locators: [],
    };

    for (const fileEntry of pageFiles) {
      const content = fs.readFileSync(fileEntry.absolutePath, 'utf8');
      pages.files.push({ path: fileEntry.relativePath, content });
      pages.methods.push(...collectJavaScriptMethods(fileEntry.relativePath, content));
      pages.locators.push(...collectLocatorDeclarations(fileEntry.relativePath, content));
    }

    const configuration = {
      files: [],
      methods: [],
      envVariables: [],
    };

    for (const fileEntry of configFiles) {
      const content = fs.readFileSync(fileEntry.absolutePath, 'utf8');
      configuration.files.push({ path: fileEntry.relativePath, content });

      if (fileEntry.relativePath.endsWith('.js')) {
        configuration.methods.push(...collectJavaScriptMethods(fileEntry.relativePath, content));
      }

      if (fileEntry.relativePath === '.env' || fileEntry.relativePath === '.env.example') {
        configuration.envVariables.push({
          path: fileEntry.relativePath,
          variables: parseEnvVariables(content),
        });
      }
    }

    const memory = {
      available: memoryFiles.length > 0,
      files: memoryFiles.map((fileEntry) => ({
        path: fileEntry.relativePath,
        content: fs.readFileSync(fileEntry.absolutePath, 'utf8'),
      })),
    };

    const externalSources = {
      supported: {
        excel: SUPPORTED_EXTERNAL_SOURCES.excel,
        csv: SUPPORTED_EXTERNAL_SOURCES.csv,
        json: SUPPORTED_EXTERNAL_SOURCES.json,
        markdown: SUPPORTED_EXTERNAL_SOURCES.markdown,
      },
      detected: {
        excel: [],
        csv: [],
        json: [],
        markdown: [],
      },
    };

    for (const fileEntry of files) {
      const sourceType = classifyExternalSource(fileEntry.relativePath);
      if (!sourceType) {
        continue;
      }

      externalSources.detected[sourceType].push(fileEntry.relativePath);
    }

    for (const sourceType of Object.keys(externalSources.detected)) {
      externalSources.detected[sourceType].sort((left, right) => left.localeCompare(right));
    }

    const normalizedContext = {
      schemaVersion: '1.0.0',
      collectedAt: new Date().toISOString(),
      projectRoot: this.projectRoot,
      summary: {
        totalFilesScanned: files.length,
        documentationFilesFound: documentation.filter((doc) => doc.found).length,
        testFileCount: tests.files.length,
        pageObjectFileCount: pages.files.length,
        configFileCount: configuration.files.length,
        memoryFileCount: memory.files.length,
      },
      documentation,
      tests,
      pages,
      methods: {
        all: [...tests.methods, ...pages.methods, ...configuration.methods],
      },
      locators: {
        all: [...tests.locatorUsages, ...pages.locators],
      },
      configuration,
      memory,
      externalSources,
    };

    normalizedContext.analysis = analyzeNormalizedContext(normalizedContext);

    return normalizedContext;
  }
}

function collectProjectContext(options = {}) {
  const collector = new ContextCollector(options);
  return collector.collect();
}

module.exports = {
  ContextCollector,
  collectProjectContext,
  SUPPORTED_EXTERNAL_SOURCES,
};
