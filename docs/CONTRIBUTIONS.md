# DI-322 · FieldSync team plan
Project 3 | Field force scheduling and tracking

## Proposed four-person split

Each person owns the UI, API behaviour and test for one workflow. Add the missing roll numbers before submission. Before submission, record what each person actually changed and tested.

| Member | Responsibility | Files to trace | Test to demonstrate |
|---|---|---|---|
| Murtaza Ali (BCSF23M553) | Planner dashboard, job creation, day/week schedules and assignment | `main.ts`, `JobsController.cs`, `Jobs.cs` | Assign the same job from two sessions. The stale request gets 409 and the first assignment remains. |
| Muhammad Uzair (BCSF23M551) | Mobile visit list, starting work, duty controls, GPS and live map | `tracking.ts`, `TrackingController.cs`, `Tracking.cs`, `Retention.cs` | End duty and verify the API rejects further location updates. |
| Azeem Aslam (roll number pending) | Login, role permissions, staff, customers and sites | `api.ts`, `SessionController.cs`, `IdentityService.cs`, `DirectoryController.cs`, `Directory.cs` | Verify an admin can manage staff and a planner receives 403 for the same restricted request. |
| Rao Yousaf (roll number pending) | Report drafts, photos, signature, completion history, failures and revisits | `report.ts`, `Images.cs`, `Jobs.cs`, `Revisits.cs` | Recover a draft after an offline submission. On a separate failed visit, verify a revisit preserves the original reason. |

Coordinate edits to `app.html` and `main.ts` by screen. In the shared jobs code, Murtaza handles creation and assignment, Uzair handles starting a visit, and Rao Yousaf handles completion, failure and revisits.

## Original two-person contribution record

## Murtaza Ali (BCSF23M553) | Office scheduling

My part covers the planner dashboard, day and week schedules, and the form for assigning a technician. On the backend, my responsibilities include checking the job version before assignment and linking a new visit to a failed one without losing the original reason.

- Frontend files include `main.ts` and `app.html`.
- Backend files include `JobsController.cs`, `Jobs.cs` and `Revisits.cs`.
- My test case covers two planners assigning the same visit. Only the first assignment should succeed. The other planner should receive HTTP 409.

## Muhammad Uzair (BCSF23M551) | Field visits and reporting

My part covers the mobile visit list, duty controls and service report form. On the backend, my responsibilities include checking that a technician is on duty before accepting a location and saving the notes, photos and signature with the completed visit.

- Frontend files include `app.html`, `tracking.ts` and `report.ts`.
- Backend files include `TrackingController.cs`, `Tracking.cs`, `JobsController.cs` and `Jobs.cs`.
- My test cases cover stopping location updates after duty ends and recovering a report draft after a failed upload.

## Assistance

Codex helped compare the specification with the implementation, revise the demo and organise test evidence. Each member is responsible for explaining their own work in the viva.
