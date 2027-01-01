using Dapper;
using MySqlConnector;
public partial class Store(IConfiguration config, TimeProvider clock) : IStore
{
    public async Task<MySqlConnection> Open()
    {
        var db = new MySqlConnection(config.GetConnectionString("Db"));
        await db.OpenAsync();
        return db;
    }
    public async Task<Account?> Account(string login)
    {
        await using var db = await Open();
        return await db.QuerySingleOrDefaultAsync<Account>("SELECT Id,Name,Login,PasswordHash,Role,Revision FROM Users WHERE Login=@login AND Active AND NOT Deleted", new { login });
    }
    public async Task<dynamic> Dashboard()
    {
        await using var db = await Open();
        return await db.QuerySingleAsync("""
 SELECT COUNT(CASE WHEN Status='Completed' AND EXISTS(SELECT 1 FROM JobStatusHistory h WHERE h.JobId=j.Id AND NewStatus='Completed' AND DATE(ChangedAt+INTERVAL 5 HOUR)=DATE(UTC_TIMESTAMP()+INTERVAL 5 HOUR)) THEN 1 END) completed,
 COUNT(CASE WHEN Status='Started' THEN 1 END) started,
 COUNT(CASE WHEN Status NOT IN ('Completed','Failed') AND TIMESTAMP(WorkDate,EndTime)<UTC_TIMESTAMP()+INTERVAL 5 HOUR THEN 1 END) overdue,
 COUNT(CASE WHEN Status='Created' THEN 1 END) unassigned,
 COUNT(CASE WHEN Status='Assigned' THEN 1 END) assigned,
 COUNT(CASE WHEN Status='Failed' THEN 1 END) failed,
 COUNT(CASE WHEN Status='Completed' THEN 1 END) finished
 FROM Jobs j WHERE NOT Deleted
 """);
    }
}
