# Field visits and GPS

Review owner - Muhammad Uzair

## Files to inspect

- frontend/src/main.ts
- frontend/src/app.html
- backend/Controllers/JobsController.cs
- backend/Repositories/Jobs.cs
- frontend/src/tracking.ts
- backend/Controllers/TrackingController.cs
- backend/Repositories/Tracking.cs
- backend/Services/Retention.cs
- docs/PRIVACY.md

## Manual checks

These are expected outcomes. Record actual results only after running the checks on the shared setup.

- [ ] Start an assigned visit as the technician.
- [ ] On a weekday start duty on HTTPS, allow location and check the office map.
- [ ] End duty and verify a new ping is rejected. Check weekend restrictions separately.
