using Dapper;

public record Revisit(int StaffId, string WorkDate, string StartTime, string EndTime);

public partial class Store
{
    public async Task<object> ScheduleRevisit(int id, int actor, Revisit input)
    {
        var now = clock.GetUtcNow().UtcDateTime.AddHours(5);
        Rules.Check(DateOnly.TryParseExact(input.WorkDate, "yyyy-MM-dd", out var date) && date >= DateOnly.FromDateTime(now), "workDate", "Choose today or a later date.");
        Rules.Check(TimeOnly.TryParseExact(input.StartTime, "HH:mm", out var start), "startTime", "Enter HH:mm.");
        Rules.Check(TimeOnly.TryParseExact(input.EndTime, "HH:mm", out var end) && end > start && date.ToDateTime(end) > now, "endTime", "Choose an end time after the start and in the future.");

        await using var db = await Open();
        await using var tx = await db.BeginTransactionAsync();
        var status = await db.ExecuteScalarAsync<string>("SELECT Status FROM Jobs WHERE Id=@id AND NOT Deleted FOR UPDATE", new { id }, tx);
        if (status != "Failed") throw new Problem("Only failed visits can be rescheduled.", "", 409);
        var existing = await db.ExecuteScalarAsync<int?>("SELECT VisitId FROM Revisits WHERE FailedId=@id FOR SHARE", new { id }, tx);
        if (existing != null) throw new Problem($"Revisit #{existing} already scheduled. Refresh Jobs.", "", 409);
        var staff = input.StaffId;
        Rules.Check(await db.ExecuteScalarAsync<int>("SELECT Id FROM Users WHERE Id=@staff AND Active AND NOT Deleted AND Role='Field Staff' FOR SHARE", new { staff }, tx) > 0, "staffId", "Choose an active technician.");

        var visit = await db.ExecuteScalarAsync<int>("""
            INSERT INTO Jobs(Title, Description, SiteId, WorkDate, StartTime, EndTime, Priority)
            SELECT Title, Description, SiteId, @WorkDate, @StartTime, @EndTime, Priority FROM Jobs WHERE Id=@id;
            SELECT LAST_INSERT_ID();
            """, new { id, input.WorkDate, input.StartTime, input.EndTime }, tx);
        await Log(db, tx, visit, null, "Created", actor);
        await db.ExecuteAsync("UPDATE Jobs SET Status='Assigned', StaffId=@staff, Version=Version+1 WHERE Id=@visit", new { visit, staff }, tx);
        await Log(db, tx, visit, "Created", "Assigned", actor);
        await db.ExecuteAsync("INSERT INTO Revisits(FailedId,VisitId) VALUES(@id,@visit)", new { id, visit }, tx);
        await tx.CommitAsync();
        return new { id = visit };
    }
}
