using MySqlConnector;
public interface IStore
{
    Task<MySqlConnection> Open();
    Task<Account?> Account(string login);
    Task<dynamic> Dashboard();
}
