import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const base = "http://127.0.0.1:5090/";
const password = process.env.DemoPassword;
async function api(token, path, method = "GET", body, expected = 200) {
  const multi = body instanceof FormData;
  const res = await fetch(base + "api/" + path, {
    method,
    headers: {
      ...(token ? { Authorization: "Bearer " + token } : {}),
      ...(multi ? {} : { "Content-Type": "application/json" }),
    },
    body: multi ? body : JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  assert.ok(
    (Array.isArray(expected) ? expected : [expected]).includes(res.status),
    method +
      " " +
      path +
      " returned " +
      res.status +
      " " +
      (data.message || data.title || ""),
  );
  return Array.isArray(expected) ? res.status : data;
}
const login = async (login) =>
  (await api("", "login", "POST", { login, password })).token;
await api("", "dashboard", "GET", null ?? undefined, 401);
await api("", "login", "POST", { login: "admin", password: "incorrect" }, 401);
const [a, p, h, o] = await Promise.all(
  ["admin", "planner", "hira", "omar"].map(login),
);
await api(h, "dashboard", "GET", undefined, 403);
await api(p, "users", "POST", {}, 403);
await api(h, "jobs/3", "GET", undefined, 404);
assert.equal((await api(h, "jobs?staffId=4")).length, 2);
console.log("PASS authentication, roles and field isolation");
async function crud(kind, input, update) {
  const { id } = await api(a, kind, "POST", input);
  const path = kind + "/" + id;
  await api(a, path, "PUT", { ...input, ...update });
  const record = await api(a, path);
  for (const [k, v] of Object.entries(update)) assert.equal(record[k], v);
  await api(a, path, "DELETE", undefined, 204);
  await api(a, path, "GET", undefined, 404);
}
await crud(
  "users",
  { name: "Tester", login: "tester", role: "Planner", active: true, password },
  { name: "Edited" },
);
await crud("customers", { name: "Test", contact: "123" }, { contact: "456" });
await crud(
  "sites",
  { customerId: 1, address: "Lahore", lat: 31.51, lng: 74.34 },
  { address: "Office" },
);
const first = await api(p, "jobs/1");
const authored = await api(p, "jobs", "POST", {
  ...first,
  workDate: "2030-04-10",
  createdById: 1,
  createdBy: "Murtaza Ali",
  staffId: 3,
});
const newJob = await api(a, "jobs/" + authored.id);
assert.equal(newJob.createdById, 2);
assert.equal(newJob.createdBy, "Saad Aziz");
assert.equal(newJob.staffId, null);
assert.equal(newJob.assignedBy, null);
await api(
  a,
  "jobs/" + authored.id + "/assign",
  "POST",
  { staffId: 3, version: newJob.version, assignedById: 2 },
  [200, 204],
);
const assignedJob = await api(h, "jobs/" + authored.id);
assert.equal(assignedJob.createdById, 2);
assert.equal(assignedJob.assignedById, 1);
assert.equal(assignedJob.assignedBy, "Murtaza Ali");
assert.equal(assignedJob.staff, "Hira Ali");
console.log(
  "PASS authenticated creator, dispatcher, technician and ignored identity overrides",
);
await crud("jobs", { ...first, staffId: null }, { title: "Test" });
await api(p, "sites/1", "DELETE", undefined, 409);
assert.equal(
  (
    await api(
      p,
      "jobs?from=" +
        first.workDate +
        "&to=" +
        first.workDate +
        "&status=Assigned",
    )
  ).length,
  3,
);
console.log("PASS directory and job CRUD, linked archives, schedule filters");
const other = await login("planner");
const race = await Promise.all(
  [p, other].map((token, i) =>
    api(
      token,
      "jobs/4/assign",
      "POST",
      { staffId: 3 + i, version: 1 },
      [200, 204, 409],
    ),
  ),
);
assert.equal(race.filter((x) => x === 409).length, 1);
assert.equal((await api(p, "jobs/4/history")).length, 2);
await api(h, "jobs/1/fail", "POST", { reason: "test" }, 409);
await api(h, "jobs/3/start", "POST", undefined, 403);
await api(o, "jobs/3/start", "POST", undefined, [200, 204]);
await api(o, "jobs/3/fail", "POST", { reason: " " }, 400);
await api(o, "jobs/3/fail", "POST", { reason: "Site closed" }, [200, 204]);
await api(o, "jobs/3/start", "POST", undefined, 409);
await api(h, "locations", "POST", { lat: 31.51, lng: 74.34 }, 403);
if (!(await api(h, "duty")).allowed)
  await api(h, "duty/start", "POST", undefined, 403);
assert.equal((await api(p, "positions")).length, 0);
console.log(
  "PASS concurrent assignment",
  race,
  "failure validation, history, duty restrictions",
);
const browser = await chromium.launch({ channel: "msedge" });
const page = await browser.newPage({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
});
page.setDefaultTimeout(18000);

page.on("pageerror", (e) => console.log(e.message));
const button = (name) =>
  page.getByRole("button", { name, exact: true }).first().click();
async function signIn(user) {
  await page.goto(base);
  await page.fill("[name=login]", user);
  await page.fill("[name=password]", password);
  await button("Sign in →");
  await page.locator("article").first().waitFor();
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
}
try {
  await signIn("hira");
  await button("Details →");
  await button("Start job");
  await page.locator("[data-state=Started]").waitFor();
  await button("Details →");
  await button("Complete & report");
  await page.getByText(/Save drafts/).waitFor();
  await page.fill("textarea", "Cleaned filters");
  const invalid = new FormData();
  invalid.append("notes", "image validation");
  invalid.append(
    "signature",
    new Blob(["invalid image bytes ".repeat(4)]),
    "fake.png",
  );
  invalid.append("photos", new Blob(["not a photo"]), "fake.jpg");
  assert.equal(
    (await api(h, "jobs/1/report", "POST", invalid, 400)).field,
    "signature",
  );
  const photo = await page.screenshot();
  await page.setInputFiles("input[type=file]", {
    name: "sample.png",
    mimeType: "image/png",
    buffer: photo,
  });
  const pad = page.locator("canvas");
  await pad.scrollIntoViewIfNeeded();
  const box = await pad.boundingBox();
  await page.mouse.move(box.x + 15, box.y + 30);
  await page.mouse.down();
  await page.mouse.move(box.x + 100, box.y + 70, { steps: 10 });
  await page.mouse.up();
  await page.context().setOffline(true);
  await button("Submit & complete");
  await button("Confirm");
  await page.getByText(/Draft saved/).waitFor();
  await page.getByText(/before retrying/).waitFor();
  await page.context().setOffline(false);
  await button("Close");
  await button("Confirm");
  await button("Details →");
  await button("Complete & report");
  await page.getByText(/Draft restored/).waitFor();
  await button("Submit & complete");
  await button("Confirm");
  await page.locator("[data-state=Completed]").waitFor();
  await api(h, "jobs/1/start", "POST", undefined, 409);
  const evidence = await api(p, "jobs/1/report");
  assert.equal(evidence.notes, "Cleaned filters");
  assert.ok(evidence.signature && evidence.photos.length);
  assert.equal((await api(p, "dashboard")).completed, 1);
  assert.deepEqual(
    (await api(p, "jobs/1/history")).map((x) => x.newStatus),
    ["Created", "Assigned", "Started", "Completed"],
  );
  console.log(
    "PASS phone viewport, offline submission, draft recovery, signed report, dashboard, terminal lock",
  );
  await page.setViewportSize({ width: 1320, height: 860 });
  await signIn("admin");
  for (const name of ["Staff", "Customers", "Sites", "Jobs", "Schedule"]) {
    await button(name);
    await page.locator("article").first().waitFor();
    if (name === "Schedule") {
      await button("Week");
      await page.locator("article").first().waitFor();
    } else {
      await page.locator("header .primary").click();
      await page.locator("dialog form").waitFor();
      await button("Close");
    }
  }
  await button("Jobs");
  await page.locator("header .primary").click();
  const form = page.locator("dialog form");
  await page.locator("dialog").getByText("Created by Murtaza Ali").waitFor();
  await form.locator("input").first().fill("Browser visit");
  await form.locator("textarea").fill("Check cooling");
  await form.locator("select").first().selectOption({ index: 1 });
  await form.locator("input[type=time]").first().fill("15:00");
  await form.locator("input[type=time]").last().fill("14:00");
  await button("Save");
  await page.getByText("End must follow start.").waitFor();
  await form.locator("input[type=time]").last().fill("16:00");
  await button("Save");
  const visit = page.locator("article").filter({ hasText: "Browser visit" });
  await visit.getByRole("button", { name: "Assign" }).click();
  await form.locator("select").selectOption({ label: "Hira Ali" });
  await button("Save");
  await button("Cancel");
  await button("Save");
  await button("Confirm");
  await visit.locator("[data-state=Assigned]").waitFor();
  const saved = (await api(h, "jobs")).find((j) => j.title === "Browser visit");
  assert.equal(saved.createdById, 1);
  assert.equal(saved.assignedById, 1);
  assert.equal(saved.staffId, 3);
  assert.equal(saved.status, "Assigned");
  console.log("PASS browser creation, time validation, dispatch");
  await button("Dashboard");
  await page.getByText("Overdue ↗").click();
  await page.locator('select[aria-label="Status"]').waitFor();
  await page.locator("article").first().waitFor();
  assert.equal(
    await page.locator("article").count(),
    (await api(a, "dashboard")).overdue,
  );
  assert.equal(await page.locator("[data-state=Failed]").count(), 0);
  await button("Dashboard");
  await button("Failed visits (1)");
  await button("Schedule revisit");
  await form.locator("select").selectOption({ label: "Hira Ali" });
  await button("Save");
  await button("Confirm");
  await page.getByText(/View revisit #/).waitFor();
  const failed = await api(a, "jobs/3");
  assert.equal(failed.status, "Failed");
  assert.equal(failed.reason, "Site closed");
  const repeat = await api(h, "jobs/" + failed.revisitId);
  assert.equal(repeat.originalId, 3);
  assert.equal(repeat.status, "Assigned");
  await api(p, "jobs/3/revisit", "POST", repeat, 409);
  await api(h, "jobs/3/revisit", "POST", repeat, 403);
  await page.setViewportSize({ width: 390, height: 844 });
  await signIn("hira");
  await page
    .locator(".upcoming button")
    .filter({ hasText: "Revisit #" + repeat.id })
    .click();
  await page.getByText("Revisit for #3").waitFor();
  await button("Start job");
  await page.locator("[data-state=Started]").waitFor();
  assert.equal((await api(h, "jobs/" + repeat.id)).status, "Started");
  console.log("PASS mobile upcoming revisit visibility and start");
  await page.setViewportSize({ width: 1320, height: 860 });
  await signIn("admin");
  console.log(
    "PASS overdue list, linked revisit, duplicate rejection, field start",
  );
  await button("Live map");
  await page.locator(".leaflet-container").waitFor();
  console.log("PASS admin screens, forms, week and map initialization");
} catch (e) {
  console.log((await page.locator("body").innerText()).slice(-500));
  throw e;
} finally {
  await browser.close();
}
