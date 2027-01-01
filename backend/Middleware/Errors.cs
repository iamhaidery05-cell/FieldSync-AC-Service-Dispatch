using MySqlConnector;
public class Errors(RequestDelegate next, ILogger<Errors> logger)
{
    public async Task Invoke(HttpContext ctx)
    {
        try { await next(ctx); }
        catch (Exception ex)
        {
            var p = ex switch
            {
                Problem x => x,
                MySqlException { Number: 1062 } e when e.Message.Contains("Login") => new Problem("Login already in use.", "login", 409),
                MySqlException { Number: 1062 } => new Problem("Finish the current visit first or refresh the schedule.", "", 409),
                MySqlException { Number: 1452 } => new Problem("Linked record no longer available. Refresh."),
                _ => new Problem("Service unavailable. Please retry.", "", 503)
            };
            if (p.Code == 503) logger.LogError("Request failed {Type} {Number}", ex.GetType().Name, (ex as MySqlException)?.Number);
            ctx.Response.StatusCode = p.Code;
            await ctx.Response.WriteAsJsonAsync(new { message = p.Message, field = p.Field });
        }
    }
}
