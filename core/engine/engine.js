const fs = require('fs');
const path = require('path');
const { buildFrameworkConfig } = require('../../config');
const { Worker } = require('../../ai/worker/worker');
const { PageObjectFactory } = require('../../ai/worker/page-object-factory');
const { createEventBus, EngineEvents } = require('../events');

function safeError(error) {
  return {
    message: error && error.message ? error.message : String(error),
    name: error && error.name ? error.name : 'Error',
    stack: error && error.stack ? error.stack : null,
  };
}

function toScenarioId(name) {
  return String(name || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

class Engine {
  constructor(options = {}) {
    this.projectRoot = options.projectRoot || process.cwd();
    this.planPath = options.planPath || path.join(this.projectRoot, 'ai', 'plans', 'execution-plan.json');
    this.frameworkConfig = options.frameworkConfig || buildFrameworkConfig();
    this.pageObjectFactory = options.pageObjectFactory || new PageObjectFactory({ page: options.page });
    this.worker = options.worker || new Worker();
    this.eventBus = options.eventBus || createEventBus();
  }

  loadExecutionPlan(planPath = this.planPath) {
    const raw = fs.readFileSync(planPath, 'utf8');
    const parsed = JSON.parse(raw);

    if (!parsed || !Array.isArray(parsed.steps)) {
      throw new Error('Invalid execution plan. Expected a top-level steps array.');
    }

    return parsed;
  }

  async execute(options = {}) {
    const plan = options.plan || this.loadExecutionPlan(options.planPath);
    const continueOnError = options.continueOnError !== false;
    const runStartedAt = new Date().toISOString();

    this.eventBus.publish(EngineEvents.RUN_STARTED, {
      goal: plan.goal || null,
      suite: plan.suite || null,
      startedAt: runStartedAt,
    });

    this.eventBus.publish(EngineEvents.PLAN_LOADED, {
      goal: plan.goal || null,
      suite: plan.suite || null,
      stepCount: Array.isArray(plan.steps) ? plan.steps.length : 0,
      planPath: options.planPath || this.planPath,
    });

    const executionPlan = this.translateToExecutionPlan(plan);

    this.eventBus.publish(EngineEvents.PLAN_TRANSLATED, {
      goal: executionPlan.goal || null,
      suite: executionPlan.suite || null,
      inputStepCount: Array.isArray(plan.steps) ? plan.steps.length : 0,
      executionStepCount: Array.isArray(executionPlan.steps) ? executionPlan.steps.length : 0,
    });

    try {
      const runResult = await this.worker.executePlan({
        plan: executionPlan,
        continueOnError,
        runtimeContext: {
          credentials: {
            username: this.frameworkConfig.app.credentials.username,
            password: this.frameworkConfig.app.credentials.password,
          },
          baseUrl: this.frameworkConfig.app.baseUrl,
          ...(options.runtimeContext || {}),
        },
        resolvePageObject: (pageName) => this.pageObjectFactory.resolve(pageName),
      });

      this.emitExecutionEvents(plan, runResult);
      return {
        ...runResult,
        goal: plan.goal || runResult.goal,
        suite: plan.suite || runResult.suite,
      };
    } catch (error) {
      this.eventBus.publish(EngineEvents.RUN_FAILED, {
        goal: plan.goal || null,
        suite: plan.suite || null,
        error: safeError(error),
      });
      throw error;
    }
  }

  translateToExecutionPlan(plan) {
    const translatedSteps = [];

    for (const step of plan.steps) {
      const emitted = this.expandStep(step);
      for (const executionStep of emitted) {
        translatedSteps.push(executionStep);
      }
    }

    return {
      goal: plan.goal || null,
      suite: plan.suite || null,
      steps: translatedSteps,
    };
  }

  expandStep(step) {
    if (step.action === 'reuseExistingConfiguration') {
      return [];
    }

    if (step.action === 'reuseExistingPageObjectsAndLocators') {
      return [];
    }

    if (step.action === 'evaluateConditionalScenario') {
      return [];
    }

    if (step.action === 'executeExistingScenario') {
      return this.expandScenarioStep(step);
    }

    return [step];
  }

  expandScenarioStep(step) {
    const scenario = step.input && step.input.scenario;
    const scenarioId = toScenarioId(scenario || step.id);
    const prefix = `${step.id}-${scenarioId}`;

    const byScenario = {
      'Valid Login': [
        { action: 'navigate', input: { url: '/login' } },
        { action: 'login', input: {} },
      ],
      'Invalid Password': [
        { action: 'navigate', input: { url: '/login' } },
        { action: 'login', input: { password: 'wrong-password-123' } },
      ],
      'Invalid Username': [
        { action: 'navigate', input: { url: '/login' } },
        { action: 'login', input: { username: 'invalid.user@example.com' } },
      ],
      'Empty Username': [
        { action: 'navigate', input: { url: '/login' } },
        { action: 'enterPassword', input: {} },
        { action: 'clickLogin', input: {} },
      ],
      'Empty Password': [
        { action: 'navigate', input: { url: '/login' } },
        { action: 'enterUsername', input: {} },
        { action: 'clickLogin', input: {} },
      ],
      'Empty Credentials': [
        { action: 'navigate', input: { url: '/login' } },
        { action: 'clickLogin', input: {} },
      ],
      'Password Mask Verification': [
        { action: 'navigate', input: { url: '/login' } },
        { action: 'togglePasswordVisibility', input: {} },
      ],
      'Press Enter to Login': [
        { action: 'navigate', input: { url: '/login' } },
        { action: 'loginWithEnter', input: {} },
      ],
    };

    const sequence = byScenario[scenario];
    if (!sequence) {
      return [];
    }

    return sequence.map((entry, index) => ({
      id: `${prefix}-${index + 1}`,
      page: step.page,
      action: entry.action,
      input: {
        ...entry.input,
        scenario,
        sourceStepId: step.id,
        source: step.input && step.input.source ? step.input.source : null,
      },
      assert: step.assert || null,
    }));
  }

  emitExecutionEvents(plan, runResult) {
    this.eventBus.publish(EngineEvents.RUN_COMPLETED, {
      goal: runResult.goal,
      suite: runResult.suite,
      ok: runResult.ok,
      totals: runResult.totals,
      startedAt: runResult.startedAt,
      finishedAt: runResult.finishedAt,
    });

    for (const stepResult of runResult.stepResults) {
      const eventName = stepResult.ok ? EngineEvents.STEP_COMPLETED : EngineEvents.STEP_FAILED;
      this.eventBus.publish(eventName, {
        stepId: stepResult.stepId,
        page: stepResult.page,
        action: stepResult.action,
        ok: stepResult.ok,
        durationMs: stepResult.durationMs,
        startedAt: stepResult.startedAt,
        finishedAt: stepResult.finishedAt,
        error: stepResult.error || null,
      });

      const sourceStepId = stepResult.data && stepResult.data.sourceStepId
        ? stepResult.data.sourceStepId
        : (stepResult.stepId || '').split('-').slice(0, 2).join('-');
      const step = plan.steps.find((candidate) => candidate.id === sourceStepId);
      const scenarioName = (stepResult.data && stepResult.data.scenario)
        || (step && step.input && step.input.scenario)
        || null;

      if (!scenarioName) {
        continue;
      }

      const scenarioId = toScenarioId(scenarioName);
      const pending = step ? step.action === 'evaluateConditionalScenario' : false;

      this.eventBus.publish(EngineEvents.SCENARIO_STATUS_UPDATED, {
        scenarioId,
        name: scenarioName,
        source: step && step.input ? step.input.source || null : null,
        status: pending ? 'pending' : (stepResult.ok ? 'completed' : 'failed'),
        reason: pending ? ((step && step.input && step.input.reason) || 'Conditional scenario') : null,
        error: stepResult.ok ? null : safeError(stepResult.error || new Error('Step failed')),
        lastStepId: step ? step.id : stepResult.stepId,
      });
    }

    for (const step of plan.steps) {
      if (step.action !== 'evaluateConditionalScenario' || !step.input || !step.input.scenario) {
        continue;
      }

      const scenarioId = toScenarioId(step.input.scenario);
      this.eventBus.publish(EngineEvents.SCENARIO_STATUS_UPDATED, {
        scenarioId,
        name: step.input.scenario,
        source: step.input.source || null,
        status: 'pending',
        reason: step.input.reason || 'Conditional scenario',
        lastStepId: step.id,
      });
    }
  }
}

module.exports = {
  Engine,
};
