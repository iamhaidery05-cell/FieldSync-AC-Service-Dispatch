# DI-322 · FieldSync team contributions
Project 3 | Field force scheduling and tracking

## Team responsibilities

Each member covers the user interface, API behaviour and test scenario for one part of the service visit.

| Member | Responsibility | Key files | Test to demonstrate |
|---|---|---|---|
| Murtaza Ali (BCSF23M553) | Planner dashboard, job creation, day/week schedules and assignment | `main.ts`, `JobsController.cs`, `Jobs.cs` | Assign the same job from two sessions. The stale request gets 409 and the first assignment remains. |
| Muhammad Uzair (BCSF23M551) | Mobile visit list, starting work, duty controls, GPS and live map | `tracking.ts`, `TrackingController.cs`, `Tracking.cs`, `Retention.cs` | End duty and verify the API rejects further location updates. |
| Azeem Aslam | Login, role permissions, staff, customers and sites | `api.ts`, `SessionController.cs`, `IdentityService.cs`, `DirectoryController.cs`, `Directory.cs` | Verify an admin can manage staff and a planner receives 403 for the same restricted request. |
| Rao Yousaf | Report drafts, photos, signature, completion history, failures and revisits | `report.ts`, `Images.cs`, `Jobs.cs`, `Revisits.cs` | Recover a draft after an offline submission. On a separate failed visit, verify a revisit preserves the original reason. |

## Assistance

Codex helped compare the specification with the implementation, revise the demo and organise test evidence. Each member is responsible for explaining their own work in the viva.
