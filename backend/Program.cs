using Microsoft.AspNetCore.RateLimiting;
using System.Threading.RateLimiting;
var b = WebApplication.CreateBuilder(args);
b.ConfigureAuth(); b.Services.AddHostedService<Retention>();
b.Services.AddSingleton(TimeProvider.System);
b.Services.AddSingleton<Store>();
b.Services.AddSingleton<IStore>(s => s.GetRequiredService<Store>());
b.Services.AddSingleton<IdentityService>();
b.Services.AddControllers();
b.Services.AddEndpointsApiExplorer();
b.Services.AddSwaggerGen(o =>
{
    o.AddSecurityDefinition("Bearer", new() { Type = Microsoft.OpenApi.Models.SecuritySchemeType.Http, Scheme = "bearer" });
    o.AddSecurityRequirement(new() { [new() { Reference = new() { Type = Microsoft.OpenApi.Models.ReferenceType.SecurityScheme, Id = "Bearer" } }] = Array.Empty<string>() });
});
b.Services.AddRateLimiter(o =>
{
    o.RejectionStatusCode = 429;
    o.AddPolicy("signin", ctx => RateLimitPartition.GetFixedWindowLimiter(ctx.Connection.RemoteIpAddress?.ToString() ?? "local", _ => new() { PermitLimit = 30, Window = TimeSpan.FromMinutes(1) }));
});
var app = b.Build();
await app.Services.GetRequiredService<IdentityService>().Seed();
app.UseMiddleware<Errors>();
app.UseSwagger();
app.UseSwaggerUI();
app.UseDefaultFiles();
app.UseStaticFiles();
app.UseRouting();
app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();
app.Run();
