import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const requiredFiles = [
  "index.html",
  "styles.css",
  "app.js",
  "manifest.webmanifest",
  "service-worker.js",
  "icon.svg",
  "README.md",
];

const failures = [];

for (const file of requiredFiles) {
  try {
    if (statSync(join(root, file)).size === 0) failures.push(`${file} is empty`);
  } catch {
    failures.push(`${file} is missing`);
  }
}

const html = readFileSync(join(root, "index.html"), "utf8");
const js = readFileSync(join(root, "app.js"), "utf8");
const css = readFileSync(join(root, "styles.css"), "utf8");
const sw = readFileSync(join(root, "service-worker.js"), "utf8");

for (const phrase of [
  "People and households",
  "Supplies",
  "Task board",
  "Radio and message plan",
  "Hazards, routes, shelters, and water points",
  "Export JSON",
  "Import JSON",
]) {
  if (!html.includes(phrase)) failures.push(`Missing UI phrase: ${phrase}`);
}

for (const phrase of ["indexedDB.open", "saveWorkspace", "validateWorkspace", "serviceWorker"]) {
  if (!js.includes(phrase)) failures.push(`Missing app behavior: ${phrase}`);
}

for (const phrase of ["@media print", "@media (max-width: 680px)", ".map-note::before"]) {
  if (!css.includes(phrase)) failures.push(`Missing CSS behavior: ${phrase}`);
}

for (const asset of ["./index.html", "./styles.css", "./app.js"]) {
  if (!sw.includes(asset)) failures.push(`Missing cached asset: ${asset}`);
}

if (failures.length > 0) {
  console.error("Check failed:");
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}

console.log("OK - disaster mesh MVP files and offline behaviors are present.");

