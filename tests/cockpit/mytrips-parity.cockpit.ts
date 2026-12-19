import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test, type Page } from "@playwright/test";

/*
 * Old against new for My Trips: the published prototype and the app, given the same trip, must show the same words
 * on every page. The prototype is rebuilt byte for byte from src/modules/mytrips/legacy (the build checks its sha),
 * then handed the app's data for that traveller — so any difference comes from the port, not from the data.
 */
const ROOT = resolve(__dirname, "../..") + "/";
const OUT = ROOT + "test-results/mytrips-prototype";
const PROTO = "http://prototype.mytrips.test/index.html";
const CODES = ["FW-UAE-T5LZ", "FW-CHN-K8QM", "FW-DXB-G3YN", "FW-MRU-N7HB", "FW-SAF-D2WK", "FWV-2611-R7K"];
// differences that are part of the port, by design (see docs/cockpit/MYTRIPS.md › What changed from the prototype)
const EXPECTED = [/and you would recommend us null out of 10/g];
const ev = <T>(page: Page, js: string) => page.evaluate((s) => (0, eval)(s), js) as Promise<T>;
const words = async (page: Page) => {
  let t = await page.locator("#app").innerText();
  for (const re of EXPECTED) t = t.replace(re, "");
  return t.replace(/\s+/g, " ").trim();
};

test.beforeAll(() => {
  execFileSync("node", ["scripts/mytrips/build.mjs", "--prototype", OUT], { cwd: ROOT, stdio: "inherit" });
});

for (const code of CODES) {
  test(`My Trips shows the same as the prototype on every page: ${code}`, async ({ browser }) => {
    const app = await (await browser.newContext()).newPage();
    await app.goto("/my-trips/classic", { waitUntil: "domcontentloaded" });
    await app.click(`button[data-as="${code}"]`);
    await app.waitForFunction(`ST.me === ${JSON.stringify(code)}`);
    const data = await ev<string>(app, "JSON.stringify(D)");
    const my = await ev<unknown>(app, "MY()");

    const ctx = await browser.newContext();
    const html = readFileSync(OUT + "/index.html", "utf8").replace(/\nconst D0=\{.*\};\n/, () => `\nconst D0=${data};\n`);
    await ctx.route("http://prototype.mytrips.test/**", (r) => {
      const u = new URL(r.request().url());
      if (u.pathname === "/index.html") return r.fulfill({ body: html, contentType: "text/html" });
      return r.fulfill({ body: readFileSync(OUT + u.pathname), contentType: "image/webp" });
    });
    await ctx.addInitScript(([c, m]) => localStorage.setItem("fw-mytrips-v1", JSON.stringify({ me: c, sv: { [c as string]: m } })), [code, my]);
    const old = await ctx.newPage();
    await old.goto(PROTO, { waitUntil: "domcontentloaded" });
    await old.waitForFunction(`ST.me === ${JSON.stringify(code)}`);

    const tabs = [...(await ev<string[]>(app, "tabsOf(P()).map(t=>t[0])")), "help"];
    let pages = 0;
    expect(await ev<string[]>(old, "tabsOf(P()).map(t=>t[0])")).toEqual(tabs.slice(0, -1));
    for (const tab of tabs) {
      for (const p of [app, old]) { await p.evaluate((h) => { location.hash = h; }, "#" + tab); await p.waitForFunction((v) => (0, eval)("ST.view") === v, tab); await p.waitForTimeout(300); }
      const a = await words(app);
      expect(a.length, `${code} · ${tab} has content`).toBeGreaterThan(200);
      expect(a, `${code} · ${tab}`).toBe(await words(old));
      pages++;
    }
    console.log(`${code}: ${pages} pages identical`);
  });
}
