using Microsoft.AspNetCore.Identity;
using Dapper;
public class IdentityService(IStore store, IConfiguration config)
{
    readonly PasswordHasher<string> hasher = new();
    public string Hash(string password) => hasher.HashPassword("", password);
    public async Task Seed()
    {
        if (config["DemoPassword"] is not { Length: >= 12 } password) return;
        await using var db = await store.Open();
        foreach (int id in await db.QueryAsync<int>("SELECT Id FROM Users WHERE PasswordHash IS NULL AND Id BETWEEN 1 AND 4"))
            await db.ExecuteAsync("UPDATE Users SET PasswordHash=@hash WHERE Id=@id AND PasswordHash IS NULL", new { id, hash = Hash(password) });
    }
    public async Task<object> Login(LoginDto data)
    {
        var u = await store.Account(data.Login);
        if (u?.PasswordHash == null || hasher.VerifyHashedPassword("", u.PasswordHash, data.Password) == PasswordVerificationResult.Failed) throw new Problem("Check your login and password.", "login", 401);
        return new { u.Id, u.Name, u.Role, token = Auth.Sign(u, config) };
    }
}
