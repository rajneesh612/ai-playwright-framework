# Project Structure

## Top-Level Responsibilities

- `ai/`: intelligence and adaptive behaviors.
- `core/`: runtime orchestration and platform services.
- `config/`: environment and framework configuration.
- `docs/`: architecture and module documentation.
- `fixtures/`: Playwright fixture composition.
- `pages/`: Page Object contracts and implementations.
- `tests/`: smoke, regression, and api suites.
- `utils/`: shared utility helpers.
- `test-data/`: versioned test input datasets.
- `reports/`: generated reports.
- `screenshots/`: failure and debug screenshots.
- `traces/`: Playwright traces.

## Test Suite Partitioning

- `tests/smoke`: critical-path confidence checks.
- `tests/regression`: broader functional stability coverage.
- `tests/api`: API-only validations through Playwright request context.

## AI Substructure

- `ai/planner`: goal-to-plan transformation.
- `ai/worker`: plan-step execution.
- `ai/healer`: recovery and self-healing logic.
- `ai/prompts`: prompt templates and strategy metadata.
- `ai/memory`: JSON persistence stores.

## Core Substructure

- `core/browser`: lifecycle abstractions.
- `core/engine`: orchestration controller.
- `core/executor`: step execution coordinator.
- `core/locator`: locator strategy and fallback.
- `core/reporter`: reporting pipelines and adapters.
