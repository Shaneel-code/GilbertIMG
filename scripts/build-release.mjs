import {
  copyFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "dist");
const mduiDir = path.join(root, "node_modules", "mdui");
const MDUI_VERSION = "2.1.5";
const MDUI_FILES = ["mdui.css", "mdui.global.js", "LICENSE"];
const COPY_ENTRIES = [
  "index.html",
  "404.html",
  "favicon.ico",
  "favicon.png",
  "LICENSE",
  "README.md",
  "README.en.md",
  "README.zh-TW.md"
];

function fail(message) {
  console.error(`build-release: ${message}`);
  process.exit(1);
}

if (!existsSync(mduiDir)) {
  fail("未找到 node_modules/mdui，请先运行 npm ci");
}

const mduiPackage = JSON.parse(readFileSync(path.join(mduiDir, "package.json"), "utf8"));
if (mduiPackage.version !== MDUI_VERSION) {
  fail(`MDUI 版本不匹配：期望 ${MDUI_VERSION}，实际 ${mduiPackage.version}`);
}

rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });

for (const entry of COPY_ENTRIES) {
  const source = path.join(root, entry);
  if (!existsSync(source)) {
    fail(`缺少文件：${entry}`);
  }
  copyFileSync(source, path.join(dist, entry));
}

cpSync(path.join(root, "src"), path.join(dist, "src"), { recursive: true });

const vendorDir = path.join(dist, "vendor", "mdui");
mkdirSync(vendorDir, { recursive: true });
for (const file of MDUI_FILES) {
  const source = path.join(mduiDir, file);
  if (!existsSync(source)) {
    fail(`MDUI 缺少文件：${file}`);
  }
  copyFileSync(source, path.join(vendorDir, file));
}

const replacements = [
  [
    "https://fastly.jsdelivr.net/npm/mdui@2.1.5/mdui.css",
    "vendor/mdui/mdui.css"
  ],
  [
    "https://fastly.jsdelivr.net/npm/mdui@2.1.5/mdui.global.js",
    "vendor/mdui/mdui.global.js"
  ]
];

for (const page of ["index.html", "404.html"]) {
  const pagePath = path.join(dist, page);
  let content = readFileSync(pagePath, "utf8");
  for (const [from, to] of replacements) {
    if (!content.includes(from)) {
      fail(`${page} 中未找到待替换的 MDUI 地址：${from}`);
    }
    content = content.split(from).join(to);
  }
  if (content.includes("fastly.jsdelivr.net/npm/mdui@")) {
    fail(`${page} 仍包含 MDUI CDN 地址`);
  }
  writeFileSync(pagePath, content);
}

writeFileSync(
  path.join(dist, "build-info.json"),
  `${JSON.stringify({ name: "GilbertIMG", mdui: mduiPackage.version }, null, 2)}\n`
);

console.log(`build-release: dist ready (MDUI ${mduiPackage.version})`);
