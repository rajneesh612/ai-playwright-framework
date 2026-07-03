const fs = require('fs');
const path = require('path');
function buildPlanSteps(goal, analysis) {
  const scenarioStatus = analysis.scenarios;
  const reusableComponents = analysis.reusableComponents;
  const steps = [];

  steps.push({
    id: 'step-1',
    page: 'FrameworkConfig',
    action: 'reuseExistingConfiguration',
    input: {
      files: reusableComponents.configuration,
      requiredValues: ['baseUrl', 'credentials.username', 'credentials.password', 'headless'],
    },
    assert: {
      type: 'configurationResolved',
      value: true,
    },
  });

  steps.push({
    id: 'step-2',
    page: 'LoginPage',
    action: 'reuseExistingPageObjectsAndLocators',
    input: {
      pageObjectFiles: reusableComponents.pageObjects,
      requiredMethods: reusableComponents.methods
        .filter((method) => method.file.startsWith('pages/'))
        .map((method) => method.name),
      locatorCount: reusableComponents.locators.filter((locator) => locator.file.startsWith('pages/')).length,
    },
    assert: {
      type: 'pageObjectContractsAvailable',
      value: true,
    },
  });

  for (const scenario of scenarioStatus.completed) {
    steps.push({
      id: `step-${steps.length + 1}`,
      page: 'LoginPage',
      action: 'executeExistingScenario',
      input: {
        goal,
        scenario: scenario.name,
        source: scenario.source,
      },
      assert: {
        type: 'scenarioImplemented',
        value: true,
      },
    });
  }

  for (const scenario of scenarioStatus.pending) {
    steps.push({
      id: `step-${steps.length + 1}`,
      page: 'LoginPage',
      action: 'evaluateConditionalScenario',
      input: {
        scenario: scenario.name,
        source: scenario.source,
        reason: scenario.reason,
      },
      assert: {
        type: 'pendingScenarioTracked',
        value: true,
      },
    });
  }

  return steps;
}

function buildDocumentationStatus(context) {
  return (context.analysis && context.analysis.sources && context.analysis.sources.documentation) || [];
}

function generateExecutionPlanFromContext(context, options = {}) {
  if (!context || !context.analysis) {
    throw new Error('Planner requires normalized context with an analysis section.');
  }

  const analysis = context.analysis;
  const goal = options.goal || analysis.goal;
  const suite = analysis.suite || 'unspecified';
  const scenarioStatus = analysis.scenarios || { completed: [], pending: [] };
  const steps = buildPlanSteps(goal, analysis);

  return {
    goal,
    suite,
    generatedAt: new Date().toISOString(),
    planner: {
      module: 'ai/planner/planner.js',
      contextSource: 'normalizedContext.analysis',
      directProjectScan: false,
    },
    contextSummary: {
      documentation: buildDocumentationStatus(context),
      tests: {
        files: (analysis.sources && analysis.sources.tests && analysis.sources.tests.files) || [],
        totalScenariosDetected: scenarioStatus.completed.length + scenarioStatus.pending.length,
      },
      pages: {
        files: (analysis.sources && analysis.sources.pages && analysis.sources.pages.files) || [],
      },
      configuration: {
        files: (analysis.sources && analysis.sources.configuration && analysis.sources.configuration.files) || [],
      },
      memory: {
        available: Boolean(analysis.sources && analysis.sources.memory && analysis.sources.memory.available),
        files: (analysis.sources && analysis.sources.memory && analysis.sources.memory.files) || [],
      },
      externalSources: (analysis.sources && analysis.sources.externalSources) || context.externalSources,
    },
    completedScenarios: scenarioStatus.completed,
    pendingScenarios: scenarioStatus.pending,
    steps,
  };
}

class Planner {
  constructor(options = {}) {
    this.projectRoot = options.projectRoot || process.cwd();
    this.planOutputPath = options.planOutputPath || path.join(this.projectRoot, 'ai', 'plans', 'execution-plan.json');
  }

  generateExecutionPlan(options = {}) {
    if (!options.context) {
      throw new Error('Planner.generateExecutionPlan requires options.context from Context Collector.');
    }

    const context = options.context;
    const goal = options.goal;
    return generateExecutionPlanFromContext(context, { goal });
  }

  writeExecutionPlan(options = {}) {
    const plan = this.generateExecutionPlan(options);
    fs.mkdirSync(path.dirname(this.planOutputPath), { recursive: true });
    fs.writeFileSync(this.planOutputPath, JSON.stringify(plan, null, 2), 'utf8');
    return {
      outputPath: this.planOutputPath,
      plan,
    };
  }
}

module.exports = {
  Planner,
  generateExecutionPlanFromContext,
};
