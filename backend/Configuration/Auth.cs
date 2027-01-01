using Microsoft.IdentityModel.Tokens;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using System.Security.Claims;
using System.IdentityModel.Tokens.Jwt;
using System.Text;
public static class Auth
{
    public const string Office = "Administrator,Planner", Field = "Field Staff";
    public static int Id(this ClaimsPrincipal p) => int.Parse(p.FindFirstValue(ClaimTypes.NameIdentifier)!);
    public static SymmetricSecurityKey Key(IConfiguration c) => new(Encoding.UTF8.GetBytes(c["JwtKey"] is { Length: >= 32 } k ? k : throw new Exception("Set JwtKey (32+ bytes)")));
    public static void ConfigureAuth(this WebApplicationBuilder b)
    {
        var key = Key(b.Configuration);
        b.Services.AddAuthentication("Bearer").AddJwtBearer(o =>
        {
            o.TokenValidationParameters = new() { ValidIssuer = "FieldSync", ValidAudience = "FieldSync", IssuerSigningKey = key, ValidateIssuerSigningKey = true, ClockSkew = TimeSpan.Zero };
            o.Events = new JwtBearerEvents
            {
                OnTokenValidated = async ctx =>
                {
                    var p = ctx.Principal!;
                    var u = await ctx.HttpContext.RequestServices.GetRequiredService<IStore>().Account(p.Identity!.Name!);
                    if (u == null || u.Id != p.Id() || !p.IsInRole(u.Role) || p.FindFirstValue("revision") != u.Revision.ToString()) ctx.Fail("Sign in again");
                }
            };
        });
        b.Services.AddAuthorization();
    }
    public static string Sign(Account u, IConfiguration c) => new JwtSecurityTokenHandler().WriteToken(new JwtSecurityToken("FieldSync", "FieldSync", [
    new(ClaimTypes.NameIdentifier,u.Id.ToString()),new(ClaimTypes.Name,u.Login),new(ClaimTypes.Role,u.Role),new("revision",u.Revision.ToString())],
    expires: DateTime.UtcNow.AddHours(10), signingCredentials: new SigningCredentials(Key(c), SecurityAlgorithms.HmacSha256)));
}
