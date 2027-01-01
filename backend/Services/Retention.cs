public class Retention(Store store, ILogger<Retention> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken token)
    {
        using var timer = new PeriodicTimer(TimeSpan.FromMinutes(15));
        do { try { await store.Sweep(); } catch { logger.LogWarning("Position cleanup failed. Retrying in 15 minutes."); } }
        while (await timer.WaitForNextTickAsync(token));
    }
}
