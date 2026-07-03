# Enterprise AI Playwright Framework (JavaScript)

This repository evolves a default `npm init playwright@latest` scaffold into a production-ready, AI-augmented test automation framework.

## Design Principles

- JavaScript only (no TypeScript).
- Playwright Test Runner remains the execution backbone.
- Clean Architecture boundaries to isolate concerns.
- SOLID-aligned modules for extensibility and maintainability.
- Incremental delivery: implement one module at a time.

## Current Status

- Phase 1 complete: folder structure created.
- Phase 2 (Module 1) complete: documentation baseline created.
- Next: implement runtime modules incrementally (config, logging, memory, planner, worker, healer, engine, reports).

## High-Level Layers

- `tests/*`: scenario intent (smoke/regression/api).
- `fixtures/`: Playwright fixture wiring.
- `pages/`: Page Objects, composed from a shared `pages/components/` layer (see `docs/PAGE_OBJECT_GUIDELINES.md`).
- `core/*`: execution orchestration and platform services.
- `ai/*`: planning, execution delegation, healing, prompts, and memory.
- `reports/`, `screenshots/`, `traces/`: execution artifacts.

## Documentation Index

- `docs/ARCHITECTURE.md`
- `docs/FRAMEWORK.md`
- `docs/AI_AGENTS.md`
- `docs/WORKFLOW.md`
- `docs/PROJECT_STRUCTURE.md`
- `docs/PAGE_OBJECT_GUIDELINES.md`
- `docs/config.md`
- `docs/reporter.md`
- `docs/planner.md`
- `docs/worker.md`
- `docs/healer.md`
