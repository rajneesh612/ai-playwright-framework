# Architecture

## Goal

Build an enterprise automation framework where AI capabilities are integrated without coupling business intent, test orchestration, and browser interaction.

## Architectural Style

- Clean Architecture with concentric responsibility boundaries.
- Dependency Inversion: outer layers depend on abstractions, not concrete providers.
- Separation of Concerns across `tests`, `pages`, `core`, and `ai`.

## Layers

1. Test Layer (`tests/*`)
- Contains scenario intent only.
- Must not contain locator details or orchestration logic.

2. Interaction Layer (`pages/`)
- Page Objects encapsulate selectors and UI flows.
- Prevents selector sprawl in test files.

3. Application Layer (`core/*`)
- Coordinates execution, browser lifecycle, locators, reporting, and control flow.
- Holds framework policies and deterministic execution behavior.

4. Intelligence Layer (`ai/*`)
- Planner generates execution plans.
- Worker executes plan steps through Page Objects.
- Healer performs failure recovery and locator healing.

5. Persistence and Artifacts
- `ai/memory/` for JSON memory stores.
- `reports/`, `screenshots/`, `traces/` for run outputs.

## SOLID Mapping

- SRP: each folder has one reason to change.
- OCP: new providers/strategies plug in via contracts.
- LSP: interchangeable implementations for planner/worker/healer interfaces.
- ISP: thin role-based interfaces for each component.
- DIP: engine depends on abstractions for AI providers and storage.

## Why This Works for Enterprise

- Predictable test execution with clear extension seams.
- AI can evolve independently from Playwright mechanics.
- Easier governance, observability, and maintenance over time.
