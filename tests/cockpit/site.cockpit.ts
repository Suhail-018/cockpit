import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Browser, type Page } from "@playwright/test";

/*
 * The public website (/v3) end to end, on the same database as the cockpit and My Trips. Run on freshly seeded demo
 * data, after the cockpit and My Trips tests (this file sorts last): it adds leads and bookings.
 */
const PASSWORD = process.env.COCKPIT_DEMO_PASSWORD ?? "fourwinds-demo";
const PAGES = ["", "/journeys", "/journeys/uae", "/reserve", "/plan", "/explore", "/visa", "/flights", "/canton-fair", "/about"];
const ev = <T>(page: Page, js: string) => page.evaluate((s) => (0, eval)(s), js) as Promise<T>;

async function staff(browser: Browser, who: string): Promise<Page> {
  const page = await (await browser.newContext()).newPage();
  await page.goto("/cockpit/sign-in", { waitUntil: "domcontentloaded" });
  await page.waitForSelector("form[data-ready]");
  await page.fill("input[name=email]", `${who}@fourwinds.example`);
  await page.fill("input[name=password]", PASSWORD);
  for (let tries = 0; tries < 4; tries++) {
    await page.click("#pw button[type=submit]");
    if (await page.waitForURL("**/cockpit", { waitUntil: "domcontentloaded", timeout: 8_000 }).then(() => true, () => false)) break;
    await page.waitForTimeout(10_000);
  }
  await page.waitForFunction("typeof READY !== 'undefined' && READY.size === 12");
  return page;
}
type LiveDep = { date: string; left: number; onSale: boolean };
const live = async (page: Page) => (await (await page.request.get("/api/site/live")).json()).data.journeys as Record<string, { deps: LiveDep[] }>;

test("the ten pages are the published claude.ai pages, byte for byte", () => {
  const dir = join(__dirname, "../../src/modules/site/legacy");
  const src = JSON.parse(readFileSync(join(dir, "SOURCES.json"), "utf8")) as { pages: Record<string, { sha256: string }> };
  for (const [k, p] of Object.entries(src.pages)) expect(createHash("sha256").update(readFileSync(join(dir, `${k}.html`))).digest("hex"), k).toBe(p.sha256);
});

test("every page opens with the cockpit's live numbers, on desktop and phone, without errors", async ({ browser }) => {
  for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
    const page = await (await browser.newContext({ viewport })).newPage();
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("response", (r) => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
    for (const p of PAGES) {
      await page.goto(`/v3${p}`, { waitUntil: "load" });
      expect(await ev<boolean>(page, "FWS.live.live"), p || "/").toBe(true);
      expect(await page.locator("a[href*='claude.ai/artifact']").count(), p).toBe(0);
    }
    expect(errors).toEqual([]);
  }
});

test("generated journey pages render their route map and navigate through the shared navbar", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto("/v3/journeys/china");
  await expect(page.locator("#rmap svg")).toHaveCount(1);
  expect(errors).toEqual([]);
  await expect(page.locator("nav.links > a[data-route=explore]")).toHaveAttribute("href", "/v3/explore");
  await page.locator("nav.links > a[data-route=explore]").click();
  await expect(page).toHaveURL(/\/v3\/explore$/);
});

test("prices and seats come from the Journeys desk", async ({ page }) => {
  const j = await live(page);
  const uae = j.uae!.deps.filter((d) => d.onSale)[0]!;
  await page.goto("/v3/journeys");
  expect(await ev<[string, number]>(page, "(t=>[t.dep,t.seats])(FWS._J.find(t=>t.id==='uae'))")).toEqual([uae.date, uae.left]);
  // the Home page's Canton Fair trip shows the cockpit's price (145,000 Br), not the prototype's
  await page.goto("/v3");
  expect(await ev<number>(page, "FWS.live.journeys.canton.price")).toBe(145000);
  await page.goto("/v3/reserve");
  expect(await page.locator("[data-dep]").count()).toBe(j.uae!.deps.filter((d) => d.onSale).length);
});

test("a form on the website is a routed lead on the Leads desk", async ({ browser, page }) => {
  await page.goto("/v3/canton-fair");
  await page.click('[data-reserve="1"]');
  await page.fill("#rf [name=name]", "Test Demo Buyer");
  await page.fill("#rf [name=phone]", "+251 900 000 391");
  await page.click("#rf button[type=submit]");
  await expect(page.locator(".done h3")).toHaveText("Request sent");
  const ref = (await page.locator(".done .ref b").innerText()).trim();
  expect(ref).toMatch(/^L\d{4}-[A-Z0-9]{4}$/);
  const dawit = await staff(browser, "dawit");
  const lead = await ev<Record<string, unknown>>(dawit, `one('leads','${ref}')`);
  expect(lead).toMatchObject({ owner: "dawit", stage: "new", channel: "web", journey: "canton", src: "Canton Fair enquiry form", phone: "+251900000391" });
});

test("a reservation holds the seats, reaches Bookings and Payments, and opens in My Trips", async ({ browser, page }) => {
  const before = (await live(page)).uae!.deps.filter((d) => d.onSale);
  const far = before[before.length - 1]!;
  await page.goto(`/v3/reserve?dep=${far.date}&pax=1`);
  await page.click("[data-st=trip] [data-next]");
  await page.fill('[data-f="trav.0.name"]', "Test Demo Traveller");
  await page.fill('[data-f="trav.0.dob"]', "1990-03-14");
  await page.fill('[data-f="trav.0.pno"]', "EP7654321");
  await page.fill('[data-f="trav.0.pexp"]', "2032-01-01");
  await page.fill('[data-f="c.phone"]', "900000392");
  await page.click("[data-st=travellers] [data-next]");
  await ev(page, "document.querySelector('[data-f=\"later\"]').click()");
  await page.click("[data-st=documents] [data-next]");
  await page.click("[data-pm=bank]");
  await page.fill('[data-f="pay.bankRef"]', "FT26TESTREF1");
  await page.fill('[data-f="bill.name"]', "Test Demo Traveller");
  await page.click("[data-st=payment] [data-pay]");
  await expect(page.locator("[data-st=done] .dn-card h2")).toHaveText("Payment sent for checking");
  const code = (await page.locator("[data-st=done] .code b").innerText()).trim();
  expect(code).toMatch(/^FW-UAE-[A-Z0-9]{4}$/);

  // one seat fewer on that date, straight away
  const after = (await live(page)).uae!.deps.find((d) => d.date === far.date)!;
  expect(after.left).toBe(far.left - 1);

  // Finance sees the reported payment, not verified
  const selam = await staff(browser, "selam");
  const rec = await ev<{ dep: string; res: { status: string }; pay: Array<{ paid: { ref: string; ok: boolean } | null }> } | undefined>(selam, `fetch('/api/cockpit/records').then(r=>r.json()).then(j=>(j.data??j).collections.bookings.map(x=>x.data).find(x=>x.code==='${code}'))`);
  expect(rec?.dep).toBe(far.date);
  expect(rec?.res.status).toBe("held");
  expect(rec?.pay[0]?.paid).toMatchObject({ ref: "FT26TESTREF1", ok: false });

  // the traveller opens it in My Trips with the booking code and phone
  const mt = await (await browser.newContext()).newPage();
  await mt.goto("/my-trips", { waitUntil: "domcontentloaded" });
  await mt.fill("#siF [name=code]", code);
  await mt.fill("#siF [name=phone]", "0900000392");
  await mt.click("#siF button[type=submit]");
  await mt.waitForFunction("typeof SI !== 'undefined' && SI.step === 2 && SI.otp");
  await mt.locator('[data-o="0"]').focus();
  await mt.keyboard.type(await ev<string>(mt, "SI.otp"));
  await mt.waitForFunction(`ST.me === ${JSON.stringify(code)}`);
});

test("the server decides: sold-out dates, changed prices and bad input are refused", async ({ page }) => {
  const dep = (await live(page)).uae!.deps.filter((d) => d.onSale)[0]!;
  const body = (o: object) => ({ data: { idem: "test-" + Math.random().toString(36).slice(2, 12), journey: "uae", departure: dep.date, pax: 1, room: "twin", add: [], days: 1, travellers: [{ name: "Test Demo" }], contact: { code: "+251", phone: "900000393" }, pay: { amt: "full", m: "cash" }, ...o } });
  const full = await page.request.post("/api/site/reserve", body({ pax: dep.left + 1, travellers: Array.from({ length: dep.left + 1 }, (_, i) => ({ name: `Test Demo ${i + 1}` })) }));
  expect([409, 400]).toContain(full.status());
  const price = await page.request.post("/api/site/reserve", body({ expect: { total: 1, due: 1 } }));
  expect((await price.json()).code).toBe("price_changed");
  const bad = await page.request.post("/api/site/leads", { data: { idem: "test-bad-phone-1", form: "advisor", text: "x", contact: { name: "Test Demo", phone: "123" } } });
  expect(bad.status()).toBe(400);
});

test("/v3 answers only for its own pages", async ({ page }) => {
  expect((await page.request.get("/v3/nope")).status()).toBe(404);
  const r = await page.request.get("/v3/journeys/china", { maxRedirects: 0 });
  expect(r.status()).toBe(307);
  expect(r.headers().location).toContain("/v3/journeys");
});
