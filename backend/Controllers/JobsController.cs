using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
[ApiController, Route("api/jobs"), Authorize(Roles = Auth.Office + "," + Auth.Field)]
public class JobsController(Store store) : ControllerBase
{
    [Authorize(Roles = Auth.Office), HttpPost("{id:int}/revisit")]
    public Task<object> RevisitJob(int id, Revisit input) => store.ScheduleRevisit(id, User.Id(), input);
    int? Owner => User.IsInRole(Auth.Field) ? User.Id() : null;
    [HttpGet] public Task<IEnumerable<dynamic>> List(int? staffId, DateTime? from, DateTime? to, string? status) => store.Jobs(Owner ?? staffId, from?.Date, to?.Date, status);
    [HttpGet("{id:int}")] public async Task<object> Read(int id) => (await store.Jobs(Owner, null, null, null, id)).FirstOrDefault() ?? throw new Problem("Visit not found.", "", 404);
    [HttpGet("{id:int}/history")] public async Task<object> History(int id) { await Read(id); return await store.History(id); }
    [HttpGet("{id:int}/report")] public async Task<object> Report(int id) { await Read(id); return await store.ReadReport(id); }
    [Authorize(Roles = Auth.Office), HttpPost("{id:int}/assign")] public Task Assign(int id, Assignment input) => store.Change(id, User.Id(), "Assigned", input);
    [Authorize(Roles = Auth.Field), HttpPost("{id:int}/start")] public Task Start(int id) => store.Change(id, User.Id(), "Started");
    [Authorize(Roles = Auth.Field), HttpPost("{id:int}/fail")] public Task Fail(int id, Failure input) => store.Change(id, User.Id(), "Failed", reason: input.Reason);
    [Authorize(Roles = Auth.Field), HttpPost("{id:int}/report"), RequestSizeLimit(17000000)]
    public async Task Complete(int id, [FromForm] Evidence input) { await Read(id); await store.Change(id, User.Id(), "Completed", report: Images.Read(input)); }
}
