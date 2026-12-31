import { chromium } from "playwright-core";
const browser = await chromium.launch({ channel: "msedge", headless: true });
try {
  const page = await browser.newPage();
  await page.goto("http://127.0.0.1:5090");
  await page.fill("[name=login]", "planner");
  await page.fill("[name=password]", process.env.DemoPassword);
  await page.click("button");
  await page
    .getByText(/Unassigned/i)
    .first()
    .waitFor({ timeout: 8000 });
  console.log("Angular → JWT → MySQL dashboard OK");
} finally {
  await browser.close();
}
