# Healer Module

## Purpose

Recover from execution failures with controlled retries and self-healing locator strategies.

## Responsibilities

- Inspect failure context.
- Choose recovery strategy.
- Attempt retry/fallback.
- Persist healed locator entries in memory.

## Supported Recovery Types

- Immediate retry (transient issues).
- Alternate locator fallback.
- Action-level fallback (for known UI variants).

## Memory Integration

Healer writes to JSON stores in `ai/memory`:

- healed locators
- execution history
- failed executions
- planner history

## Guardrails

- Max retry limits to avoid infinite loops.
- Deterministic strategy ordering.
- Full failure artifact linkage for auditability.
