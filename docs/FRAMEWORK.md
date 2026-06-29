# Framework Overview

## Execution Backbone

Playwright Test Runner remains the official runner. Test files trigger fixtures and framework services; framework services coordinate AI and browser actions.

## Core Modules

- `core/browser`: browser/context/page lifecycle.
- `core/engine`: orchestrates planner -> worker -> healer lifecycle.
- `core/executor`: deterministic execution loop for plan steps.
- `core/locator`: locator resolution, fallback, and healing-aware lookup.
- `core/reporter`: normalized event stream for report adapters.

## AI Modules

- `ai/planner`: transforms goals into execution-plan JSON.
- `ai/worker`: executes plan steps through Page Object methods.
- `ai/healer`: retry and self-healing recovery strategy.
- `ai/prompts`: provider-agnostic prompt templates.
- `ai/memory`: JSON repositories for long-term run intelligence.

## Quality Attributes

- Maintainability through strict boundaries.
- Extensibility for new AI providers and report channels.
- Reliability via retries, traces, and centralized error handling.
- Traceability with structured memory and reporting artifacts.
