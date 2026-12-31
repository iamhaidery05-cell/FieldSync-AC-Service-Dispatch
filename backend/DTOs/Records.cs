using System.ComponentModel.DataAnnotations;
public record Person(string Name, string Login, string Role, bool Active, string? Password);
public record Client(string Name, string Contact);
public record Place(int CustomerId, string Address, double? Lat, double? Lng);
public record Visit(string Title, string Description, int SiteId, string WorkDate, string StartTime, string EndTime, string Priority, int Version = 1);
public record Assignment(int StaffId, int Version);
public record Failure(string Reason);
public record Position(double? Lat, double? Lng, double? Accuracy);
public class Evidence
{
    public string Notes { get; set; } = "";
    public List<IFormFile> Photos { get; set; } = [];
    public IFormFile? Signature { get; set; }
}
