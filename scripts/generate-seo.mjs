#!/usr/bin/env node
/**
 * 构建后生成 SEO 文件（npm run build 的 postbuild 自动执行）：
 * - 始终确保 dist/robots.txt 存在；
 * - 按站点主域名（默认 https://dice.trpgwiki.com，可用 SITE_URL 环境变量或 .env* 覆盖）
 *   生成带绝对地址的 dist/sitemap.xml，并在 robots.txt 中加入 Sitemap 行；
 * - 可通过 SITE_URL="" 显式留空来跳过 sitemap。
 *
 * 用法示例：SITE_URL=https://example.com npm run build
 */

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const DIST = `${ROOT}dist`;

const DEFAULT_SITE_URL = "https://dice.trpgwiki.com";

function readSiteUrl() {
  if (Object.prototype.hasOwnProperty.call(process.env, "SITE_URL")) {
    return String(process.env.SITE_URL).trim();
  }
  for (const name of [".env.local", ".env.production", ".env"]) {
    const file = `${ROOT}${name}`;
    if (!existsSync(file)) continue;
    const match = /^\s*SITE_URL\s*=\s*(.*?)\s*$/m.exec(readFileSync(file, "utf8"));
    if (match) return match[1].replace(/^["']|["']$/g, "");
  }
  return DEFAULT_SITE_URL;
}

function escapeXml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

const siteUrl = readSiteUrl().trim().replace(/\/+$/, "");
const validSiteUrl = /^https?:\/\//i.test(siteUrl);

if (!existsSync(DIST)) {
  console.error("dist/ 不存在，请先运行 vite build");
  process.exit(1);
}

const robotsLines = ["User-agent: *", "Allow: /"];

if (validSiteUrl) {
  const loc = `${siteUrl}/`;
  const today = new Date().toISOString().slice(0, 10);
  const images = [
    "screenshots/feature-1.png",
    "screenshots/feature-2.png",
    "screenshots/feature-3.png",
    "screenshots/feature-4.png",
    "screenshots/feature-5.png",
    "screenshots/feature-6.png",
    "logo.png",
  ];
  const imageXml = images
    .map(
      (path) =>
        `    <image:image>\n      <image:loc>${escapeXml(`${siteUrl}/${path}`)}</image:loc>\n    </image:image>`
    )
    .join("\n");
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
  <url>
    <loc>${escapeXml(loc)}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
${imageXml}
  </url>
</urlset>
`;
  writeFileSync(`${DIST}/sitemap.xml`, sitemap, "utf8");
  robotsLines.push("", `Host: ${siteUrl}`, `Sitemap: ${siteUrl}/sitemap.xml`);
  console.log(`seo: sitemap.xml -> ${loc}`);
} else {
  console.log("seo: SITE_URL 为空，跳过 sitemap.xml");
}

writeFileSync(`${DIST}/robots.txt`, `${robotsLines.join("\n")}\n`, "utf8");
