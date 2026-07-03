# Material Module Discovery

## Scope and Evidence

This discovery is based on existing Playwright execution artifacts in this repository, not on newly generated tests.

Primary evidence sources:
- `playwright-report/data/d6e1d31fc0dddc120b09d22dfd016e8e26803bb5.md`
- `test-results/smoke-login-Smoke---Login-Logout-after-Login-if-available--chromium/error-context.md`

## UI Entry Points

Observed navigation and deep links related to Material domain:
- Sidebar section/button: `Material Management`
- Dashboard quick link: `Materials` -> `/material-management/materials`
- Dashboard quick link: `Material Categories` -> `/material-management/categories`
- Related inventory links:
  - `/inventory/stock-details`
  - `/inventory/locations`
  - `/inventory/mrn-receipts`

## Observed Material-Centric Widgets

### 1. Inventory and Material Summary Signals
- KPI text: `+8.7% 342 Materials in WIP`
- Critical alert example: `Material MAT-12345 below reorder point. Immediate action required.`

### 2. Alerts and Actions
- Alert panel with active count and timestamped items.
- CTA actions that impact material flow:
  - `Create PO`
  - `Trigger Sync`
  - `View All Alerts (5)`

### 3. Procurement Decision Matrix
Observed as a tabular material planning surface with controls:
- Search: `Search Material ID or Name`
- Actions: `Filters`, `Export`
- Data table columns:
  - Material ID
  - Material Name
  - Current Stock
  - Reorder Point
  - Lead Time
  - Priority
  - Suggested Action
- Pagination controls and rows-per-page selector.

## Core User Workflows (Discovered)

### Workflow A: Material Situation Awareness
1. User lands on dashboard.
2. Reviews material KPI (`Materials in WIP`).
3. Checks critical stock alerts for specific Material IDs.

### Workflow B: Reorder Decision Support
1. User opens Procurement Decision Matrix.
2. Searches for material by ID/name.
3. Uses stock/reorder/lead-time/priority fields to decide action.
4. Uses suggested action text (for example, `Order N Units`) as guidance.

### Workflow C: Material Navigation to Detail Modules
1. User enters Material Management via sidebar or dashboard shortcuts.
2. Navigates to:
   - Materials list
   - Material Categories
   - Stock Details
   - MRN Receipts
3. Proceeds to downstream inventory or classification tasks.

### Workflow D: Operations and Audit Context
1. User monitors recent activity feed for material updates.
2. Example observed entry: `Material record updated` with quantity adjustment context.

## Functional Boundaries Inferred from UI

Likely bounded areas in the Material domain:
- Material master/listing
- Category management
- Stock visibility and replenishment triggers
- Procurement recommendation support
- ERP sync and operational event surfaces

## Risks and Unknowns

Not yet confirmed from current artifacts:
- Create/Edit/Delete material form behaviors
- Validation rules and field constraints for materials/categories
- Permission model for Material Management actions
- Export format details and filter semantics
- Exact behavior of `Create PO` and `Trigger Sync`

## Notes

- The available evidence came from a dashboard state after login, not a dedicated walkthrough of each material screen.
- This document should be updated after targeted Material module exploration runs.
