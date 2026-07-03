# Material Module Test Plan

## Objective

Validate Material module user workflows, data correctness, and operational actions based on discovered UI capabilities.

## In Scope

- Material navigation paths
- Material inventory indicators and alerts
- Procurement Decision Matrix interactions
- Material-related quick actions and operational links
- Category and inventory-related routing from Material surfaces

## Out of Scope

- Test implementation code
- Worker/Engine internal mechanics
- Non-material domains except where directly linked (for example, inventory pages linked from material context)

## Preconditions

- Valid authenticated user with Material Management access.
- Environment with predictable seed data (or known baseline fixtures).
- Oracle/ERP sync dependencies available where applicable.

## Test Areas and Scenarios

## 1. Navigation and Access
- Verify `Material Management` is visible to authorized roles.
- Verify dashboard link `Materials` routes to `/material-management/materials`.
- Verify dashboard link `Material Categories` routes to `/material-management/categories`.
- Verify linked inventory pages open correctly from Inventory & Materials section.

## 2. Material KPI and Alert Surfaces
- Validate `Materials in WIP` KPI is rendered and non-empty.
- Validate critical stock alert cards contain:
  - material identifier
  - actionable message
  - timestamp
- Validate alert count consistency between summary and listed cards.

## 3. Procurement Decision Matrix
- Verify search field accepts material ID and material name terms.
- Verify table headers match expected schema:
  - Material ID, Material Name, Current Stock, Reorder Point, Lead Time, Priority, Suggested Action
- Verify row values format sanity:
  - numeric stock values
  - lead time with unit
  - priority values within allowed set
- Verify `Suggested Action` aligns with stock and reorder point logic.
- Verify rows-per-page selector options and pagination control behavior.

## 4. Filters and Export
- Verify `Filters` opens expected filtering controls.
- Verify each filter modifies row set deterministically.
- Verify `Export` triggers downloadable output.
- Validate export content schema aligns with displayed columns.

## 5. Material Operational Actions
- Verify `Create PO` action availability for low-stock alert cases.
- Verify `Create PO` action result feedback (success/failure messaging).
- Verify `Trigger Sync` action availability and completion status feedback.
- Verify sync action updates related material indicators when successful.

## 6. Material Categories
- Verify categories page opens and loads list/state correctly.
- Verify category search/filter/sort behavior (if available).
- Verify category CRUD permissions and validation rules (if available).

## 7. Reliability and Error Handling
- Verify graceful UI behavior for empty matrix datasets.
- Verify error states for failed sync/export/PO actions.
- Verify stale data refresh behavior after action completion.

## 8. Security and Permissions
- Verify unauthorized roles cannot access Material Management routes/actions.
- Verify sensitive actions (PO creation, sync trigger) are role constrained.

## 9. UX and Accessibility Checks
- Keyboard navigation through search/filter/table controls.
- Focus order and visible focus indicators.
- Accessible labels for key controls (search, filters, export, pagination).

## Test Data Strategy

- Baseline materials with:
  - below reorder point
  - at reorder threshold
  - above reorder point
- Variation by lead time and priority.
- At least one long material name and special-character material name.

## Prioritization

### P1 (Critical)
- Navigation to materials/categories
- Alert correctness for low stock
- Procurement matrix integrity
- Create PO and Trigger Sync basic flow

### P2 (High)
- Filters/export behavior
- Pagination/rows-per-page
- Category operations

### P3 (Medium)
- Accessibility enhancements
- Edge-case formatting and long-string handling

## Exit Criteria

- All P1 scenarios pass.
- No open severity-1 or severity-2 defects in material critical flows.
- Data consistency validated between alerts, matrix, and action outcomes.

## Traceability Back to Discovery

This plan maps directly to discovered capabilities documented in:
- `docs/MATERIAL_MODULE_DISCOVERY.md`
