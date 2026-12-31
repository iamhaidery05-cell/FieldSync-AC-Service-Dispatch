# Scheduling and assignment

Review owner - Murtaza Ali

## Files to inspect

- frontend/src/main.ts
- frontend/src/app.html
- backend/Controllers/JobsController.cs
- backend/Repositories/Jobs.cs
- backend/Services/Rules.cs
- frontend/src/fields.ts
- README.md
- docs/CONTRIBUTIONS.md
- docs/DEMO.md

## Manual checks

These are expected outcomes. Record actual results only after running the checks on the shared setup.

- [ ] Reject a reversed time window, then save a valid visit.
- [ ] Find the visit in Day and Week.
- [ ] Open Assign twice before saving. The stale save returns 409 and preserves the first technician.
