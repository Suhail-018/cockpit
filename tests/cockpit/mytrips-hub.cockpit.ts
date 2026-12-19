import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test, type Browser, type BrowserContext, type Page } from "@playwright/test";

/*
 * The new My Trips (trip hub, /my-trips) end to end, against the same database the cockpit uses. Run on freshly
 * seeded demo data (npm run cockpit:db:seed on an empty cockpit schema). This file runs before mytrips.cockpit.ts
 * (the classic My Trips) and leaves alone what those tests need: it works on Getnet's (DXB) balance, not Selamawit's,
 * and the visa desk asks again for Amen's passport page, so the classic test can still upload it.
 */
const ROOT = resolve(__dirname, "../..") + "/";
const OUT = ROOT + "test-results/mytrips-hub-preview";
const PREVIEW = "http://preview.mytrips.test/index.html";
const PASSWORD = process.env.COCKPIT_DEMO_PASSWORD ?? "fourwinds-demo";
const CODES = ["FW-UAE-T5LZ", "FW-CHN-K8QM", "FW-DXB-G3YN", "FW-MRU-N7HB", "FW-SAF-D2WK", "FWV-2611-R7K"];
const ev = <T>(page: Page, js: string) => page.evaluate((s) => (0, eval)(s), js) as Promise<T>;

/** Opens the new My Trips as one of the demo travellers (the list on the sign-in page). */
async function traveller(browser: Browser | BrowserContext, code: string, errors?: string[]): Promise<Page> {
  const ctx = "newContext" in browser ? await browser.newContext() : browser;
  const page = await ctx.newPage();
  if (errors) page.on("pageerror", (e) => errors.push(`${code}: ${e.message}`));
  await page.goto("/my-trips", { waitUntil: "domcontentloaded" });
  await page.click(`.demo [data-act=open][data-code="${code}"]`);
  await page.waitForFunction(`CUR === ${JSON.stringify(code)} && !!P()`);
  return page;
}
async function staff(browser: Browser | BrowserContext, who: string): Promise<Page> {
  const ctx = "newContext" in browser ? await browser.newContext() : browser;
  const page = await ctx.newPage();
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
const record = (page: Page, c: string, id: string) => ev<Record<string, unknown>>(page, `fetch('/api/cockpit/records/${c}/${id}').then(r=>r.json()).then(j=>j.data)`);
/** Does something in My Trips and waits until the server has stored it. */
const send = async (page: Page, act: () => Promise<unknown>) => { await Promise.all([page.waitForResponse((r) => r.url().includes("/api/my-trips/state") && r.request().method() === "POST"), act()]); };

test("the new My Trips is at /my-trips, the classic one at /my-trips/classic, both from the same records", async ({ page }) => {
  const res = await page.goto("/my-trips", { waitUntil: "domcontentloaded" });
  expect(res?.status()).toBe(200);
  const html = await res!.text();
  expect(html).toContain('<script id="mt-data" type="application/json">');
  expect(html).toMatch(/<script src="\/my-trips\/hub\.js\?v=[0-9a-f]{10}"><\/script>/);
  expect(html).not.toContain("claude:search");
  expect(await ev<boolean>(page, "window.MTLive === true && typeof MTSave === 'function'")).toBe(true);
  const classic = await page.request.get("/my-trips/classic");
  expect(classic.status()).toBe(200);
  expect(await classic.text()).toContain('<script src="/my-trips/mytrips.js"></script>');
});

test("sign-in: booking code, the phone on the booking and the 6-digit code", async ({ browser }) => {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await page.goto("/my-trips", { waitUntil: "domcontentloaded" });
  await page.fill("#si [name=code]", "FW-DXB-0000");
  await page.fill("#si [name=phone]", "0900000124");
  await page.click("#siB");
  await expect(page.locator("#siE")).toHaveText(/don’t match a booking/);
  await page.fill("#si [name=code]", "fw-dxb-g3yn");
  await page.fill("#si [name=phone]", "+251 900 000 124");
  await page.click("#siB");
  await expect(page.locator("#siH")).toContainText("Demo: your code is");
  const otp = (await page.locator("#siH").innerText()).match(/\d{6}/)![0];
  await page.locator('[data-o="0"]').focus();
  await page.keyboard.type(otp === "000000" ? "111111" : "000000");
  await page.click("#siB");
  await expect(page.locator("#siH")).toContainText("doesn’t match");
  await page.locator('[data-o="0"]').focus();
  await page.keyboard.type(otp);
  await page.click("#siB");
  await page.waitForFunction("CUR === 'FW-DXB-G3YN' && !!P()");
  await expect(page.locator("#app")).toContainText("Dubai");
  const names = (await ctx.cookies()).map((c) => c.name);
  expect(names).toContain("fw-trips.session_token");
  expect(names).not.toContain("fw-cockpit.session_token");
  // a reload keeps the traveller signed in, from the server (nothing is kept in the browser)
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForFunction("CUR === 'FW-DXB-G3YN'");
  expect(await ev<string | null>(page, "localStorage.getItem('fw-mytrips-v2')")).toBeNull();
});

test.describe("same words as the reviewed preview", () => {
  test.beforeAll(() => {
    execFileSync("node", ["scripts/mytrips/build-hub.mjs", "--prototype", OUT], { cwd: ROOT, stdio: "inherit" });
  });
  for (const code of CODES) {
    test(`every page, given the same data, reads as in the preview: ${code}`, async ({ browser }) => {
      const errors: string[] = [];
      const app = await traveller(browser, code, errors);
      const data = await ev<string>(app, "JSON.stringify({ ...DATA, me: CUR, my: MY })");
      const ctx = await browser.newContext();
      const html = readFileSync(OUT + "/index.html", "utf8").replace(/(<script id="mt-data" type="application\/json">)[\s\S]*?(<\/script>)/, (_m, a, b) => a + data.replace(/<\//g, "<\\/") + b);
      await ctx.route("http://preview.mytrips.test/**", (r) => {
        const u = new URL(r.request().url());
        if (u.pathname === "/index.html") return r.fulfill({ body: html, contentType: "text/html" });
        return r.fulfill({ body: readFileSync(ROOT + "public/site/" + u.pathname.replace(/^\//, "")), contentType: "image/webp" });
      });
      const old = await ctx.newPage();
      old.on("pageerror", (e) => errors.push(`preview ${code}: ${e.message}`));
      await old.goto(PREVIEW, { waitUntil: "domcontentloaded" });
      await old.waitForFunction(`CUR === ${JSON.stringify(code)}`);
      const views = await ev<string[]>(app, "navFor(P()).map(n => n[0])");
      expect(await ev<string[]>(old, "navFor(P()).map(n => n[0])")).toEqual(views);
      const words = async (p: Page) => (await p.locator("#app").innerText()).replace(/\d+d : \d+h : \d+m/g, "").replace(/\s+/g, " ").trim();
      for (const v of views) {
        for (const p of [app, old]) { await ev(p, `go(${JSON.stringify(v)})`); await p.waitForTimeout(150); }
        const a = await words(app);
        expect(a.length, `${code} · ${v} has content`).toBeGreaterThan(150);
        expect(a, `${code} · ${v}`).toBe(await words(old));
      }
      expect(errors).toEqual([]);
      console.log(`${code}: ${views.length} pages identical (${views.join(", ")})`);
    });
  }
});

test("on a phone no page is wider than the screen", async ({ browser }) => {
  for (const code of CODES) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const page = await traveller(ctx, code);
    for (const v of await ev<string[]>(page, "navFor(P()).map(n => n[0])")) {
      await ev(page, `go(${JSON.stringify(v)})`);
      expect(await ev<number>(page, "document.documentElement.scrollWidth"), `${code} · ${v}`).toBeLessThanOrEqual(390);
    }
    await ctx.close();
  }
});

test("finance turns down a payment report and the traveller is told; a new report from the pay guide is verified and shows paid", async ({ browser }) => {
  // the demo data has Getnet's (DXB) balance reported from My Trips and waiting for finance (ref TB7RN4KX2M)
  const s = await staff(browser, "selam");
  await s.goto("/cockpit#/payments/verify");
  await s.locator(".pys li.cl", { hasText: "TB7RN4KX2M" }).locator("[data-prej]").click();
  const t = await traveller(browser, "FW-DXB-G3YN");
  await expect.poll(async () => { await ev(t, "MTRefresh()"); return ev<string[]>(t, "money(P()).L.map(x=>x.id+':'+x.st)"); }).toContain("p2:due");
  expect(await ev<string[]>(t, "P().updates.map(u=>u.t)")).toContain("We could not match your payment of 191,500 Br");
  // the traveller reports it again, by bank transfer, from the guide on Payments
  await ev(t, "go('payments')");
  await t.click("[data-act=payopt][data-v=bank]");
  await expect(t.locator(".paybox")).toContainText("191,500 Br");
  await t.click(".paybox [data-act=sheet]");
  expect(await ev<string>(t, "document.querySelector('#mth [aria-pressed=true]').dataset.v")).toBe("cbe");
  await t.fill("#sheet [name=ref]", "FT26353HUB01");
  await send(t, () => t.click("#sheet button.p"));
  await expect.poll(() => ev<string[]>(t, "money(P()).L.map(x=>x.id+':'+x.st)")).toContain("p2:claim");
  await expect(t.locator(".strip")).toContainText("being checked");
  // finance finds it on the statement
  await s.reload({ waitUntil: "domcontentloaded" });
  await s.waitForFunction("typeof READY !== 'undefined' && READY.size === 12");
  const row = s.locator(".pys li.cl", { hasText: "FT26353HUB01" });
  await expect(row).toContainText("sent from My Trips");
  await row.locator("[data-pver]").click();
  await expect.poll(async () => ((await record(s, "bookings", "B2612-24")).pay as Array<{ id: string; paid?: { ok?: boolean } }>).find((p) => p.id === "p2")?.paid?.ok).toBe(true);
  await expect.poll(async () => { await ev(t, "MTRefresh()"); return ev<string[]>(t, "money(P()).L.map(x=>x.id+':'+x.st)"); }).toContain("p2:ok");
  await ev(t, "go('documents')");
  await expect(t.locator("#app")).toContainText("Receipt — Balance");
});

test("a change request from Requests reaches the advisor, and their answer shows in the trip's updates", async ({ browser }) => {
  const t = await traveller(browser, "FW-MRU-N7HB");
  await ev(t, "go('requests')");
  await t.click('.ph [data-s="form:change"]');
  await t.click("#sheet .opts button:nth-child(3)");
  await t.fill("#sheet [name=d]", "Could we get a late check-out on the last day? Our flight leaves at 16:00.");
  await send(t, () => t.click("#sheet .btn.p.w"));
  const [advisor, id] = await ev<[string, string]>(t, "[P().advisor, P().id]");

  const s = await staff(browser, advisor);
  await s.goto(`/cockpit#/bookings/${id}.client`);
  const item = s.locator(".mte", { hasText: "late check-out" });
  await expect(item).toBeVisible({ timeout: 15_000 });
  await item.locator("[data-mtdone]").click();
  await expect.poll(async () => { await ev(t, "MTRefresh()"); return ev<string[]>(t, "P().updates.map(u=>u.t)"); }, { timeout: 15_000 }).toContain("Your change request is done");
});

test("room preferences reach the booking; an upload reaches the visa desk, and a request for a new one reaches the traveller", async ({ browser }) => {
  const u = await traveller(browser, "FW-UAE-T5LZ");
  await ev(u, "go('profile')");
  await u.click('[data-s="form:room"]');
  await u.click("#sheet .opts button:nth-child(1)");
  await u.fill("#sheet [name=note]", "Rooms next to each other, please");
  await send(u, () => u.click("#sheet .btn.p.w"));
  const s = await staff(browser, "liya");
  const uid = await ev<string>(u, "P().id");
  await expect.poll(async () => ((await record(s, "bookings", uid)).log as Array<{ text: string }>).map((x) => x.text).join("\n")).toContain("updated room preferences");

  // Amen's passport page: uploaded, then the visa desk asks for a new one — and the traveller is told
  const d = await traveller(browser, "FW-DXB-G3YN");
  await ev(d, "go('documents')");
  const [chooser] = await Promise.all([d.waitForEvent("filechooser"), d.click('[data-act=upload][data-k="ppcopy:t5"]')]);
  await send(d, () => chooser.setFiles({ name: "amen-passport-blurry.jpg", mimeType: "image/jpeg", buffer: Buffer.from("demo") }));
  await expect(d.locator("#app")).toContainText("being checked");
  await s.goto("/cockpit#/visa/V-B2612-24-t5");
  const up = s.locator(".mtu", { hasText: "amen-passport-blurry.jpg" });
  await expect(up).toBeVisible({ timeout: 15_000 });
  await up.locator("[data-mtag]").click();
  await expect.poll(async () => { await ev(d, "MTRefresh()"); return ev<string[]>(d, "P().updates.map(u=>u.t)"); }, { timeout: 15_000 }).toContain("Please upload your passport photo page again");
  expect(await ev<Record<string, string>>(d, "MY[CUR].files")).not.toHaveProperty("ppcopy:t5");
  await expect(d.locator('[data-act=upload][data-k="ppcopy:t5"]')).toBeVisible();
});

test("a traveller sees only their own trips, and cannot write to someone else's", async ({ browser }) => {
  const t = await traveller(browser, "FW-UAE-T5LZ");
  expect(await ev<string[]>(t, "DATA.data.personas.filter(p=>!p.summary).map(p=>p.code)")).toEqual(["FW-UAE-T5LZ"]);
  const status = await ev<number>(t, "fetch('/api/my-trips/state',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code:'FW-DXB-G3YN',my:{changes:[{at:'x',what:'Dates',d:'not mine'}]}})}).then(r=>r.status)");
  expect(status).toBe(404);
  // signing out goes back to the sign-in page
  await t.click("[data-act=menu]");
  await t.click("#menu [data-act=out]");
  await t.waitForSelector("#si");
  expect(await ev<string | null>(t, "CUR")).toBeNull();
});
