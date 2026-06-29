# Workflow

## End-to-End Flow

1. Test case defines goal and expected outcome.
2. Planner converts goal to execution-plan JSON.
3. Executor iterates plan steps.
4. Worker executes each step through Page Objects.
5. If step fails, Healer attempts recovery.
6. Memory persists healing and execution outcomes.
7. Reporter writes artifacts (HTML/Allure/screenshots/traces).

## Failure Path

1. Worker throws structured failure.
2. Executor captures context and invokes Healer.
3. Healer selects strategy (retry, fallback locator, alternate action).
4. On recovery success, locator updates are persisted.
5. On unrecoverable failure, artifacts are attached and failure is finalized.

## Incremental Build Plan

- Module 1: documentation baseline.
- Module 2: configuration and centralized logging.
- Module 3: memory repositories.
- Module 4: planner contract and baseline implementation.
- Module 5: worker contract with Page Object execution.
- Module 6: healer strategies and persistence integration.
- Module 7: engine and executor orchestration.
- Module 8: reports and artifact adapters.
