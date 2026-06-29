# Reporter and Logging Module

## Purpose

Provide centralized structured logging and reporting service composition.

## Files

- `core/reporter/logger.js`: structured logger implementation.
- `core/reporter/index.js`: reporter services factory.

## Capabilities

- Log levels: `debug`, `info`, `warn`, `error`.
- Console logging and file logging toggles.
- JSON line log persistence in `reports/logs`.
- Child loggers for contextual metadata.

## Why Centralized Logging

- Single audit trail across planner/worker/healer/engine.
- Standardized event payloads for future Allure and analytics adapters.
- Simplifies troubleshooting by preserving run context.

## Extension Direction

- Add report adapters (HTML/Allure/custom JSON) behind reporter contracts.
- Add transport sinks (HTTP/ELK/Datadog) without touching callers.
