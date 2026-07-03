function safeError(error) {
  return {
    message: error && error.message ? error.message : String(error),
    name: error && error.name ? error.name : 'Error',
    stack: error && error.stack ? error.stack : null,
  };
}

function nowIso() {
  return new Date().toISOString();
}

class Worker {
  constructor(options = {}) {
    this.actionDispatch = {
      navigate: this.executeNavigate.bind(this),
      enterUsername: this.executeEnterUsername.bind(this),
      enterPassword: this.executeEnterPassword.bind(this),
      submit: this.executeSubmit.bind(this),
      login: this.executeLogin.bind(this),
      loginWithEnter: this.executeLoginWithEnter.bind(this),
      togglePasswordVisibility: this.executeTogglePasswordVisibility.bind(this),
      clickLogin: this.executeClickLogin.bind(this),
      
      // Material module actions
      openMaterialManagement: this.executeOpenMaterialManagement.bind(this),
      navigateToMaterials: this.executeNavigateToMaterials.bind(this),
      verifyMaterialKpi: this.executeVerifyMaterialKpi.bind(this),
      verifyCriticalStockAlerts: this.executeVerifyCriticalStockAlerts.bind(this),
      openMatrix: this.executeOpenMatrix.bind(this),
      verifyTableSchema: this.executeVerifyTableSchema.bind(this),
      searchMaterial: this.executeSearchMaterial.bind(this),
      applyFilters: this.executeApplyFilters.bind(this),
      exportMatrix: this.executeExportMatrix.bind(this),
      triggerCreatePo: this.executeTriggerCreatePo.bind(this),
      triggerOracleSync: this.executeTriggerOracleSync.bind(this),
      navigateToMaterialCategories: this.executeNavigateToMaterialCategories.bind(this),
      
      ...(options.actionDispatch || {}),
    };

    this.supportedActions = new Set(Object.keys(this.actionDispatch));
  }

  async executeStep({ step, context = {} }) {
    const startedAt = nowIso();
    const startMs = Date.now();

    try {
      const handler = this.actionDispatch[step.action];
      if (!handler) {
        throw new Error(`Unsupported worker action: ${step.action}`);
      }

      const data = await handler({ step, context });
      const durationMs = Date.now() - startMs;
      return {
        stepId: step.id,
        page: step.page,
        action: step.action,
        ok: true,
        data,
        error: null,
        durationMs,
        startedAt,
        finishedAt: nowIso(),
      };
    } catch (error) {
      const durationMs = Date.now() - startMs;
      return {
        stepId: step.id,
        page: step.page,
        action: step.action,
        ok: false,
        data: null,
        error: safeError(error),
        durationMs,
        startedAt,
        finishedAt: nowIso(),
      };
    }
  }

  async executePlan(options = {}) {
    const plan = options.plan;
    if (!plan || !Array.isArray(plan.steps)) {
      throw new Error('Worker.executePlan requires a normalized plan object with steps array.');
    }

    const continueOnError = options.continueOnError !== false;
    const runtimeContext = options.runtimeContext || {};

    const startedAt = nowIso();
    const stepResults = [];

    for (const step of plan.steps) {
      const stepResult = await this.executeStep({
        step,
        context: {
          plan,
          runtimeContext,
          resolvePageObject: options.resolvePageObject,
          stepResults,
        },
      });

      stepResults.push(stepResult);

      if (!stepResult.ok && !continueOnError) {
        break;
      }
    }

    const failedSteps = stepResults.filter((result) => !result.ok).length;
    const succeededSteps = stepResults.filter((result) => result.ok).length;

    return {
      ok: failedSteps === 0,
      goal: plan.goal || null,
      suite: plan.suite || null,
      startedAt,
      finishedAt: nowIso(),
      totals: {
        steps: stepResults.length,
        succeeded: succeededSteps,
        failed: failedSteps,
      },
      stepResults,
    };
  }

  async executeNavigate({ step, context }) {
    const resolvePageObject = this.getResolver(step, context);
    const pageObject = resolvePageObject(step.page);
    const url = step.input && step.input.url ? step.input.url : '/';
    await pageObject.openLogin(url);

    return {
      url,
    };
  }

  async executeEnterUsername({ step, context }) {
    const resolvePageObject = this.getResolver(step, context);
    const runtimeContext = this.getRuntimeContext(context);
    const pageObject = resolvePageObject(step.page);
    const username = step.input && step.input.username
      ? step.input.username
      : runtimeContext.credentials && runtimeContext.credentials.username;

    await pageObject.enterUsername(username);

    return {
      usernameSource: step.input && step.input.username ? 'step.input' : 'frameworkConfig',
    };
  }

  async executeEnterPassword({ step, context }) {
    const resolvePageObject = this.getResolver(step, context);
    const runtimeContext = this.getRuntimeContext(context);
    const pageObject = resolvePageObject(step.page);
    const password = step.input && step.input.password
      ? step.input.password
      : runtimeContext.credentials && runtimeContext.credentials.password;

    await pageObject.enterPassword(password);

    return {
      passwordSource: step.input && step.input.password ? 'step.input' : 'frameworkConfig',
    };
  }

  async executeSubmit({ step, context }) {
    const resolvePageObject = this.getResolver(step, context);
    const pageObject = resolvePageObject(step.page);
    const method = step.input && step.input.method;

    if (method === 'pressEnterOnPasswordField') {
      await pageObject.selectors.passwordInput.press('Enter');
      return { method };
    }

    await pageObject.clickLogin();
    return { method: method || 'clickLogin' };
  }

  async executeClickLogin({ step, context }) {
    const resolvePageObject = this.getResolver(step, context);
    const pageObject = resolvePageObject(step.page);
    await pageObject.clickLogin();

    return {
      method: 'clickLogin',
    };
  }

  async executeLogin({ step, context }) {
    const resolvePageObject = this.getResolver(step, context);
    const runtimeContext = this.getRuntimeContext(context);
    const pageObject = resolvePageObject(step.page);
    const username = step.input && step.input.username
      ? step.input.username
      : runtimeContext.credentials && runtimeContext.credentials.username;
    const password = step.input && step.input.password
      ? step.input.password
      : runtimeContext.credentials && runtimeContext.credentials.password;

    await pageObject.login(username, password);

    return {
      usernameSource: step.input && step.input.username ? 'step.input' : 'frameworkConfig',
      passwordSource: step.input && step.input.password ? 'step.input' : 'frameworkConfig',
    };
  }

  async executeLoginWithEnter({ step, context }) {
    const resolvePageObject = this.getResolver(step, context);
    const runtimeContext = this.getRuntimeContext(context);
    const pageObject = resolvePageObject(step.page);
    const username = step.input && step.input.username
      ? step.input.username
      : runtimeContext.credentials && runtimeContext.credentials.username;
    const password = step.input && step.input.password
      ? step.input.password
      : runtimeContext.credentials && runtimeContext.credentials.password;

    await pageObject.loginWithEnter(username, password);

    return {
      method: 'loginWithEnter',
      usernameSource: step.input && step.input.username ? 'step.input' : 'frameworkConfig',
      passwordSource: step.input && step.input.password ? 'step.input' : 'frameworkConfig',
    };
  }

  async executeTogglePasswordVisibility({ step, context }) {
    const resolvePageObject = this.getResolver(step, context);
    const pageObject = resolvePageObject(step.page);
    await pageObject.togglePasswordVisibility();

    return {
      toggled: true,
      stepId: step.id,
    };
  }

  getResolver(step, context) {
    const resolver = context && context.resolvePageObject;
    if (typeof resolver !== 'function') {
      throw new Error(`No page object resolver provided for step ${step.id}.`);
    }
    return resolver;
  }

  getRuntimeContext(context) {
    return (context && context.runtimeContext) || {};
  }

  async executeOpenMaterialManagement({ step, context }) {
    const resolvePageObject = this.getResolver(step, context);
    const pageObject = resolvePageObject(step.page);
    await pageObject.openMaterialManagement();
    return { success: true };
  }

  async executeNavigateToMaterials({ step, context }) {
    const resolvePageObject = this.getResolver(step, context);
    const pageObject = resolvePageObject(step.page);
    await pageObject.navigateToMaterials();
    return { success: true };
  }

  async executeVerifyMaterialKpi({ step, context }) {
    const resolvePageObject = this.getResolver(step, context);
    const pageObject = resolvePageObject(step.page);
    const text = await pageObject.getMaterialsInWipText();
    if (!text || text.length === 0) {
      throw new Error('Material KPI (Materials in WIP) is empty or not found.');
    }
    return { text };
  }

  async executeVerifyCriticalStockAlerts({ step, context }) {
    const resolvePageObject = this.getResolver(step, context);
    const pageObject = resolvePageObject(step.page);
    const isVisible = await pageObject.isCriticalStockAlertVisible();
    if (!isVisible) {
      throw new Error('Critical stock alert is not visible.');
    }
    return { isVisible };
  }

  async executeOpenMatrix({ step, context }) {
    const resolvePageObject = this.getResolver(step, context);
    const pageObject = resolvePageObject(step.page);
    await pageObject.openProcurementDecisionMatrix();
    return { success: true };
  }

  async executeVerifyTableSchema({ step, context }) {
    const resolvePageObject = this.getResolver(step, context);
    const pageObject = resolvePageObject(step.page);
    const missing = await pageObject.getMissingMatrixColumns();
    if (missing.length > 0) {
      throw new Error(`Missing matrix columns: ${missing.join(', ')}`);
    }
    return { missing };
  }

  async executeSearchMaterial({ step, context }) {
    const resolvePageObject = this.getResolver(step, context);
    const pageObject = resolvePageObject(step.page);
    const query = step.input && step.input.query ? step.input.query : 'MAT-25083';
    await pageObject.searchMaterial(query);
    return { query };
  }

  async executeApplyFilters({ step, context }) {
    const resolvePageObject = this.getResolver(step, context);
    const pageObject = resolvePageObject(step.page);
    await pageObject.clickFilters();
    return { success: true };
  }

  async executeExportMatrix({ step, context }) {
    const resolvePageObject = this.getResolver(step, context);
    const pageObject = resolvePageObject(step.page);
    await pageObject.clickExport();
    return { success: true };
  }

  async executeTriggerCreatePo({ step, context }) {
    const resolvePageObject = this.getResolver(step, context);
    const pageObject = resolvePageObject(step.page);
    const triggered = await pageObject.triggerCreatePoIfVisible();
    return { triggered };
  }

  async executeTriggerOracleSync({ step, context }) {
    const resolvePageObject = this.getResolver(step, context);
    const pageObject = resolvePageObject(step.page);
    const triggered = await pageObject.triggerSyncIfVisible();
    return { triggered };
  }

  async executeNavigateToMaterialCategories({ step, context }) {
    const resolvePageObject = this.getResolver(step, context);
    const pageObject = resolvePageObject(step.page);
    await pageObject.navigateToMaterialCategories();
    return { success: true };
  }

  getSupportedActions() {
    return Array.from(this.supportedActions);
  }
}

module.exports = {
  Worker,
};
