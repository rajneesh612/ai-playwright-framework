function uniqueBy(items, getKey) {
  const seen = new Set();
  const output = [];

  for (const item of items) {
    const key = getKey(item);
    if (seen.has(key)) {
      continue;
    }

    seen.add(key);
    output.push(item);
  }

  return output;
}

function parseDescribeTitle(content) {
  const match = content.match(/test\.describe\(\s*['"`]([^'"`]+)['"`]/);
  return match ? match[1].trim() : null;
}

function parseScenarioTitles(content) {
  const regex = /test\(\s*['"`]([^'"`]+)['"`]/g;
  const titles = [];
  let match = regex.exec(content);

  while (match) {
    titles.push(match[1].trim());
    match = regex.exec(content);
  }

  return titles;
}

function detectGoal(context) {
  const smokeLoginFile = context.tests.files.find((file) => file.path === 'tests/smoke/login.spec.js');

  if (smokeLoginFile) {
    const describeTitle = parseDescribeTitle(smokeLoginFile.content);
    if (describeTitle) {
      return describeTitle;
    }
  }

  const firstDescribe = context.tests.files
    .map((file) => parseDescribeTitle(file.content))
    .find(Boolean);

  return firstDescribe || 'Validate existing scenarios';
}

function detectSuite(goal) {
  return /smoke/i.test(goal) ? 'smoke' : 'unspecified';
}

function analyzeScenarioStatus(context) {
  const smokeTestFiles = context.tests.files.filter((file) => file.path.startsWith('tests/smoke/'));
  const rawScenarios = [];

  for (const testFile of smokeTestFiles) {
    const titles = parseScenarioTitles(testFile.content);
    for (const title of titles) {
      rawScenarios.push({
        name: title,
        source: testFile.path,
      });
    }
  }

  const discovered = uniqueBy(rawScenarios, (scenario) => scenario.name.toLowerCase());
  const completed = [];
  const pending = [];

  for (const scenario of discovered) {
    if (/\bif available\b|\bif applicable\b/i.test(scenario.name)) {
      pending.push({
        id: `pending-${pending.length + 1}`,
        name: scenario.name,
        source: scenario.source,
        reason: 'Scenario execution is conditional in current test implementation.',
      });
      continue;
    }

    completed.push({
      id: `completed-${completed.length + 1}`,
      name: scenario.name,
      source: scenario.source,
      status: 'implemented',
    });
  }

  return {
    discovered,
    completed,
    pending,
  };
}

function analyzeReusableComponents(context) {
  return {
    pageObjects: context.pages.files.map((file) => file.path),
    configuration: context.configuration.files.map((file) => file.path),
    methods: uniqueBy(context.methods.all, (method) => `${method.file}:${method.name}:${method.line}`),
    locators: uniqueBy(context.locators.all, (locator) => `${locator.file}:${locator.key || 'inline'}:${locator.line}`),
  };
}

function analyzeSources(context) {
  return {
    documentation: context.documentation.map((doc) => ({
      requestedPath: doc.requestedPath,
      resolvedPath: doc.resolvedPath,
      found: doc.found,
    })),
    tests: {
      files: context.tests.files.map((file) => file.path),
    },
    pages: {
      files: context.pages.files.map((file) => file.path),
    },
    configuration: {
      files: context.configuration.files.map((file) => file.path),
    },
    memory: {
      available: context.memory.available,
      files: context.memory.files.map((file) => file.path),
    },
    externalSources: context.externalSources,
  };
}

function analyzeNormalizedContext(context) {
  const goal = detectGoal(context);
  const suite = detectSuite(goal);
  const scenarios = analyzeScenarioStatus(context);
  const reusableComponents = analyzeReusableComponents(context);
  const sources = analyzeSources(context);

  return {
    goal,
    suite,
    scenarios,
    reusableComponents,
    sources,
  };
}

module.exports = {
  analyzeNormalizedContext,
};
