# Page Object Guidelines

## Why This Document Exists

The framework currently has two Page Objects (`RolesPage`, `UsersPage`) that independently reimplement the same UI patterns: sidebar navigation with expand-if-collapsed logic, search-and-filter inputs, row lookup by visible text, action buttons resolved by icon class, delete confirmation popovers, status toggles, and toast assertions. `getMessage(text)` is defined identically in both files. This is the predictable result of having no reusable layer between `BasePage` and Page Objects — every new module (Audit, Material, future modules) re-derives the same primitives, and every fix (like replacing an index-based locator with an icon-based one) has to be repeated per Page Object instead of made once.

This document defines a **Components** layer to hold those cross-cutting UI patterns, and sets rules for what belongs in `BasePage`, what belongs in a Component, and what belongs in a Page Object, so the framework scales past two modules without re-accumulating the same duplication.

## The Layer Model

```
Tests
  |
Page Objects
  |
Components
  |
BasePage
  |
Playwright
```

Each layer only talks to the layer directly below it:

- **Tests** call Page Object business methods. Tests never touch `page.locator(...)` directly and never reach into a Component.
- **Page Objects** compose Components and module-specific selectors into business methods. A Page Object may call `BasePage` directly for the handful of page-agnostic primitives (`click`, `fill`, `closeActiveDialog`), but any *UI-pattern* behavior shared by more than one Page Object belongs in a Component instead.
- **Components** wrap a UI pattern that repeats across modules (a data table, a search box, a confirmation popover, a tabbed side panel) and expose behavior relative to a root locator. Components extend `BasePage` for its primitives but hold no module-specific selectors.
- **BasePage** provides generic, page-agnostic primitives with no knowledge of any specific screen.

## BasePage Responsibilities

`BasePage` is the floor of the stack. It knows nothing about Roles, Users, Audit, or any other module. It only knows how to interact with Playwright locators safely and consistently.

Keep in `BasePage`:
- Locator resolution (`resolveLocator`, accepting either a string selector or an existing Locator).
- Resilient primitive actions used everywhere: `click` (with a force-click fallback), `fill` (with the hydration-reset retry logic already implemented), `getText`.
- Truly universal, UI-agnostic escape hatches: `closeActiveDialog` (press Escape) is a good example already in the codebase — it works identically regardless of which dialog is open.
- Nothing that assumes a specific dialog title, table shape, button icon, or business entity.

If a method needs to know a role name, a status label, or a specific button's icon class, it does not belong in `BasePage`.

## Component Responsibilities

A Component wraps one recurring **UI shape**, not a business entity. It is constructed with (or lazily resolves) a root locator and exposes methods relative to that root. Components are reusable *because* they know nothing about Roles vs. Users vs. Audit — only about "a table with rows and icon-based action buttons" or "a confirmation popover with a Yes/Cancel pair."

Concrete components this framework needs now, based on duplication already present in `RolesPage` and `UsersPage`:

- **`SidebarNavigationComponent`** — the "if the target nav link isn't visible, expand its parent group first, then scroll and click" logic currently duplicated in `RolesPage.openFromDashboard`, `UsersPage.openUserManagement`, and `AuditPage.openAuditTrails`.
- **`SearchBarComponent`** — fill-and-press-Enter-and-verify-value, currently duplicated between `RolesPage.searchRole`/`filterRolesByName` and `UsersPage.searchUser`.
- **`DataTableComponent`** — row lookup by visible text (`getRoleRowLocator` / `getUserRowLocator` are the same locator shape) and, critically, **row action buttons resolved by icon class** rather than position. Every index-based row-action bug found and fixed this iteration (`getEditRoleButton`, `getDeleteRoleButton`, `getEditUserButton`, `getDeleteUserButton` all originally used `.nth(n)` and broke under restricted permission sets that render fewer buttons) would have been fixed once, in one place, instead of four times.
- **`ConfirmationPopoverComponent`** — the "Yes, Delete" / "Yes, Restore" popover pattern. Note it renders as `role="status"`, not `role="dialog"` — a detail a Component should encapsulate once so no Page Object has to rediscover it.
- **`TabbedSidePanelComponent`** — the Add/Edit dialog shape shared by Roles (`Add New Role` / `Role Details` with Basic Details + Manage Role tabs) and Users (`Add New User` / `User Details` with Basic Details + Department Link + Security tabs): open, switch tab, read field, fill field, save, cancel, close.
- **`ToastComponent`** — `getMessage(text)` and a `expectSuccess(pattern, { timeout })` helper. This is the most trivially duplicated piece in the codebase today (byte-for-byte identical in both Page Objects) and the easiest first migration.
- **`StatusToggleComponent`** — the Active/Inactive button-pair pattern (`setRoleStatus` / `setUserStatus` are the same interaction against different dialogs).

Rules for Components:
- A Component takes a root locator (or a function returning one) in its constructor — it does not hold `this.selectors` keyed by business meaning.
- A Component's public methods describe UI interactions (`getRowByText`, `getActionButton(iconClass)`, `search(text)`, `confirm()`), never business intent (`deleteRole`, `assignMember`) — business intent stays in the Page Object.
- A Component must not import or reference another Page Object.
- A Component may be composed from other Components (e.g., `TabbedSidePanelComponent` may use `StatusToggleComponent` internally) but never from a concrete Page Object.

## Page Object Responsibilities

A Page Object represents one module/screen (Roles, Users, Audit, Material, ...). It:
- Declares module-specific selectors in `this.selectors` (headings, module-specific buttons, module-specific dialog titles).
- Instantiates the Components it needs, pointed at the relevant root locators for this screen.
- Exposes **business methods** that compose Components and selectors into the workflows tests actually call.
- Contains no generic UI-shape logic that a second Page Object would need to copy. If you find yourself writing the same 10 lines in a second Page Object, that logic was supposed to be a Component.

## Business Methods

Business methods are the only thing a test should call. They are named after user intent, not UI mechanics: `createRole(name, description)`, `assignRoleToUser(email, roleName)`, `deleteUser(email)`, `updateModulePermissions(roleName, moduleName, updates)`. A business method may:
- Call multiple Component methods in sequence.
- Perform the assertions that make the workflow's success/failure observable (a success toast, a dialog closing, a row appearing/disappearing).
- Accept plain data (strings, small objects) as arguments — never a Locator, never a raw selector string.

A business method should not be a thin wrapper around a single Component call with no added meaning — if `createRole` were just `this.dialog.fill(data); this.dialog.submit();` with no verification, it's not adding value over calling the Component directly, which signals the split is wrong. Add the verification (toast, network response check) that makes it a genuine unit of business intent, following the existing `createRole` / `createUser` pattern (both already wait for the create network response and the success toast before returning).

## Selector Rules

- All selectors for a Page Object live in that Page Object's `this.selectors` object, built in the constructor. No selector strings appear inline inside business methods except when the selector is parameterized (e.g., a row keyed by dynamic role name) and therefore must be a method, not a static property.
- Components do not expose a `this.selectors` map of business-named locators. A Component's internal selectors are implementation detail; only its methods are public.
- Prefer `getByRole` with an accessible name. When a role/name selector is ambiguous or unavailable, prefer a stable attribute the application itself won't casually change (an icon's class, e.g. `svg.lucide-trash-2`) over a positional index. Positional indices (`.nth(n)`) silently break the moment the number of rendered elements changes for reasons unrelated to the test (a permission set that hides one button, a feature flag, a new column) — this framework has already hit that failure mode four times in one iteration (`getEditRoleButton`, `getDeleteRoleButton`, `getEditUserButton`, `getDeleteUserButton`). Treat any remaining `.nth(n)` on a row/list of interactive elements as a defect to fix opportunistically, not a stable pattern to imitate.
- Never assume a wrapping container's ARIA role without checking the live app. The delete-confirmation popover looks like a dialog visually but is `role="status"`; a selector written against `role="dialog"` will pass for one permission level and silently fail for another. When in doubt, target the specific interactive element (the button, the input) rather than a semantic wrapper you haven't confirmed.

## Naming Conventions

- `getX(...)` — returns a Locator or Component instance. Never performs an action or assertion. Safe to call any number of times.
- `openX()` / `closeX()` — perform the action that transitions a dialog/panel from hidden to visible or back, and wait for that transition to complete. `openX` should leave the caller in a state where `getX`-returned locators for that panel are safe to use immediately.
- `assertX()` / `verifyX()` — pure assertions, no state mutation. Reserved for read-only checks a test wants to call directly (e.g. `assertPageLoaded`).
- `fillX(value)` / `setX(value)` / `selectX(value)` — mutate a single form field or control, named after the field, not the widget type (`setRoleStatus`, not `clickStatusButton`).
- Business workflow methods (`createRole`, `deleteUser`, `assignRoleToUser`) read as an instruction to the application in plain domain language, with no UI vocabulary (no "Click", "Dialog", "Button" in the name).
- A method name should not encode which Component implements it. `getEditRoleButton` is correct; `getEditRoleButtonFromDataTable` is not — callers shouldn't need to know or care.

## Reusability Rules

- **The second occurrence is the trigger.** The first time a pattern is written, it's a Page Object method. The moment a second Page Object needs the same UI shape, extract it into a Component and refactor both call sites in the same change — don't let a third or fourth copy accumulate first. `getMessage`, the icon-based row-action lookup, and the delete-confirmation button are already past this threshold and are the first candidates to extract.
- **Components are grouped by UI shape, not by domain.** There is no `RoleTableComponent` and `UserTableComponent` — there is one `DataTableComponent` used by both Page Objects, because the table markup and interaction pattern (search, filter, row-by-text, icon-based row actions) is identical; only the column data and business meaning differ, and that stays in the Page Object.
- **A Component must work with zero knowledge of which Page Object is using it.** If a Component needs an `if (moduleName === 'Roles')` branch to behave correctly, it's not actually shared behavior — split it, or the branch belongs in the Page Object layer instead.
- **Prefer composition over inheritance.** A Page Object holds Component instances as properties (`this.table = new DataTableComponent(...)`); it does not extend a Component class. `BasePage` is the one exception to this (Page Objects extend `BasePage` for its primitives), because `BasePage` has no state of its own to conflict with.
- **Don't promote speculatively.** A UI pattern used by exactly one Page Object stays in that Page Object until a second consumer exists. Building a Component for a hypothetical future module is exactly the kind of premature abstraction this framework should avoid — extract when the duplication is real, not anticipated.
