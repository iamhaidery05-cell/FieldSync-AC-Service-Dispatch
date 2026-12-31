public record Account(int Id, string Name, string Login, string PasswordHash, string Role, int Revision);
public record JobState(int Id, string Status, int? StaffId, int Version);
public class Problem(string message, string inputName = "", int code = 400) : Exception(message)
{
    public int Code => code;
    public string Field => inputName;
}
