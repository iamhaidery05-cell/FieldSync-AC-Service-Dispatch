# Verification report · 20 December 2026 PKT

Windows, .NET SDK 10.0.405, MySQL 8.4.9, Node 24.22.3, Angular 22.3.2 and installed Edge. See tests/run.ps1, tests/Clock.cs and frontend/integration.mjs. The project uses actual MySQL in a fresh timestamped test schema. The browser tests simulate network loss, a touch screen and report attachments. The duty tests use a controlled clock.

| Check | Observed result |
|---|---|
| General UI review | Passed according to team feedback. Detailed interaction checks are listed in [Requirements](REQUIREMENTS.md). |
| Location permission | Passed. The team observed the browser asking for location access. Receiving coordinates and showing a live marker remain unverified. |
| Angular production build | Passed. Bundles emitted. Leaflet 1.9.4 explicitly allowed as CommonJS. |
| API and clock test build | Passed with zero warnings and errors on final run. |
| Provisioning | Isolated server started, schema and seed applied, repeat setup preserved demo. JWT sign-in and dashboard confirmed through Edge. |
| Access control | Bad password and anonymous dashboard rejected. Field dashboard and planner account mutation forbidden. Foreign visit inaccessible and staff filter override ineffective. |
| CRUD | API created, read, updated and archived a user, customer, site and job. Reading archived items returned 404. Linked site archive returned 409. |
| Schedule and race | Date/status filter matched seed. Two separately authenticated planner sessions used the same version and different technicians. One HTTP 200 and one 409. History had only creation and assignment. |
| State machine | Failure before start, wrong owner, blank reason and terminal restarts rejected. Valid fail and completion persisted. Completion had four ordered audit states. |
| Duty and retention | Fixed Friday clock with real MySQL verified active point, five-minute expiry, end, midnight boundary, Saturday block and purge. Sunday API rejected start and off-duty ping. |
| Phone-sized browser | 390 × 844 Edge touch viewport rendered without horizontal overflow on the visit list. Opened visit, started work and signed using simulated pointer movement. Invalid image payload rejected at signature check. |
| Offline retry | Disabled browser network on submit. Draft survived close and reopen, restored notes and images, and completed after retry. API returned signature and photo. Dashboard showed one completion. |
| Office browser | Admin screens opened. Job form rejected reversed times then created a valid visit. Confirmed assignment showed Assigned. Week and Leaflet container rendered. |
| Revisit | The original failure reason remained visible. The technician could open and start the upcoming replacement. A duplicate request returned 409 and a field account received 403 when scheduling. |
| Job ownership | The API ignored supplied creator and staff overrides. The technician could distinguish the planner who created the visit from the administrator who assigned it. |
| Swagger | Live OpenAPI JSON served during startup checks. |

## Resolved issues
The first revisit test failed because the application account lacked permission for the original locking query. The link check now uses FOR SHARE. The regression test checks that a second revisit for the same failure returns 409.

To repeat the suite, follow [the test instructions](../README.md#tests). The [browser and API checks](../frontend/integration.mjs) cover the two-planner conflict and offline retry. The [clock tests](../tests/Clock.cs) cover duty boundaries and retention.

## Remaining checks and limitations
- Physical phone, camera and trusted HTTPS with real sensor coordinates are pending. Automated tests did not measure GPS accuracy, external map tile availability or background tracking. No always-on guarantee is made.
- Simulated evidence was a screenshot and canvas mark. Check actual JPEG orientation, HEIC conversion on the phone, bandwidth and device storage limits. JPEG and PNG only.
- Loading, empty and error handling are implemented. Every failure, keyboard path and assistive technology combination has not been tested. Test manual recovery on slow connections.
- Test schemas persist locally. No production deployment, backup recovery or clean second-machine install was performed. Verify the README on the submission machine.
- Leaflet and OpenStreetMap require internet for tiles. Signature and photo records remain in the database. Review privacy and retention before use with real people.

## Manual checks by workflow

### Login and directory

- [ ] Reject an incorrect password.
- [ ] As administrator inspect staff and a customer site.
- [ ] Verify the planner cannot change staff accounts even through the API.

### Field visits and GPS

- [ ] Start an assigned visit as the technician.
- [ ] On a weekday start duty on HTTPS, allow location and check the office map.
- [ ] End duty and verify a new ping is rejected. Check weekend restrictions separately.

### Scheduling and assignment

- [ ] Reject a reversed time window, then save a valid visit.
- [ ] Find the visit in Day and Week.
- [ ] Open Assign twice before saving. The stale save returns 409 and preserves the first technician.

### Reports and revisits

- [ ] Enter notes, a JPEG and signature. Submit offline and reopen after reconnecting.
- [ ] Verify the draft restores, then submit and inspect evidence and history.
- [ ] Fail another visit with a reason and schedule a revisit. Check that the original reason remains.
