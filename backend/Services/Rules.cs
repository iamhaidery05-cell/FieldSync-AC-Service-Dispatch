public static class Rules
{
    public static DateTime Now => DateTime.UtcNow.AddHours(5);
    public static void Check(bool condition, string field, string message)
    {
        if (!condition) throw new Problem(message, field);
    }
    public static string Text(string? value, string field, int max = 90)
    {
        Check(!string.IsNullOrWhiteSpace(value) && value.Length <= max, field, $"Enter 1 to {max} characters.");
        return value!.Trim();
    }
    public static void Coordinates(double? lat, double? lng)
    {
        Check(lat is >= -90 and <= 90, "lat", "Latitude must be between -90 and 90.");
        Check(lng is >= -180 and <= 180, "lng", "Longitude must be between -180 and 180.");
    }
    public static void Validate(Visit x)
    {
        Text(x.Title, "title", 120); Text(x.Description, "description", 3000);
        Check(DateOnly.TryParseExact(x.WorkDate, "yyyy-MM-dd", out var date) && date.Year >= 1000, "workDate", "Choose a valid date.");
        Check(TimeOnly.TryParseExact(x.StartTime, "HH:mm", out var start), "startTime", "Enter HH:mm.");
        Check(TimeOnly.TryParseExact(x.EndTime, "HH:mm", out var end) && end > start, "endTime", "End must follow start.");
        Check(x.Priority is "High" or "Normal" or "Low", "priority", "Select priority.");
    }
    public static void Transition(JobState job, string target, int actor, int? version)
    {
        if (target == "Assigned")
        {
            if (job.Status != "Created" || version != job.Version) throw new Problem("Another planner changed this job. Refresh the schedule before assigning.", "", 409);
            return;
        }
        if (job.StaffId != actor) throw new Problem("This visit belongs to another technician.", "", 403);
        if (job.Status != (target == "Started" ? "Assigned" : "Started")) throw new Problem("Invalid transition. Refresh the visit.", "", 409);
    }
}
