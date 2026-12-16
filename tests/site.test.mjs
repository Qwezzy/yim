import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";

const require = createRequire(import.meta.url);
const root = process.cwd();

const PAGES = [
  "index.html",
  "about.html",
  "programmes.html",
  "impact.html",
  "gallery.html",
  "team.html",
  "events.html",
  "donate.html",
  "contact.html",
  "404.html"
];

test("all 2026 site pages exist with valid head metadata and no legacy template remnants", () => {
  for (const page of PAGES) {
    const html = fs.readFileSync(path.join(root, page), "utf8");
    assert.match(html, /<title>[^<]+<\/title>/, `${page} missing <title>`);
    assert.match(html, /<meta name="description" content="[^"]+"/, `${page} missing meta description`);
    assert.match(html, /<link rel="icon" href="assets\/logo\.svg"/, `${page} missing SVG favicon`);
    assert.match(html, /href="css\/styles\.css"/, `${page} missing styles.css`);
    assert.match(html, /src="js\/logos\.js"/, `${page} missing logos.js`);
    assert.match(html, /src="js\/main\.js"/, `${page} missing main.js`);
    assert.doesNotMatch(html, /https:\/\/www\.yim\.org\.za\/images\//, `${page} still references remote yim.org.za images`);
    assert.doesNotMatch(html, /NGOO|ngoocharity/i, `${page} contains NGOO template text`);
  }
});

test("all local asset references in HTML resolve to existing files", () => {
  const attrPattern = /\b(?:src|href)="([^"]+)"/g;
  for (const page of PAGES) {
    const html = fs.readFileSync(path.join(root, page), "utf8");
    let match;
    while ((match = attrPattern.exec(html)) !== null) {
      const target = match[1].split("?")[0].split("#")[0];
      if (!target || /^(https?:|mailto:|tel:|data:)/.test(target)) continue;
      if (target === "php/form-process.php") continue;
      const fullPath = path.join(root, target);
      assert.ok(fs.existsSync(fullPath), `${page} references missing file: ${target}`);
    }
  }
});

test("brand logo SVGs exist and js/logos.js embeds data URIs", () => {
  for (const file of ["assets/logo.svg", "assets/logo-light.svg", "assets/logo-dark.svg"]) {
    const content = fs.readFileSync(path.join(root, file), "utf8");
    assert.match(content, /<svg[^>]+xmlns="http:\/\/www\.w3\.org\/2000\/svg"/, `${file} invalid SVG`);
  }
  const logosJs = fs.readFileSync(path.join(root, "js/logos.js"), "utf8");
  assert.match(logosJs, /data:image\/svg\+xml;charset=utf-8,/, "js/logos.js should embed SVG data URIs");
});

test("PayFast payload builder handles once-off and monthly recurring donations", () => {
  const { buildPayFastFields } = require(path.join(root, "js/donate.js"));
  const pfConfig = { merchantId: "10000100", merchantKey: "46f0cd694581a", notifyUrl: "https://yim.org.za/php/payfast-itn.php" };
  const fixedDate = new Date("2026-12-16T10:00:00Z");

  const once = buildPayFastFields({
    pfConfig,
    name: "Thabo Mokoena",
    email: "thabo@example.org",
    freq: "once",
    cause: "Health",
    amount: 350,
    origin: "https://yim.org.za/",
    now: fixedDate
  });
  assert.equal(once.amount, "350.00");
  assert.equal(once.name_first, "Thabo");
  assert.equal(once.name_last, "Mokoena");
  assert.equal(once.return_url, "https://yim.org.za/donate.html?status=thanks");
  assert.equal(once.notify_url, "https://yim.org.za/php/payfast-itn.php");
  assert.equal(once.subscription_type, undefined);

  const monthly = buildPayFastFields({
    pfConfig,
    name: "Nomsa",
    email: "nomsa@example.org",
    freq: "monthly",
    cause: "Education / after school",
    amount: 150,
    origin: "https://yim.org.za",
    now: fixedDate
  });
  assert.equal(monthly.name_last, "Donor");
  assert.equal(monthly.subscription_type, "1");
  assert.equal(monthly.billing_date, "2026-12-16");
  assert.equal(monthly.recurring_amount, "150.00");
  assert.equal(monthly.frequency, "3");
  assert.equal(monthly.cycles, "0");
});

test("hosting config files parse as valid JSON", () => {
  const vercel = JSON.parse(fs.readFileSync(path.join(root, "vercel.json"), "utf8"));
  assert.equal(vercel.cleanUrls, false);
  const swa = JSON.parse(fs.readFileSync(path.join(root, "staticwebapp.config.json"), "utf8"));
  assert.equal(swa.responseOverrides["404"].rewrite, "/404.html");
});

test("PHP endpoints pass syntax check", () => {
  for (const phpFile of ["php/form-process.php", "php/payfast-itn.php"]) {
    const out = execFileSync("php", ["-l", path.join(root, phpFile)], { encoding: "utf8" });
    assert.match(out, /No syntax errors detected/);
  }
});
