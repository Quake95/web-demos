// Drives the Price Match app in a real browser at phone size, against canned data (no API calls, no cost).
// Usage: node .claude/skills/verify/check-ui.cjs [screenshot-dir]
const { spawn } = require("node:child_process");
const fs = require("node:fs");
const net = require("node:net");
const os = require("node:os");
const path = require("node:path");
const { chromium } = require("playwright");

const ROOT = path.resolve(__dirname, "../../..");
const OUT = path.resolve(process.argv[2] || path.join(os.tmpdir(), "price-match-verify"));
const PIN = "1234"; // local test PIN for the canned-data server only

const freePort = () => new Promise((resolve, reject) => {
  const s = net.createServer().once("error", reject);
  s.listen(0, "127.0.0.1", () => { const { port } = s.address(); s.close(() => resolve(port)); });
});

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const port = await freePort();
  const base = `http://localhost:${port}`;
  const server = spawn(process.execPath, ["scripts/dev-server.mjs"], {
    cwd: ROOT, env: { ...process.env, MOCK_API: "1", APP_PIN: PIN, PORT: String(port) }, stdio: ["ignore", "pipe", "inherit"],
  });
  const problems = [];
  let browser;
  try {
    await new Promise((resolve, reject) => {
      server.stdout.once("data", resolve);
      server.once("exit", (code) => reject(new Error(`server exited with ${code}`)));
    });
    browser = await chromium.launch();

    for (const [label, viewport] of [["phone", { width: 390, height: 844 }], ["small-phone", { width: 320, height: 568 }]]) {
      const context = await browser.newContext({ viewport, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
      const page = await context.newPage();
      page.setDefaultTimeout(10000);
      page.on("pageerror", (e) => problems.push(`${label}: page error: ${e.message}`));
      page.on("console", (m) => { if (m.type() === "error") problems.push(`${label}: console error: ${m.text()}`); });

      const snap = async (name) => {
        const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        if (over > 0) problems.push(`${label}/${name}: page scrolls sideways by ${over}px`);
        await page.screenshot({ path: path.join(OUT, `${label}-${name}.png`) });
      };
      const expectText = async (selector, wanted) => {
        const text = await page.locator(selector).innerText();
        if (!text.includes(wanted)) problems.push(`${label}: ${selector} should contain "${wanted}", got "${text.replace(/\s+/g, " ").slice(0, 160)}"`);
      };

      await page.goto(base);
      await page.fill("#pin-input", PIN);
      await page.press("#pin-input", "Enter");
      await page.waitForSelector("#screen-home:not([hidden])");
      await snap("1-home");

      // Photo route: identify, confirm, compare. (Typing a name skips the confirm screen.)
      await page.setInputFiles("#photo-input", path.join(ROOT, "icons/icon-512.png"));
      await page.waitForSelector("#screen-confirm:not([hidden])");
      await expectText("#confirm-name", "Nurofen Zavance");
      await snap("2-confirm");

      await page.press("#confirm-query", "Enter");
      await page.waitForSelector("#screen-results:not([hidden])");
      // Canned data: Chemist Warehouse $14.99, Woolworths $12.50. Match, less 10% of the $2.49 gap = $12.25.
      await expectText("#verdict", "$12.25");
      await expectText("#verdict", "Woolworths");
      await snap("3-results");

      await page.click("#verdict button");
      await page.waitForSelector("#sheet:not([hidden])");
      await expectText("#sheet", "$12.50");
      await snap("4-counter");
      await page.click("#sheet-close");

      await page.click("#btn-add-list");
      await page.click("#btn-list");
      await page.waitForSelector("#screen-list:not([hidden])");
      await expectText("#list-totals", "$12.25");
      await page.reload();
      await page.click("#btn-list");
      await expectText("#list-h", "My list (1)"); // the list survives a reload
      await snap("5-list");

      await page.click("#btn-list-home");
      await page.fill("#text-input", "Nurofen Zavance 96");
      await page.press("#text-input", "Enter");
      await page.waitForSelector("#screen-results:not([hidden])");
      await expectText("#verdict", "$12.25");
      await context.close();
    }
  } catch (e) {
    problems.push(`stopped early: ${e.message}`);
  } finally {
    if (browser) await browser.close();
    server.kill();
  }
  console.log(`Screenshots: ${OUT}`);
  if (problems.length) { console.error(`FAIL\n- ${problems.join("\n- ")}`); process.exitCode = 1; }
  else console.log("PASS");
})();
