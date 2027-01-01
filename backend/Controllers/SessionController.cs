using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
[ApiController, Route("api")]
public class SessionController(IdentityService identity, IStore store) : ControllerBase
{
    [HttpPost("login"), EnableRateLimiting("signin")] public Task<object> Login(LoginDto dto) => identity.Login(dto);
    [HttpGet("dashboard"), Authorize(Roles = Auth.Office)] public Task<dynamic> Dashboard() => store.Dashboard();
}
