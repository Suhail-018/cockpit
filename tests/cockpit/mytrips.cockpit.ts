import { expect, test, type Browser, type BrowserContext, type Page } from "@playwright/test";

/*
 * My Trips end to end, against the same database the cockpit uses. Run on freshly seeded demo data
 * (npm run cockpit:db:seed on an empty cockpit schema): these tests report payments and send requests.
 */
const PASSWORD = process.env.COCKPIT_DEMO_PASSWORD ?? "fourwinds-demo";
const ev = <T>(page: Page, js: string) => page.evaluate((s) => (0, eval)(s), js) as Promise<T>;

/** Opens My Trips as one of the demo travellers ("open a demo traveller"). */
async function traveller(browser: Browser | BrowserContext, code: string): Promise<Page> {
  const ctx = "newContext" in browser ? await browser.newContext() : browser;
  const page = await ctx.newPage();
  await page.goto("/my-trips/classic", { waitUntil: "domcontentloaded" });
  await page.click(`button[data-as="${code}"]`);
  await page.waitForFunction(`ST.me === ${JSON.stringify(code)}`);
  return page;
}
/** Signs in to the cockpit as one of the demo staff. */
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
/** Does an action in My Trips and waits until the server has stored it. */
const send = async (page: Page, act: () => Promise<unknown>) => { await Promise.all([page.waitForResponse((r) => r.url().includes("/api/my-trips/state") && r.request().method() === "POST"), act()]); };
const refresh = async (page: Page) => { await ev(page, "mtRefresh(true)"); await ev(page, "rerender()"); };

test("a traveller signs in with the booking code, the phone on the booking and a one-time code", async ({ browser }) => {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await page.goto("/my-trips/classic", { waitUntil: "domcontentloaded" });
  await page.fill("#siF [name=code]", "FW-DXB-0000");
  await page.fill("#siF [name=phone]", "0900000124");
  await page.click("#siF button[type=submit]");
  await expect(page.locator("#siF .f.err em")).toHaveText(/don’t match a booking/);
  await page.fill("#siF [name=code]", "fw-dxb-g3yn"); // case and dashes don't matter
  await page.fill("#siF [name=phone]", "+251 900 000 124");
  await page.click("#siF button[type=submit]");
  await expect(page.locator(".si-b .note")).toContainText("Your code is");
  const otp = await ev<string>(page, "SI.otp");
  await page.locator('[data-o="0"]').focus();
  await page.keyboard.type(otp === "000000" ? "111111" : "000000");
  await expect(page.locator("#otH")).toContainText("doesn’t match");
  await page.locator('[data-o="0"]').focus();
  await page.keyboard.type(otp);
  await page.waitForFunction("ST.me === 'FW-DXB-G3YN'");
  await expect(page.locator("#app")).toContainText("Dubai");
  const names = (await ctx.cookies()).map((c) => c.name);
  expect(names).toContain("fw-trips.session_token");
  expect(names).not.toContain("fw-cockpit.session_token");
  // a traveller account cannot open the cockpit
  await page.goto("/cockpit", { waitUntil: "domcontentloaded" });
  expect(page.url()).toContain("/cockpit/sign-in");
});

test("a payment reported in My Trips lands in Payments › To verify; once finance verifies it, the traveller sees it paid", async ({ browser }) => {
  const t = await traveller(browser, "FW-CHN-K8QM");
  await t.goto("/my-trips/classic#pay", { waitUntil: "domcontentloaded" });
  await t.waitForFunction("ST.view === 'pay'");
  const pid = await t.getAttribute("[data-pay]", "data-pay");
  await t.click(`[data-pay="${pid}"]`);
  await t.fill("#clF [name=ref]", "TB9QA7ZX41");
  await send(t, () => t.click("#clS"));
  await expect.poll(() => ev<string[]>(t, "money(P()).R.map(x=>x.id+':'+x.st)")).toContain(`${pid}:claim`);

  const s = await staff(browser, "selam");
  await s.goto("/cockpit#/payments/verify");
  const row = s.locator(".pys li.cl", { hasText: "TB9QA7ZX41" });
  await expect(row).toContainText("sent from My Trips");
  await row.locator("[data-pver]").click();
  await expect.poll(async () => ((await record(s, "bookings", "B2612-08")).pay as Array<{ id: string; paid?: { ok?: boolean } }>).find((p) => p.id === pid)?.paid?.ok).toBe(true);

  await refresh(t);
  expect(await ev<string[]>(t, "money(P()).R.map(x=>x.id+':'+x.st)")).toContain(`${pid}:ok`);
});

test("a change request reaches the advisor, and their answer shows in My Trips", async ({ browser }) => {
  const t = await traveller(browser, "FW-CHN-K8QM");
  await t.goto("/my-trips/classic#help", { waitUntil: "domcontentloaded" });
  await t.waitForFunction("ST.view === 'help'");
  await t.click("#chF [data-ch]");
  await t.fill("#chF [name=d]", "Can we move the trip one week later? My mother can only travel from the 17th.");
  await send(t, () => t.click("#chF button[type=submit]"));
  const advisor = await ev<string>(t, "P().advisor");

  const s = await staff(browser, advisor);
  await s.goto("/cockpit#/bookings/B2612-08.client");
  const item = s.locator(".mte", { hasText: "one week later" });
  await expect(item).toBeVisible({ timeout: 15_000 });
  await item.locator("[data-mtdone]").click();

  await expect.poll(async () => { await refresh(t); return ev<string[]>(t, "P().updates.map(u=>u.t)"); }, { timeout: 15_000 }).toContain("Your change request is done");
});

test("passport details, an emergency contact and an upload reach the booking and the visa desk", async ({ browser }) => {
  const t = await traveller(browser, "FW-DXB-G3YN");
  await t.goto("/my-trips/classic#todo", { waitUntil: "domcontentloaded" });
  await t.waitForFunction("ST.view === 'todo'");
  // passport details for Amen (t5), who had none
  await t.click('[data-tog="pp:t5"]');
  const ret = await ev<string>(t, "P().ret");
  const exp = `${Number(ret.slice(0, 4)) + 5}${ret.slice(4)}`;
  await t.fill('[data-f="pp:t5"] [name=pp]', "EP7788123");
  await t.fill('[data-f="pp:t5"] [name=exp]', exp);
  await send(t, () => t.click('[data-f="pp:t5"] button[type=submit]'));
  // the photo page of his passport
  await t.click('[data-tog="ppcopy:t5"]');
  await send(t, () => t.setInputFiles('[data-file="ppcopy:t5"]', { name: "amen-passport.jpg", mimeType: "image/jpeg", buffer: Buffer.from("demo") }));
  // an emergency contact
  await t.click('[data-tog="emerg"]');
  await t.fill('[data-f="emerg"] [name=name]', "Almaz Ayele");
  await t.fill('[data-f="emerg"] [name=phone]', "+251 900 000 555");
  await send(t, () => t.click('[data-f="emerg"] button[type=submit]'));

  const s = await staff(browser, "liya");
  await expect.poll(async () => {
    const b = await record(s, "bookings", "B2612-24");
    const t5 = (b.travellers as Array<{ id: string; pp?: string; ppExp?: string }>).find((x) => x.id === "t5");
    return [t5?.pp, t5?.ppExp, (b.emerg as { name?: string } | undefined)?.name];
  }).toEqual(["EP7788123", exp, "Almaz Ayele"]);
  const log = ((await record(s, "bookings", "B2612-24")).log as Array<{ text: string }>).map((x) => x.text).join("\n");
  expect(log).toContain("sent passport details for Amen Getnet");
  // the visa desk sees the upload on the traveller's checklist, and accepts it
  await s.goto("/cockpit#/visa/V-B2612-24-t5");
  const up = s.locator(".mtu", { hasText: "amen-passport.jpg" });
  await expect(up).toBeVisible({ timeout: 15_000 });
  await up.locator("[data-mtok]").click();
  await refresh(t);
  expect(await ev<Record<string, string>>(t, "MY().files")).toMatchObject({ "ppcopy:t5": "amen-passport.jpg" });
  // what the traveller sees stays masked
  expect(await ev<string>(t, "MY().tasks['pp:t5'].pp")).toBe("EP•••123");
});

test("feedback that reached the cockpit shows in the traveller's My Trips", async ({ browser }) => {
  const t = await traveller(browser, "FW-SAF-D2WK");
  await expect(t.locator("#fbCard")).toContainText("Your feedback");
});

test("staff and a traveller stay signed in side by side in one browser; a traveller sees only their own trips", async ({ browser }) => {
  const ctx = await browser.newContext();
  const t = await traveller(ctx, "FW-UAE-T5LZ");
  const s = await staff(ctx, "ruth");
  await t.reload({ waitUntil: "domcontentloaded" });
  await t.waitForFunction("ST.me === 'FW-UAE-T5LZ'");
  await s.reload({ waitUntil: "domcontentloaded" });
  await s.waitForFunction("typeof MODE !== 'undefined' && MODE === 'live'");
  // only their own trip comes with its details; another booking's code is refused
  expect(await ev<string[]>(t, "D.personas.filter(p=>!p.summary).map(p=>p.code)")).toEqual(["FW-UAE-T5LZ"]);
  const status = await ev<number>(t, "fetch('/api/my-trips/state',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code:'FW-DXB-G3YN',my:{changes:[{at:'x',what:'Dates',d:'not mine'}]}})}).then(r=>r.status)");
  expect(status).toBe(404);
});
