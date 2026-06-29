# Planner Module

## Purpose

Convert human-readable testing goals into deterministic execution-plan JSON consumed by the executor.

## Responsibilities

- Parse goal and context.
- Produce ordered steps with action metadata.
- Include preconditions and assertions in structured form.
- Keep output provider-agnostic.

## Non-Responsibilities

- No direct Playwright calls.
- No locator ownership.
- No retry/healing decisions.

## Expected JSON Shape (Baseline)

```json
{
  "goal": "Validate user login",
  "suite": "smoke",
  "steps": [
    {
      "id": "step-1",
      "page": "LoginPage",
      "action": "navigate",
      "input": { "url": "/login" },
      "assert": null
    }
  ]
}
```

## Extension Points

- Multiple planner strategies by suite type.
- Provider adapters (OpenAI/Ollama/etc.) behind an interface.
