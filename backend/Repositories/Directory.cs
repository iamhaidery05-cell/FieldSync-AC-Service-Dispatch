using Dapper;
using static Rules;
public partial class Store
{
    public async Task<IEnumerable<dynamic>> Directory(string kind, int? id, bool onlyStaff)
    {
        await using var db = await Open();
        var sql = kind switch
        {
            "users" => "SELECT u.Id id,u.Name name,u.Role role,u.Active active" + (onlyStaff ? "" : " ,u.Login login") + " FROM Users u WHERE NOT u.Deleted" + (onlyStaff ? " AND u.Active AND u.Role='Field Staff'" : ""),
            "customers" => "SELECT u.Id id,u.Name name,u.Contact contact FROM Customers u WHERE NOT u.Deleted",
            "sites" => "SELECT u.Id id,u.CustomerId customerId,u.Address address,u.Lat lat,u.Lng lng,c.Name customer FROM Sites u JOIN Customers c ON c.Id=u.CustomerId WHERE NOT u.Deleted",
            _ => throw new Problem("Unknown list")
        };
        return await db.QueryAsync(sql + " AND (@id IS NULL OR u.Id=@id) ORDER BY u.Id DESC", new { id });
    }
    public async Task<object> Save(int? id, object input, int actor, IdentityService identity)
    {
        await using var db = await Open();
        await using var tx = await db.BeginTransactionAsync();
        async Task<int> Write(string table, string fields, object values, string extra = "")
        {
            var args = new DynamicParameters(values); args.Add("id", id);
            if (id == null) return await db.ExecuteScalarAsync<int>($"INSERT INTO {table} SET {fields}; SELECT LAST_INSERT_ID()", args, tx);
            if (await db.ExecuteAsync($"UPDATE {table} SET {fields} WHERE Id=@id AND NOT Deleted {extra}", args, tx) != 1) throw new Problem("Record changed or locked. Refresh.", "", 409);
            return id.Value;
        }
        async Task Link(string table, int key, string field)
        {
            Check(await db.ExecuteScalarAsync<int>($"SELECT Id FROM {table} WHERE Id=@key AND NOT Deleted FOR SHARE", new { key }, tx) > 0, field, "Choose an available record.");
        }
        int saved;
        switch (input)
        {
            case Person p:
                Check(id != actor, "login", "Use a different administrator to edit your own account.");
                Check(p.Role is "Planner" or "Administrator" or "Field Staff", "role", "Select a role.");
                if (id == null || !string.IsNullOrEmpty(p.Password)) Check(p.Password?.Length is >= 12 and <= 128, "password", "Use 12 to 128 characters.");
                if (id != null && (!p.Active || p.Role != Auth.Field)) await GuardUser(id.Value, db, tx);
                saved = await Write("Users", "Name=@name,Login=@login,Role=@Role,Active=@Active" + (id.HasValue ? ",Revision=Revision+1" : "") + (string.IsNullOrEmpty(p.Password) ? "" : ",PasswordHash=@hash"),
                new { name = Text(p.Name, "name"), login = Text(p.Login, "login"), p.Role, p.Active, hash = string.IsNullOrEmpty(p.Password) ? null : identity.Hash(p.Password) }); break;
            case Client c:
                saved = await Write("Customers", "Name=@name,Contact=@contact", new { name = Text(c.Name, "name"), contact = Text(c.Contact, "contact") }); break;
            case Place s:
                Coordinates(s.Lat, s.Lng); Text(s.Address, "address", 200);
                await Link("Customers", s.CustomerId, "customerId");
                saved = await Write("Sites", "Address=@Address,CustomerId=@CustomerId,Lat=@Lat,Lng=@Lng", s); break;
            case Visit j:
                Validate(j); await Link("Sites", j.SiteId, "siteId");
                saved = await Write("Jobs", "Title=@Title,Description=@Description,SiteId=@SiteId,WorkDate=@WorkDate,StartTime=@StartTime,EndTime=@EndTime,Priority=@Priority" + (id.HasValue ? ",Version=Version+1" : ""), j, " AND Status='Created' AND Version=@Version");
                if (id == null) await Log(db, tx, saved, null, "Created", actor); break;
            default: throw new Problem("Unsupported input");
        }
        await tx.CommitAsync(); return new { id = saved };
    }
    static async Task GuardUser(int id, MySqlConnector.MySqlConnection db, MySqlConnector.MySqlTransaction tx)
    {
        await db.ExecuteScalarAsync<int>("SELECT Id FROM Users WHERE Id=@id FOR UPDATE", new { id }, tx);
        Check(await db.ExecuteScalarAsync<int>("SELECT COUNT(*) FROM Jobs WHERE StaffId=@id AND Status IN ('Assigned','Started')", new { id }, tx) == 0, "active", "Resolve assigned visits first.");
        await db.ExecuteAsync("UPDATE DutySessions SET EndsAt=UTC_TIMESTAMP() WHERE StaffId=@id AND EndsAt>UTC_TIMESTAMP()", new { id }, tx);
    }
    public async Task Archive(string table, int id, int actor)
    {
        await using var db = await Open();
        await using var tx = await db.BeginTransactionAsync();
        if (table == "Users") { Check(id != actor, "", "Cannot archive yourself."); await GuardUser(id, db, tx); }
        var condition = table switch
        {
            "Customers" => " AND NOT EXISTS(SELECT 1 FROM Sites WHERE CustomerId=@id AND NOT Deleted)",
            "Sites" => " AND NOT EXISTS(SELECT 1 FROM Jobs WHERE SiteId=@id AND NOT Deleted)",
            "Jobs" => " AND Status='Created'",
            "Users" => "",
            _ => throw new Problem("Unknown record")
        };
        if (await db.ExecuteAsync($"UPDATE {table} SET Deleted=1 WHERE Id=@id AND NOT Deleted" + condition, new { id }, tx) != 1) throw new Problem("Record is linked, locked or already archived.", "", 409);
        await tx.CommitAsync();
    }
}
