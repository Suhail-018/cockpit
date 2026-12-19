import { expect, test, type Browser, type Page } from "@playwright/test";

const PASSWORD = process.env.COCKPIT_DEMO_PASSWORD ?? "fourwinds-demo";
const DESKS = ["overview", "leads", "quotes", "bookings", "flights", "payments", "visa", "suppliers", "journeys", "content", "reports", "settings"];

/** Signs in as one of the demo staff (<id>@fourwinds.example) in a fresh browser context. */
async function signIn(browser: Browser, who: string): Promise<{ page: Page; errors: string[] }> {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto("/cockpit", { waitUntil: "domcontentloaded" });
  await page.waitForURL("**/cockpit/sign-in**", { waitUntil: "domcontentloaded" });
  await page.waitForSelector("form[data-ready]");
  await page.fill("input[name=email]", `${who}@fourwinds.example`);
  await page.fill("input[name=password]", PASSWORD);
  // sign-in is rate limited (a few tries per 10 seconds), so a fast test run may have to wait its turn
  for (let tries = 0; tries < 4; tries++) {
    await page.click("button[type=submit]");
    const ok = await page.waitForURL("**/cockpit", { waitUntil: "domcontentloaded", timeout: 8_000 }).then(() => true, () => false);
    if (ok) break;
    await page.waitForTimeout(10_000);
  }
  // the cockpit keeps its state in top-level script variables, so read them as global expressions
  await page.waitForFunction("typeof MODE !== 'undefined' && MODE === 'live'");
  return { page, errors };
}

const ev = <T>(page: Page, js: string) => page.evaluate((s) => (0, eval)(s), js) as Promise<T>;

test("opens live on the real database, as the signed-in person, with every desk working", async ({ browser }) => {
  const { page, errors } = await signIn(browser, "ruth");
  await page.waitForFunction("READY.size === 12");
  expect(await ev<string>(page, "ME")).toBe("ruth");
  await expect(page.locator("#live span")).toHaveText("Live · shared with your team");
  for (const d of DESKS) {
    await page.goto(`/cockpit#/${d}`, { waitUntil: "domcontentloaded" });
    await expect(page.locator("#view")).not.toBeEmpty();
  }
  expect(errors).toEqual([]);
});

test("a change is saved and reaches another open cockpit", async ({ browser }) => {
  const a = await signIn(browser, "ruth");
  const b = await signIn(browser, "hana");
  await ev(a.page, "upd(one('leads','L2612-13'),{tags:['e2e']},logE('note','Tagged by the e2e test'))");
  await expect.poll(() => ev<string[]>(b.page, "one('leads','L2612-13').tags"), { timeout: 10_000 }).toContain("e2e");
});

test("the server refuses what a role may not change, and the screen reverts", async ({ browser }) => {
  const { page } = await signIn(browser, "abel"); // content
  const status = await ev<number>(page, "fetch('/api/cockpit/records/bookings/B2612-23',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({...one('bookings','B2612-23'),stage:'completed'})}).then(r=>r.status)");
  expect(status).toBe(403);
  await ev(page, "save('bookings',{...one('bookings','B2612-23'),notes:'should not stick'})");
  await expect.poll(() => ev<string>(page, "one('bookings','B2612-23').notes")).not.toBe("should not stick");
});

test("finance may change payment fields on a booking, nothing else", async ({ browser }) => {
  const { page } = await signIn(browser, "selam");
  const res = await ev<{ code?: string }>(page, "fetch('/api/cockpit/records/bookings/B2612-23',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({...one('bookings','B2612-23'),notes:'finance edit'})}).then(r=>r.json())");
  expect(res.code).toBe("permission-denied");
});

test("the records API needs a sign-in", async ({ request }) => {
  expect((await request.get("/api/cockpit/records")).status()).toBe(401);
});

test("a website reservation becomes a held booking, and My Trips actions land on it", async ({ browser, request }) => {
  const { page } = await signIn(browser, "ruth");
  const dep = await ev<string>(page, "(one('journeys','uae').deps||[]).map(d=>d.date).sort().at(-1)");
  const name = `E2E Traveller ${Date.now().toString(36)}`;
  const r = await request.post("/api/cockpit/public/reservations", { data: { journey: "uae", departure: dep, name, phone: "+251900000198", travellers: [{ first: "E2E", last: "Traveller" }] } });
  expect(r.status()).toBe(201);
  const { data } = (await r.json()) as { data: { code: string } };
  await page.goto("/cockpit#/bookings", { waitUntil: "domcontentloaded" });
  await expect(page.locator("#bBan")).toContainText(name, { timeout: 10_000 });
  const e = await request.post("/api/cockpit/portal/events", { data: { code: data.code, phone: "+251900000198", event: { k: "change", text: "Can we add one more traveller?" } } });
  expect(e.status()).toBe(201);
  const wrong = await request.post("/api/cockpit/portal/events", { data: { code: data.code, phone: "+251900000100", event: { k: "change", text: "x x x" } } });
  expect(wrong.status()).toBe(404);
  await expect.poll(() => ev<number>(page, `ptOf((bkByCode('${data.code}')||{}).id).length`), { timeout: 10_000 }).toBe(1);
});
