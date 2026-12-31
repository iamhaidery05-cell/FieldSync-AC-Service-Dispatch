# Seven-minute demonstration

## Presenter handoffs

| Time | Presenter | Focus |
|---|---|---|
| 0:00–1:35 | Azeem Aslam | Architecture, sign-in, staff permissions and customer sites |
| 1:35–3:20 | Murtaza Ali | Job validation, schedules and assignment conflict |
| 3:20–4:10 | Muhammad Uzair | Mobile visit, start work, duty and live map |
| 4:10–6:20 | Rao Yousaf | Offline report recovery, evidence, failure and revisit |
| 6:20–7:00 | Muhammad Uzair | End duty, verify tracking stops and wrap up with Swagger |

## Demo steps

Use two independent office sessions and a third session for Hira. Before the demo, assign Hira a second visit for today and make sure she has no visit in progress. For the conflict test, open the same new Created visit in both planner sessions. Use a sample photo and signature. Keep the password off screen.

Use a trusted HTTPS connection for phone GPS. If using the Edge mobile preview, describe it as a browser simulation. It cannot demonstrate the phone's camera or GPS.

| Time | Demonstration |
|---|---|
| 0:00–0:45 | Show the architecture picture. Explain the Angular request, API, Dapper and database boundary. |
| 0:45–1:35 | Sign in as admin, open Staff, inspect a customer and its site. Show the planner cannot manage accounts. |
| 1:35–2:35 | As planner create a job with a reversed time window, correct it, save, and show it in Schedule. Compare Day and Week. |
| 2:35–3:20 | Open Assign on the same job in two planner sessions before either saves. Assign to Hira first. Try Omar from the stale session. Show the conflict, close and refresh. |
| 3:20–4:10 | On the phone open Hira's visit, verify contact and instructions, and start the job. On a weekday start duty, allow GPS, wait for a fix and open Live map. On weekends show the block and test evidence. |
| 4:10–5:30 | Choose Complete & report. Enter notes, attach a small JPEG, and sign. Switch offline, submit, then reconnect. Close and reopen the report, show the restored draft and submit. |
| 5:30–6:20 | Open the completed job in Jobs. Show evidence, actor and audit times, and refresh the dashboard. As Hira, start the second visit and record a failure reason. In the office, open Failed visits and show Schedule revisit. |
| 6:20–7:00 | If on duty, end duty and check the map. Show Swagger, the invalid restart test and one known limitation. |

## Viva practice · Roman Urdu

**Angular aur API alag kyun hain?** Angular screen aur form handle karta hai. C# API permissions aur rules check karti hai. Phone se seedha request bhejne par bhi tamam rules lagte hain.

**Dapper kya karta hai?** Hum SQL khud likhte hain. Dapper parameters bind karta hai aur result ko C# objects mein deta hai. Table names code mein fixed hain. User ki input SQL string mein jorne ki zaroorat nahi.

**JWT aur password mein kya farq hai?** Login par server password ka hash verify karta hai. Phir signed token milta hai. Har request par signature, expiry, user ka active status aur revision verify hotay hain. Account edit karne se purana token reject ho jata hai.

**Do planners ka masla kaise solve hota hai?** Dono ne version 1 dekha. Pehle save par database row lock hoti hai, assignment hoti hai aur version 2 ho jata hai. Doosre ki request mein purana version hota hai. Server 409 deta hai aur pehli assignment mehfooz rehti hai.

**Transaction kyun?** Job ka status, report, tasveer aur history aik saath save honi chahiye. Agar kisi step par error aaye to transaction rollback hoti hai. Adhoori report se job complete nahi hoti.

**History kaise bachi rehti hai?** Har transition par nayi row insert hoti hai. App ko history edit karne ka grant nahi hai. MySQL triggers bhi update aur delete rokte hain. Job archive hone par purana record database mein rehta hai.

**Dashboard numbers kahan se aate hain?** MySQL aggregate query counts banati hai. Completed today ke liye history ka completion time Pakistan time mein check hota hai. Overdue ke liye khuli job ka end time guzarna zaroori hai.

**Internet band ho to kya hoga?** Submit se pehle IndexedDB mein notes, photo aur signature ka draft banta hai. Connection wapas aaye to report khol kar dobara submit karte hain. Puri app offline reload karna supported nahi hai.

**Privacy kaise maintain ki?** Duty start karna zaroori hai. API user ID token se leti hai aur har ping par session check karti hai. Weekend par GPS band hai. Purani location paanch minute ke baad map se hat jati hai. Cleanup 24 ghante se purane pings delete karta hai.

**Ek aur mahina milta to?** Main shared devices ke drafts encrypt karta, overlap warnings aur automated phone tests add karta aur staff ki consent ke saath background tracking ka native prototype test karta.

For individual preparation trace one request from frontend/src/main.ts through Controllers, Services and Repositories to database/schema.sql. Demonstrate a test you understand. Credit AI help and identify your actual changes.
