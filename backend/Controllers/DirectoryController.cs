using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
[ApiController, Route("api"), Authorize(Roles = Auth.Office)]
public class DirectoryController(Store store, IdentityService identity) : ControllerBase
{
    [HttpGet("users")] public Task<IEnumerable<dynamic>> Users() => store.Directory("users", null, !User.IsInRole("Administrator"));
    [HttpGet("users/{id:int}")] public async Task<object> ReadUsers(int id) => (await store.Directory("users", id, !User.IsInRole("Administrator"))).FirstOrDefault() ?? throw new Problem("Record not found.", "", 404);
    [Authorize(Roles = "Administrator")][HttpPost("users")] public Task<object> CreateUsers(Person input) => store.Save(null, input, User.Id(), identity);
    [Authorize(Roles = "Administrator")][HttpPut("users/{id:int}")] public Task<object> UpdateUsers(int id, Person input) => store.Save(id, input, User.Id(), identity);
    [Authorize(Roles = "Administrator")][HttpDelete("users/{id:int}")] public async Task<IActionResult> DeleteUsers(int id) { await store.Archive("Users", id, User.Id()); return NoContent(); }
    [HttpGet("customers")] public Task<IEnumerable<dynamic>> Customers() => store.Directory("customers", null, !User.IsInRole("Administrator"));
    [HttpGet("customers/{id:int}")] public async Task<object> ReadCustomers(int id) => (await store.Directory("customers", id, !User.IsInRole("Administrator"))).FirstOrDefault() ?? throw new Problem("Record not found.", "", 404);
    [HttpPost("customers")] public Task<object> CreateCustomers(Client input) => store.Save(null, input, User.Id(), identity);
    [HttpPut("customers/{id:int}")] public Task<object> UpdateCustomers(int id, Client input) => store.Save(id, input, User.Id(), identity);
    [HttpDelete("customers/{id:int}")] public async Task<IActionResult> DeleteCustomers(int id) { await store.Archive("Customers", id, User.Id()); return NoContent(); }
    [HttpGet("sites")] public Task<IEnumerable<dynamic>> Sites() => store.Directory("sites", null, !User.IsInRole("Administrator"));
    [HttpGet("sites/{id:int}")] public async Task<object> ReadSites(int id) => (await store.Directory("sites", id, !User.IsInRole("Administrator"))).FirstOrDefault() ?? throw new Problem("Record not found.", "", 404);
    [HttpPost("sites")] public Task<object> CreateSites(Place input) => store.Save(null, input, User.Id(), identity);
    [HttpPut("sites/{id:int}")] public Task<object> UpdateSites(int id, Place input) => store.Save(id, input, User.Id(), identity);
    [HttpDelete("sites/{id:int}")] public async Task<IActionResult> DeleteSites(int id) { await store.Archive("Sites", id, User.Id()); return NoContent(); }

    [HttpPost("jobs")] public Task<object> CreateJobs(Visit input) => store.Save(null, input, User.Id(), identity);
    [HttpPut("jobs/{id:int}")] public Task<object> UpdateJobs(int id, Visit input) => store.Save(id, input, User.Id(), identity);
    [HttpDelete("jobs/{id:int}")] public async Task<IActionResult> DeleteJobs(int id) { await store.Archive("Jobs", id, User.Id()); return NoContent(); }
}
