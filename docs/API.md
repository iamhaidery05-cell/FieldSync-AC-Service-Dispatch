# API contract

Use /swagger for live schemas and /swagger/v1/swagger.json for OpenAPI. Base /api. Body names use camel case. POST login with login and password, then paste the returned token in Swagger Authorize. Protected requests require Authorization Bearer JWT. The server validates role, active user and account revision each request. Sign-in is rate limited. Tokens expire after 10 hours.

| Method and path | Access | Meaning |
|---|---|---|
| POST login | Public | Returns token, name, id and role |
| GET users, users/{id} | Office | Admin sees accounts, planner sees active technicians only |
| POST users, PUT or DELETE users/{id} | Admin | Name, login, password, role, active. Omit password on update to keep it |
| GET customers, customers/{id} | Office | Names and contact details |
| POST customers, PUT or DELETE customers/{id} | Office | Name and contact |
| GET sites, sites/{id} | Office | Address, customer and coordinates |
| POST sites, PUT or DELETE sites/{id} | Office | customerId, address, lat, lng |
| GET jobs | Signed in | Optional staffId, from, to and status. Field accounts always limited to their own jobs. Dates inclusive. status=Overdue filters open visits past their end time. Results include originalId and revisitId where linked |
| GET jobs/{id} | Office or owner | Visit details, site, contact and linked visit IDs. createdBy and assignedBy come from history. staff identifies the technician. |
| POST jobs, PUT or DELETE jobs/{id} | Office | title, description, siteId, workDate, startTime, endTime, priority. Use current version on edit. Only Created jobs editable |
| POST jobs/{id}/assign | Office | staffId and version. Returns 409 if stale or already assigned |
| POST jobs/{id}/revisit | Office | For a failed visit send staffId, workDate, startTime and endTime. Returns the assigned visit ID. A duplicate returns 409. |
| POST jobs/{id}/start | Owner | Assigned to Started. Only one active visit per worker |
| POST jobs/{id}/fail | Owner | Started to Failed with reason |
| POST jobs/{id}/report | Owner | Multipart notes, photos (1–3 files) and signature. Completes the job atomically |
| GET jobs/{id}/report and jobs/{id}/history | Office or owner | Base64 images, notes or ordered audit |
| GET duty, POST duty/start, POST duty/end | Field | Current session, weekday start, idempotent end |
| POST locations | Field | lat, lng, optional nonnegative accuracy. Requires current duty |
| GET positions | Office | Latest fresh position with current visit |
| GET dashboard | Office | Completion events today, active visits, overdue open work, unassigned and status totals |

Use YYYY-MM-DD and HH:mm Pakistan local scheduling. Audit times are UTC. DELETE archives records. A referenced customer or site cannot be archived. Linked staff must finish open visits first. Send JPEG or PNG files up to 5 MB each and a canvas signature up to 1 MB. SkiaSharp checks format, dimensions and pixel decoding, then re-encodes before storage. Invalid fields return 400 with field/message or ASP.NET validation errors. Other codes include 401 unauthenticated, 403 unauthorized, 404 unavailable, 409 conflict, 429 rate limit and 503 service failure.

The assignment transaction locks the job, checks Created plus the client's version, updates with a version predicate and appends history. A second writer rechecks after the lock and receives a conflict. Report storage uses the same transaction boundary to avoid partial completion.
