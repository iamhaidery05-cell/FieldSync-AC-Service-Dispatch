using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
[Route("api"), ApiController]
public class TrackingController(Store store) : ControllerBase
{
    [HttpGet("duty"), Authorize(Roles = Auth.Field)] public Task<object> Duty() => store.Duty(User.Id(), "read");
    [HttpPost("duty/start"), Authorize(Roles = Auth.Field)] public Task<object> Start() => store.Duty(User.Id(), "start");
    [HttpPost("duty/end"), Authorize(Roles = Auth.Field)] public Task<object> End() => store.Duty(User.Id(), "end");
    [HttpPost("locations"), Authorize(Roles = Auth.Field)] public Task<object> Ping(Position input) => store.Duty(User.Id(), "ping", input);
    [HttpGet("positions"), Authorize(Roles = Auth.Office)] public Task<object> Positions() => store.Positions();
}
