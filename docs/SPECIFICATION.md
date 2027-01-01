# FieldSync | AC repair dispatch

## Scope and users

The office books visits at customer properties. Technicians use their phones to find the next visit, report work and share their position during duty. Administrators also manage identities. Billing, skills matching and route optimisation are outside the scope.

## Assumptions and decisions
Visits use Pakistan time and must start and end on the same day. The office can edit a visit while it is in Created status. Once assigned, the technician and time window are fixed.

Suppose two planners open the same visit at version 1. One assigns Hira and the other selects Omar. If Hira's assignment reaches the database first, the transaction increments the version to 2. The second request receives HTTP 409. The planner must refresh to see Hira's assignment.

A technician can have several bookings but only one visit in progress. MySQL enforces this with a unique generated column, Jobs.CurrentWorker. It contains the technician ID only while the visit is Started. This prevents two simultaneous starts even from different browser tabs. It does not prevent overlapping bookings.

A completed visit needs notes, a photo and a signature. If submission fails, the technician can reopen the draft on the same browser and retry. A failed visit requires a reason.

![Architecture](architecture.svg)

Angular shares screens and form controls. Controllers bind requests, services validate business rules and repositories own parameterised SQL. A MySQL transaction keeps report, job and history consistent. Swagger exposes the HTTP contract.

## Relationships
```mermaid
erDiagram
 Customers ||--o{ Sites : owns
 Sites ||--o{ Jobs : hosts
 Users o|--o{ Jobs : assigned
 Users ||--o{ JobStatusHistory : changes
 Jobs ||--o| Revisits : failed
 Jobs ||--o| Revisits : replacement
 Jobs ||--|{ JobStatusHistory : logs
 Jobs ||--o| JobReports : documents
 JobReports ||--|{ JobPhotos : contains
 Users ||--o{ DutySessions : works
 DutySessions ||--o{ LocationPings : records
```
Users store identity, password hash, role and active flag. Customers supply contact details, sites supply address and coordinates. Jobs hold instructions, priority, schedule and version. History records actor, timestamp and both states. Reports hold notes and signature.

```mermaid
stateDiagram-v2
 [*] --> Created
 Created --> Assigned : office selects technician
 Assigned --> Started : owner starts
 Started --> Completed : signed report and photo
 Started --> Failed : reason
 Completed --> [*]
 Failed --> [*]
```

A failed visit stays terminal. In Dashboard → Failed visits, administrators or planners can schedule one linked replacement with a new date, window and technician. It follows its own Created → Assigned → Started flow. The original failure reason remains on the failed record. Dashboard → Overdue lists open jobs whose time window has elapsed.

## Screen inventory and sketches

| Screen or dialog | Purpose |
|---|---|
| Login | Open the office dashboard or the technician's own visit list according to role. |
| Dashboard | Check today's completions, work in progress, overdue visits and unassigned jobs. |
| Staff | Let administrators create logins, set roles and deactivate accounts. |
| Customers | Maintain the customer's name and contact details. |
| Sites | Link a service address and map coordinates to a customer. |
| Jobs | Filter visits by date, technician or status and open a job for review. |
| New or edit job | Set the site, instructions, priority, date and time window. |
| Schedule | Compare day and week assignments and find visits awaiting a technician. |
| Assign | Select a technician for a Created visit and check for a conflicting edit. |
| Schedule revisit | Book a replacement and preserve the original failure reason. |
| Live map | Show recent on-duty positions and the job each technician is working on. |
| My visits | Start or end duty and see today's work in time order. |
| Visit details | Read instructions, call the customer, check history or start the visit. |
| Failure form | Record why work could not be completed. |
| Service report | Enter notes, attach photos, capture a signature and retry a saved draft. |
| Report viewer | Inspect the submitted notes, pictures and signature. |


On Hira's phone, My visits keeps work in progress visible even if it started yesterday. Upcoming visits lists future assignments separately. The list refreshes every 30 seconds while visible outside a dialog. The office map has its own 20-second refresh interval.

```
Login             Office
[Login       ]    [Navigation] [Completed | Started | Overdue | Unassigned]
[Password    ]                 [Workload chart] [Visits]
[Sign in     ]    Directory    [New] [Record | Edit | Archive]
                  Schedule     [Date] [Day / Week] [Filter]
                               [Date/time | Site | Staff / Assign]
                  Tracking     [Map + staff / active job markers]

Phone             Visit                  Service report
[Duty on/off]     [Address | Call]       [Notes      ]
[09:00 Site]      [Instructions]         [Add photos ]
[11:00 Site]      [Start]                [Sign here  ]
                  [Report] [Fail]        [Submit / retry]
```

## Privacy
Collect coordinates, accuracy, server time and staff/session ID only after explicit start on a working day. Reject weekends, expired sessions and ended duty. Office roles see recent positions only. Expire duty at local midnight or earlier manual stop. Purge pings after 24 hours on a periodic sweep. Keep customer evidence separately from tracking. Use trusted HTTPS and foreground browser permission. Background tabs can suspend GPS.

## Losing the connection on site

If Hira loses signal while submitting a report, the browser keeps a draft in IndexedDB under her account and visit ID. She can reopen the report on the same device and retry after reconnecting. If the server may already have saved it, she checks the visit status first. A successful retry clears the draft. There is no automatic background upload. Drafts can survive sign-out, so shared phones need special care. See [device privacy](PRIVACY.md).

## What we would build with another month

The first priority is protecting drafts on shared phones. We would add encrypted local storage and test whether a second technician can recover the first technician's photos after sign-out. Next, we would add a warning for overlapping bookings. The existing version check protects one job from competing assignments, but a planner can still book two different jobs for Hira at 10 am. We would show both time windows before the planner confirms.

## Following a visit through the system

The [API contract](API.md) lists the routes. For example, POST /api/jobs/{id}/assign reaches JobsController. The Jobs repository locks the row and checks the transition in Rules.cs. A successful assignment updates Jobs and adds a JobStatusHistory entry in the same transaction. The technician sees the visit the next time My visits refreshes.
