# FieldSync · DI-322

> This private repository starts from the existing FieldSync project. The first import includes shared code and scheduling. Merge the directory, tracking and reporting modules before building. Earlier test results describe the original complete project.
DI-322, Project 3 | [Four-person work plan and contributions](docs/CONTRIBUTIONS.md)

FieldSync follows an AC service visit from the office to the customer's site. A planner books a time slot and assigns a technician. The technician can call the customer, start work and submit a signed report from a phone. If the repair fails, the office can book a follow-up without losing the original reason.

The Angular 22 client calls an ASP.NET Core 10 API. Dapper and MySqlConnector connect the API to MySQL 8.4. The API uses JWT authentication, Swagger documents its routes and Leaflet displays the office map.

![Architecture](docs/architecture.svg)

## Clean Windows setup
1. Install Git, Node.js 24 with npm, .NET 10 SDK and MySQL Server 8.4. Add the MySQL bin directory containing mysql, mysqladmin and mysqld to PATH. Browser tests and optional preview use Microsoft Edge. No global Angular install is needed.
2. Use the local project folder. Once the source is published, a fresh copy can be obtained with `git clone https://github.com/iamhaidery05-cell/FieldSync-Team4.git`. Open Windows PowerShell in the FieldSync-Team4 directory containing start.ps1.
3. Review the scripts and run this command. The policy switch applies only to this process.

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\start.ps1 -Build
```

First use initializes .local/data and sets a generated admin password during initialization. Setup runs a private loopback MySQL instance on 33384, applies database/schema.sql then database/seed.sql and provisions field_app. The system MySQL service on 3306 stays independent. npm and NuGet access are needed for first build. Omit -Build on subsequent launches unless code changed. Run npm.cmd ci in frontend if the lockfile changes.

Open [FieldSync](http://127.0.0.1:5090) and [Swagger](http://127.0.0.1:5090/swagger). Stop the API with Ctrl+C. After stopping previews, stop private MySQL with `powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\database\setup.ps1 -Stop`.

## Demo accounts
| Login | Role | First screen |
|---|---|---|
| admin | Administrator | Dashboard and staff access |
| planner | Planner | Dashboard |
| hira | Field Staff | My visits |
| omar | Field Staff | My visits |

All four local demo users share a random demo-only password, hashed separately at startup. In a second PowerShell window in FieldSync, run the command below to copy it privately. Paste only in the app and clear clipboard history afterwards. Keep it out of chat, recordings and Git.

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\demo-login.ps1
```

Use the same Windows login each time. Windows encrypts the XML credential files for that user on that computer. Keep .local private as it also contains database files and logs. Never share it. A new clone creates separate credentials. Before non-demo use, provision individual accounts and disable demo access.

## Database and development
For manual setup on an empty MySQL instance run schema.sql then seed.sql as a provisioning administrator. Grant a separate application account SELECT and INSERT on fieldsync_db, UPDATE on Users, Jobs, Customers, Sites and DutySessions, DELETE only on LocationPings. See database/setup.ps1. Provide ConnectionStrings__Db in MySqlConnector syntax, JwtKey of at least 32 random bytes and initial DemoPassword via protected environment variables. Use certificate verification for remote database connections. Never run the app as root.

Seed runs once when Users is empty. Jobs are relative to first installation. On a later demo day create a visit dated today and assign it to hira. Use Jobs or All visits to find earlier records.

For live editing run npm.cmd start in frontend with the API running on 5090. The Angular dev server proxies /api. The regular build is served from frontend/dist/browser via ASPNETCORE_WEBROOT. To open two signed-in Edge windows after building, run `powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\preview.ps1` with port 5091 free. Closing Edge leaves that preview API running. Check .local/preview.pid and verify its command line before ending the process.

## Tests
Free port 5090 and run `powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\start.ps1 -Build -Test`. Tests create a separate timestamped schema, use real MySQL and headless Edge, and stop their temporary API. Test schemas remain for inspection.

## Project guide
- [Specification, wireframes and ER diagram](docs/SPECIFICATION.md) · [Architecture picture](docs/architecture.svg)
- [Requirements](docs/REQUIREMENTS.md) · [API](docs/API.md) · [Phone and privacy](docs/PRIVACY.md)
- [Testing](docs/TESTING.md) · [Demo and viva](docs/DEMO.md) · [Team statement](docs/CONTRIBUTIONS.md) · [Progress](PROGRESS.md)
