using Dapper;
public partial class Store
{
    public async Task<object> Duty(int staff, string action, Position? point = null)
    {
        await using var db = await Open();
        await using var tx = await db.BeginTransactionAsync();
        var user = await db.ExecuteScalarAsync<int>("SELECT Id FROM Users WHERE Id=@staff AND Active AND NOT Deleted AND Role='Field Staff' FOR UPDATE", new { staff }, tx);
        if (user == 0) throw new Problem("Account unavailable.", "", 403);
        var now = clock.GetUtcNow().UtcDateTime;
        var local = now.AddHours(5);
        var allowed = local.DayOfWeek is not (DayOfWeek.Saturday or DayOfWeek.Sunday);
        var ends = local.Date.AddDays(1).AddHours(-5);
        int? session = await db.ExecuteScalarAsync<int?>("SELECT Id FROM DutySessions WHERE StaffId=@staff AND EndsAt>@now ORDER BY Id DESC LIMIT 1 FOR UPDATE", new { staff, now }, tx);
        if (action == "end")
        {
            await db.ExecuteAsync("UPDATE DutySessions SET EndsAt=@now WHERE Id=@session", new { now, session }, tx); session = null;
        }
        else if (action == "start")
        {
            if (!allowed) throw new Problem("Tracking is disabled at weekends.", "", 403);
            session ??= await db.ExecuteScalarAsync<int>("INSERT INTO DutySessions(StaffId,StartedAt,EndsAt) VALUES(@staff,@now,@ends);SELECT LAST_INSERT_ID()", new { staff, now, ends }, tx);
        }
        else if (point != null)
        {
            if (!allowed || session == null) throw new Problem("Off duty. Location refused.", "", 403);
            Rules.Coordinates(point.Lat, point.Lng);
            Rules.Check(point.Accuracy is null or >= 0, "accuracy", "Invalid accuracy.");
            await db.ExecuteAsync("INSERT INTO LocationPings(SessionId,Lat,Lng,Accuracy,RecordedAt) VALUES(@session,@Lat,@Lng,@Accuracy,@now)", new { session, point.Lat, point.Lng, point.Accuracy, now }, tx);
        }
        await tx.CommitAsync();
        return new { active = allowed && session != null, allowed, ends };
    }
    public async Task<object> Positions()
    {
        await using var db = await Open();
        return await db.QueryAsync("""
 SELECT u.Id id,u.Name name,p.Lat lat,p.Lng lng,p.Accuracy accuracy,p.RecordedAt recordedAt,j.Title title
 FROM DutySessions d JOIN Users u ON d.StaffId=u.Id
 JOIN LocationPings p ON p.Id=(SELECT MAX(Id) FROM LocationPings WHERE SessionId=d.Id)
 LEFT JOIN Jobs j ON j.CurrentWorker=u.Id
 WHERE d.EndsAt>@now AND u.Active AND NOT u.Deleted AND WEEKDAY(@now+INTERVAL 5 HOUR)<5
 AND p.RecordedAt>@now-INTERVAL 5 MINUTE
 """,new{now=clock.GetUtcNow().UtcDateTime});
    }
    public async Task Sweep()
    {
        await using var db = await Open();
        await db.ExecuteAsync("DELETE FROM LocationPings WHERE RecordedAt<@now-INTERVAL 24 HOUR",new{now=clock.GetUtcNow().UtcDateTime});
    }
}
