# Worker Module

## Purpose

Execute planner-produced steps using Page Object methods only.

## Responsibilities

- Receive normalized plan step.
- Resolve the target Page Object.
- Execute mapped action method.
- Return structured success/failure result.

## Non-Responsibilities

- No strategy creation.
- No business-level test decisions.
- No direct healing policy logic.

## Design Notes

- Action dispatch table maps `action` keys to Page Object functions.
- Worker emits telemetry events for start/success/failure.
- Worker failures include locator/action context for healer consumption.

## Contract Direction

Input: `{ step, pages, context }`
Output: `{ ok, data, error, durationMs }`
