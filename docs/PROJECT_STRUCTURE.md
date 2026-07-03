# Project Structure

## Top-Level Responsibilities

- `ai/`: intelligence and adaptive behaviors.
- `core/`: runtime orchestration and platform services.
- `config/`: environment and framework configuration.
- `docs/`: architecture and module documentation.
- `fixtures/`: Playwright fixture composition.
- `pages/`: Page Object contracts and implementations, plus the shared `components/` layer they compose (see below).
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

## Pages Substructure

- `pages/base.page.js`: generic, page-agnostic primitives (locator resolution, resilient click/fill, `closeActiveDialog`). No module-specific knowledge.
- `pages/components/`: reusable UI-shape building blocks shared across Page Objects (data tables, search bars, sidebar navigation, confirmation popovers, tabbed side panels, toasts, status toggles). Components extend `BasePage` for its primitives but hold no business-named selectors of their own.
- `pages/*.page.js`: one Page Object per module/screen (`roles.page.js`, `users.page.js`, `audit.page.js`, ...). Each composes the Components it needs and exposes business methods; see `docs/PAGE_OBJECT_GUIDELINES.md` for the full responsibility split and the naming/reuse rules that keep this substructure from re-accumulating duplication as new modules are added.
