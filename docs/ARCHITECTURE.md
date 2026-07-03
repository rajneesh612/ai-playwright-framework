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
- Calls Page Object business methods exclusively — never a Component, never a raw Playwright locator.

2. Interaction Layer (`pages/`)

The Interaction Layer is itself concentric, so that a UI pattern shared by two modules is written once instead of once per module:

```
Page Objects
    |
Components
    |
BasePage
    |
Playwright
```

- **Page Objects** (`pages/*.page.js`) — one per module/screen. Hold module-specific selectors and expose business methods (`createRole`, `assignRoleToUser`, `deleteUser`) that compose Components into the workflows tests call. Prevents selector sprawl in test files.
- **Components** (`pages/components/`) — reusable UI-shape building blocks used by more than one Page Object: data tables (row lookup, icon-based row actions), search bars, sidebar navigation with expand-if-collapsed logic, confirmation popovers, tabbed side panels, toasts, status toggles. A Component knows a UI shape, never a business entity.
- **BasePage** (`pages/base.page.js`) — generic, page-agnostic primitives (resilient click/fill, locator resolution, `closeActiveDialog`) with no knowledge of any specific screen.

See `docs/PAGE_OBJECT_GUIDELINES.md` for the full responsibility split, naming conventions, and the rule for when a pattern must move from a Page Object into a Component.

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

## Framework Development Rules

These rules exist because they were already violated once: `RolesPage` and `UsersPage` independently reimplemented the same sidebar-navigation, search, row-lookup, icon-based-button, delete-confirmation, and toast logic, including a byte-for-byte duplicate `getMessage(text)` method in both files. The rules below prevent that from recurring as more modules are added.

1. **A UI pattern used by two Page Objects must live in a Component, not in either Page Object.** The second occurrence is the trigger to extract — don't wait for a third. See `docs/PAGE_OBJECT_GUIDELINES.md` → Reusability Rules.
2. **Business logic (workflow orchestration, success verification) lives only in Page Object business methods**, never in a Component and never in a test. A Component exposes UI-shape operations (`search(text)`, `getActionButton(iconClass)`); it does not know what "successfully deleted" means for a given entity.
3. **No positional locators (`.nth(n)`) on lists of interactive elements** where the number or order of elements can vary by permission, feature flag, or data state. Use `getByRole` with an accessible name, or a stable attribute (icon class) instead. This framework has already broken this rule four times in one iteration and fixed all four the same way.
4. **Don't assume a wrapping element's ARIA role without verifying it against the running app.** A visually dialog-like popover may be `role="status"`; write the selector against the specific element you need (usually the button), not an unverified semantic wrapper.
5. **A new module's Page Object should mostly assemble Components, not write new UI-interaction primitives.** If a new module needs a genuinely new interaction pattern, it becomes a new Component (usable by the next module too) rather than a private method on the one Page Object that happens to need it first.
6. **Selectors are declared, not scattered.** All static selectors for a Page Object live in `this.selectors` in the constructor; all selectors for a Component are private to that Component. No inline `page.locator(...)` calls inside business methods except where the locator must be parameterized (e.g., a row keyed by dynamic text).
