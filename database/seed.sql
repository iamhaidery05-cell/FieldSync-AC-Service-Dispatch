USE fieldsync_db;
SET time_zone = '+05:00'; SET NAMES utf8mb4; START TRANSACTION;
SET @fresh=(SELECT COUNT(*)=0 FROM Users);
INSERT INTO Users(Id,Name,Login,Role)
SELECT * FROM (VALUES ROW(1,'Murtaza Ali','admin','Administrator'),ROW(2,'Saad Aziz','planner','Planner'),
ROW(3,'Hira Ali','hira','Field Staff'),ROW(4,'Omar Shah','omar','Field Staff')) AS u WHERE @fresh;
INSERT INTO Customers(Id,Name,Contact)
SELECT * FROM (VALUES ROW(1,'Cedar Dental','0300 000 0101'),ROW(2,'Kite Studio','0300 000 0102'),ROW(3,'Bay Coffee','0300 000 0103')) AS c WHERE @fresh;
INSERT INTO Sites(Id,CustomerId,Address,Lat,Lng)
SELECT * FROM (VALUES ROW(1,1,'14 Gulberg III, Lahore',31.5103,74.3441),ROW(2,2,'22 Model Town, Lahore',31.4816,74.3239),ROW(3,3,'5 DHA Phase 5, Lahore',31.4616,74.4091)) AS s WHERE @fresh;

INSERT INTO Jobs(Id,Title,Description,SiteId,WorkDate,StartTime,EndTime,Priority,StaffId,Status)
SELECT * FROM (VALUES
ROW(1,'Split AC inspection','Investigate weak cooling in reception.',1,CURRENT_DATE(),'09:00','10:30','High',3,'Assigned'),
ROW(2,'Filter service','Wash filters and check drainage.',2,CURRENT_DATE(),'12:00','13:30','Normal',3,'Assigned'),
ROW(3,'Drain leak','Inspect cassette drain pump.',3,CURRENT_DATE(),'11:00','12:30','High',4,'Assigned'),
ROW(4,'Condenser cleaning','Remove debris from outdoor unit.',1,CURRENT_DATE(),'15:00','16:00','Low',NULL,'Created'),
ROW(5,'Thermostat issue','Test sensor and wiring.',2,CURRENT_DATE()-INTERVAL 1 DAY,'10:00','11:00','Normal',NULL,'Created'),
ROW(6,'Monthly maintenance','Check both lobby units.',3,CURRENT_DATE()+INTERVAL 1 DAY,'09:00','11:00','Normal',NULL,'Created')) AS j WHERE @fresh;
INSERT INTO JobStatusHistory(JobId,OldStatus,NewStatus,ActorId,ChangedAt)
SELECT Id,NULL,'Created',2,UTC_TIMESTAMP(6) FROM Jobs WHERE @fresh;
INSERT INTO JobStatusHistory(JobId,OldStatus,NewStatus,ActorId,ChangedAt)
SELECT Id,'Created','Assigned',2,UTC_TIMESTAMP(6) FROM Jobs WHERE @fresh AND StaffId IS NOT NULL;
COMMIT;
