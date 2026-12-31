using Dapper;
using MySqlConnector;
public partial class Store
{
    public async Task<IEnumerable<dynamic>> Jobs(int? staffId, DateTime? from, DateTime? to, string? status, int? id = null)
    {
        await using var db = await Open();
        return await db.QueryAsync("""
 SELECT prior.FailedId originalId, nextVisit.VisitId revisitId, j.Id id,j.Title title,j.Description description,j.SiteId siteId,DATE_FORMAT(j.WorkDate,'%Y-%m-%d') workDate,
 TIME_FORMAT(j.StartTime,'%H:%i') startTime,TIME_FORMAT(j.EndTime,'%H:%i') endTime,j.Priority priority,
 creator.Id createdById, creator.Name createdBy, dispatcher.Id assignedById, dispatcher.Name assignedBy,
 j.StaffId staffId,u.Name staff,j.Status status,j.Reason reason,j.Version version,
 s.Address address,s.Lat lat,s.Lng lng,c.Name customer,c.Contact contact
 FROM Jobs j JOIN Sites s ON s.Id=j.SiteId JOIN Customers c ON c.Id=s.CustomerId LEFT JOIN Users u ON u.Id=j.StaffId
 LEFT JOIN Users creator ON creator.Id=(SELECT h.ActorId FROM JobStatusHistory h WHERE h.JobId=j.Id AND h.NewStatus='Created' ORDER BY h.Id LIMIT 1)
 LEFT JOIN Users dispatcher ON dispatcher.Id=(SELECT h.ActorId FROM JobStatusHistory h WHERE h.JobId=j.Id AND h.NewStatus='Assigned' ORDER BY h.Id DESC LIMIT 1)
 LEFT JOIN Revisits prior ON prior.VisitId=j.Id LEFT JOIN Revisits nextVisit ON nextVisit.FailedId=j.Id
 WHERE NOT j.Deleted AND (@staffId IS NULL OR j.StaffId=@staffId) AND (@id IS NULL OR j.Id=@id)
 AND (@from IS NULL OR j.WorkDate>=@from) AND (@to IS NULL OR j.WorkDate<=@to) AND (@status IS NULL OR j.Status=@status OR
 (@status='Overdue' AND j.Status NOT IN ('Completed','Failed') AND TIMESTAMP(j.WorkDate,j.EndTime)<UTC_TIMESTAMP()+INTERVAL 5 HOUR))
 ORDER BY j.WorkDate,j.StartTime,j.Id
 """, new { staffId, from, to, status, id });
    }
    static Task Log(MySqlConnection db, MySqlTransaction tx, int id, string? previous, string target, int actor) =>
    db.ExecuteAsync("INSERT INTO JobStatusHistory(JobId,OldStatus,NewStatus,ActorId,ChangedAt) VALUES(@id,@previous,@target,@actor,UTC_TIMESTAMP(6))", new { id, previous, target, actor }, tx);
    public async Task Change(int id, int actor, string target, Assignment? assignment = null, string? reason = null, Report? report = null)
    {
        await using var db = await Open();
        await using var tx = await db.BeginTransactionAsync();
        var job = await db.QuerySingleOrDefaultAsync<JobState>("SELECT Id,Status,StaffId,Version FROM Jobs WHERE Id=@id AND NOT Deleted FOR UPDATE", new { id }, tx) ?? throw new Problem("Visit unavailable.", "", 404);
        Rules.Transition(job, target, actor, assignment?.Version);
        int? staff = assignment?.StaffId ?? job.StaffId;
        if (assignment != null) Rules.Check(await db.ExecuteScalarAsync<int>("SELECT Id FROM Users WHERE Id=@staff AND Role='Field Staff' AND Active AND NOT Deleted FOR SHARE", new { staff }, tx) > 0, "staffId", "Choose an active technician.");
        if (target == "Failed") reason = Rules.Text(reason, "reason", 500);
        if (report != null)
        {
            await db.ExecuteAsync("INSERT INTO JobReports(JobId,Notes,Signature) VALUES(@id,@Notes,@Signature)", new { id, report.Notes, report.Signature }, tx);
            foreach (var photo in report.Photos) await db.ExecuteAsync("INSERT INTO JobPhotos(JobId,Photo) VALUES(@id,@photo)", new { id, photo }, tx);
        }
        if (await db.ExecuteAsync("UPDATE Jobs SET StaffId=@staff,Status=@target,Reason=@reason,Version=Version+1 WHERE Id=@id AND Version=@version", new { id, staff, target, reason, version = assignment?.Version ?? job.Version }, tx) != 1) throw new Problem("Visit changed. Refresh.", "", 409);
        await Log(db, tx, id, job.Status, target, actor);
        await tx.CommitAsync();
    }
    public async Task<object> History(int id)
    {
        await using var db = await Open();
        return await db.QueryAsync("SELECT OldStatus oldStatus,NewStatus newStatus,u.Name actor,ChangedAt changedAt FROM JobStatusHistory h JOIN Users u ON h.ActorId=u.Id WHERE JobId=@id ORDER BY h.Id", new { id });
    }
    public async Task<object> ReadReport(int id)
    {
        await using var db = await Open();
        var data = await db.QuerySingleOrDefaultAsync("SELECT Notes notes,Signature signature FROM JobReports WHERE JobId=@id", new { id }) ?? throw new Problem("Report unavailable.", "", 404);
        return new { data.notes, data.signature, photos = await db.QueryAsync<byte[]>("SELECT Photo FROM JobPhotos WHERE JobId=@id", new { id }) };
    }
}
