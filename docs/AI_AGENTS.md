# AI Agents

The framework is built around three independent agents:

## Planner

- Input: high-level testing goal.
- Output: execution-plan JSON.
- Responsibilities:
  - Interpret goal intent.
  - Build ordered, machine-readable steps.
  - Avoid direct browser interaction.

## Worker

- Input: execution-plan JSON step.
- Output: step result and telemetry.
- Responsibilities:
  - Execute steps using Page Objects only.
  - Avoid business decisions and strategy.
  - Emit structured execution events.

## Healer

- Input: failure context from executor/worker.
- Output: recovery action and updated locator state.
- Responsibilities:
  - Retry policies.
  - Self-healing locator recovery.
  - Persist healed locators to memory.

## Agent Contracts (Design Direction)

- Each agent exposes a narrow interface and returns normalized payloads.
- Engine orchestrates agents but does not embed provider-specific behavior.
- Enables future adapters for OpenAI, Ollama, MCP, LangGraph, CrewAI, AutoGen.
