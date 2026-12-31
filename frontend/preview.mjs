import { chromium } from "playwright-core";
const browser = await chromium.launch({ channel: "msedge", headless: false });
const url = "http://127.0.0.1:5091";
for (const [login, width, height] of [
  ["hira", 390, 844],
  ["planner", 1320, 860],
]) {
  const page = await browser.newPage({ viewport: { width, height } });
  page.on("pageerror", (e) => console.log(e.message));
  await page.goto(url);
  await page.fill("[name=login]", login);
  await page.fill("[name=password]", process.env.DemoPassword);
  await page.click("button");
  await page.locator("article, .empty").first().waitFor();
  await page.screenshot({
    path: "../.local/" + login + ".png",
    fullPage: true,
  });
  console.log((await page.locator("body").innerText()).slice(0, 180));
}
console.log("Preview open");
browser.on("disconnected", () => process.exit(0));
