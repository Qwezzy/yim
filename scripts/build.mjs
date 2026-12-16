import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const root = process.cwd();
const dist = path.resolve(root, process.env.OUT_DIR || "dist");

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

const JS_FILES = [
  "js/config.js",
  "js/logos.js",
  "js/main.js",
  "js/donate.js",
  "js/contact.js",
  "js/gallery.js"
];

const CONFIG_FILES = ["vercel.json", "staticwebapp.config.json"];

function copyRecursive(src, dest) {
  const stat = fs.statSync(src);
  if (stat.isDirectory()) {
    fs.mkdirSync(dest, { recursive: true });
    for (const entry of fs.readdirSync(src)) {
      if (entry === ".DS_Store" || entry === "Thumbs.db" || entry === "error_log") continue;
      copyRecursive(path.join(src, entry), path.join(dest, entry));
    }
  } else {
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest);
  }
}

function minifyCss(css) {
  return css
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\s+/g, " ")
    .replace(/\s*([{}:;,])\s*/g, "$1")
    .replace(/;}/g, "}")
    .trim();
}

fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist, { recursive: true });

const cssSrc = fs.readFileSync(path.join(root, "css/styles.css"), "utf8");
const cssMin = minifyCss(cssSrc);
fs.mkdirSync(path.join(dist, "css"), { recursive: true });
fs.writeFileSync(path.join(dist, "css/styles.css"), cssMin, "utf8");

const assetHashes = new Map();
const shortHash = (buf) => crypto.createHash("sha256").update(buf).digest("hex").slice(0, 8);
assetHashes.set("css/styles.css", shortHash(cssMin));

for (const file of [...JS_FILES, ...CONFIG_FILES]) {
  const src = path.join(root, file);
  if (!fs.existsSync(src)) {
    throw new Error(`Missing build input: ${file}`);
  }
  const dest = path.join(dist, file);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
  if (JS_FILES.includes(file)) {
    assetHashes.set(file, shortHash(fs.readFileSync(src)));
  }
}

for (const page of PAGES) {
  const src = path.join(root, page);
  if (!fs.existsSync(src)) {
    throw new Error(`Missing build input: ${page}`);
  }
  let html = fs.readFileSync(src, "utf8");
  for (const [assetPath, hash] of assetHashes.entries()) {
    html = html.replaceAll(`"${assetPath}"`, `"${assetPath}?v=${hash}"`);
  }
  fs.writeFileSync(path.join(dist, page), html, "utf8");
}

copyRecursive(path.join(root, "assets"), path.join(dist, "assets"));
copyRecursive(path.join(root, "php"), path.join(dist, "php"));

console.log(`Built YIM production site to ${dist}`);
