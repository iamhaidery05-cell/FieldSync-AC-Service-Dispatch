using Microsoft.Extensions.Configuration;
using Dapper;
using System.Collections;
var config=new ConfigurationBuilder().AddEnvironmentVariables().Build();
if(config.GetConnectionString("Db")?.Contains("Database=fieldsync_test")!=true)throw new Exception("Test database required");
var clock=new TestClock();
var store=new Store(config,clock);
var gps=new Position(31.51,74.34,10);
async Task Count(int n){
 if(((IEnumerable)await store.Positions()).Cast<object>().Count()!=n)throw new Exception("Unexpected map count");
}
async Task Deny(string action){
 try{await store.Duty(3,action,gps);throw new Exception("Unexpected tracking");}
 catch(Problem e)when(e.Code==403){}
}
await Deny("ping");
await store.Duty(3,"start");
await store.Duty(3,"ping",gps);
await Count(1);
clock.Time=clock.Time.AddMinutes(6);
await Count(0);
await store.Duty(3,"end");
await Deny("ping");
await store.Duty(3,"start");
clock.Time=clock.Time.AddDays(1);
await Deny("start");
await Deny("ping");
await store.Sweep();
await using var db=await store.Open();
if(await db.ExecuteScalarAsync<int>("SELECT COUNT(*) FROM LocationPings")!=0)throw new Exception("Retention failed");
Console.WriteLine("PASS weekday duty, stale positions, stop, midnight, weekend, retention");
class TestClock:TimeProvider{
 public DateTimeOffset Time=new(2026,12,18,6,0,0,TimeSpan.Zero);
 public override DateTimeOffset GetUtcNow()=>Time;
}
