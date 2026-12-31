# DI-322 | Project 3 | FieldSync

The DI-322 handout sets the deadline at 11:59 pm on Tuesday 22 December 2026. The repository freezes then. The 5 to 10 minute demo and individual questions follow later.

## Group registration

- [ ] Confirm the CR has one row per member in the class spreadsheet with group number, name, roll number and project number 3. The CR sends the consolidated file.

## Design and implementation evidence

| Area | What to inspect | Evidence |
|---|---|---|
| Design | Screen sketches, visit states, table relationships and application layers | [Specification](SPECIFICATION.md), [architecture](architecture.svg) and [schema](../database/schema.sql) |
| Access and records | JWT, role permissions, staff, customers, sites, jobs and archive rules | [API](API.md) and [integration checks](../frontend/integration.mjs) |
| Dispatch | Day and week schedules, filters, backlog, overdue visits, competing assignments and revisits | [Office screens](../frontend/src/app.html) and [test results](TESTING.md) |
| Field work | Ordered visits, contact details, status history, notes, photos, signatures and offline retry | [Report form](../frontend/src/report.ts) and [browser tests](../frontend/integration.mjs) |
| Tracking | Dashboard, map, duty hours, stale positions and deletion of old location data | [Privacy guide](PRIVACY.md) and [clock tests](../tests/Clock.cs) |
| Usability | Loading, empty and error states, confirmations and phone layout | [Screens](../frontend/src/app.html) and [testing limitations](TESTING.md) |
| Reproduction | Windows setup, demo accounts, sample records and automated tests | [README](../README.md) and [seed data](../database/seed.sql) |

## Team observations

- [x] General visual review of the interface passed.
- [x] The browser displayed the location permission prompt.

## Remaining work

- [ ] Test the camera, signature, offline retry and live GPS on a physical phone over trusted HTTPS. Record the device, browser, date and observations in [Testing](TESTING.md).
- [ ] Review the one-page [team statement](CONTRIBUTIONS.md) with the parts each member actually built. Check the rendered page length.
- [ ] Keep individual commit history intact, check for credentials, agree on an open-source licence and publish the source to the [team repository](https://github.com/iamhaidery05-cell/FieldSync-Team4) and verify a fresh checkout.
- [ ] Each member demonstrates a workflow and explains the corresponding code and test. See the [demo guide](DEMO.md).

## Interface checks before the demo

- [ ] On a phone, operate the visit and report screens one-handed. Check readability, contrast, consistent status colours and thumb-sized buttons.
- [ ] On each data screen, test a slow response, no results and a failed request. Check recovery after reconnecting.
- [ ] Check confirmation before destructive actions, feedback after saves, client validation and server errors beside the affected fields.
- [ ] Open [live Swagger](http://127.0.0.1:5090/swagger) after startup. The API notes supplement the running documentation.

## Assessment

| Design | Implementation | Documentation | Extended problems | Demo and viva |
|---|---|---|---|---|
| 25 | 25 | 20 | 15 | 15 |
