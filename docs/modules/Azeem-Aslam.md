# Login and directory

Review owner - Azeem Aslam

## Files to inspect

- frontend/src/main.ts
- frontend/src/app.html
- frontend/src/api.ts
- backend/Configuration/Auth.cs
- backend/Controllers/SessionController.cs
- backend/Controllers/DirectoryController.cs
- backend/Services/IdentityService.cs
- backend/Repositories/Directory.cs
- backend/DTOs/LoginDto.cs

## Manual checks

These are expected outcomes. Record actual results only after running the checks on the shared setup.

- [ ] Reject an incorrect password.
- [ ] As administrator inspect staff and a customer site.
- [ ] Verify the planner cannot change staff accounts even through the API.
