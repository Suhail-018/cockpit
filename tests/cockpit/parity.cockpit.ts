import { expect, test, type Page } from "@playwright/test";

/**
 * Old against new: the same screens in the prototype (local demo mode) and in this app (seeded database) must show
 * the same words. Runs only when PROTOTYPE_URL points at the prototype's built index.html, e.g.
 *   PROTOTYPE_URL=http://localhost:8813/index.html npm run test:e2e -- parity
 * Seed the database the same day you run it: both move the demo agency to today's date.
 */
const PROTO = process.env.PROTOTYPE_URL;
const SCREENS = [
  "#/overview", "#/leads", "#/leads/board", "#/leads/list", "#/quotes", "#/bookings", "#/bookings/deps", "#/bookings/ready",
  "#/bookings/time", "#/flights", "#/payments", "#/payments/verify", "#/payments/pay", "#/payments/cash", "#/visa", "#/suppliers",
  "#/journeys", "#/content", "#/reports/sales", "#/reports/money", "#/reports/deps", "#/reports/team", "#/reports/sup",
  "#/reports/fb", "#/settings/routing", "#/settings/templates", "#/settings/team",
  "#/leads/L2612-13", "#/bookings/B2612-24", "#/bookings/B2612-24.client", "#/bookings/B2612-40", "#/visa/V-B2611-16-t3", "#/quotes/Q2612-18",
];

/** What a person reads on the screen, with the parts that move by themselves (clocks, "5 min ago") flattened. */
async function words(page: Page, url: string): Promise<string> {
  await page.goto(url, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(900);
  const t = await page.evaluate(() => (document.querySelector("#view") as HTMLElement | null)?.innerText + "\n----\n" + ((document.querySelector("#dov.on #drw") as HTMLElement | null)?.innerText ?? ""));
  return t
    .replace(/Demo mode on this device\.[^\n]*\n?/g, "")
    .replace(/\b\d{1,2}:\d{2}\b/g, "HH:MM")
    .replace(/\d+ (min|h|d) ago|just now/g, "N ago")
    .replace(/(\d+ h )?\d+ min (waiting|over the \d+-minute target)/g, "N $2")
    .replace(/\b\d+m\b/g, "Nm")
    .replace(/[ \t]+/g, " ")
    .trim();
}

test.describe("prototype parity", () => {
  test.skip(!PROTO, "set PROTOTYPE_URL to compare against the prototype");

  test("every desk, tab and record shows the same words as the prototype", async ({ browser }) => {
    const old = await (await browser.newContext()).newPage();
    await old.goto(PROTO!, { waitUntil: "domcontentloaded" });
    await old.evaluate(() => localStorage.clear());
    const neu = await (await browser.newContext()).newPage();
    await neu.goto("/cockpit/sign-in", { waitUntil: "domcontentloaded" });
    await neu.waitForSelector("form[data-ready]");
    await neu.fill("input[name=email]", "ruth@fourwinds.example");
    await neu.fill("input[name=password]", process.env.COCKPIT_DEMO_PASSWORD ?? "fourwinds-demo");
    // sign-in is rate limited, so right after the other tests this one may have to wait its turn
    for (let tries = 0; tries < 4; tries++) {
      await neu.click("button[type=submit]");
      if (await neu.waitForURL("**/cockpit", { waitUntil: "domcontentloaded", timeout: 8_000 }).then(() => true, () => false)) break;
      await neu.waitForTimeout(10_000);
    }
    await neu.waitForFunction("typeof READY !== 'undefined' && READY.size === 12");
    for (const s of SCREENS) {
      expect.soft(await words(neu, "/cockpit" + s), s).toBe(await words(old, PROTO + s));
    }
  });
});
