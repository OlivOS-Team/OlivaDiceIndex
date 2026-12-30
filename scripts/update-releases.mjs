#!/usr/bin/env node
/**
 * 拉取 OlivaDiceCore 最新 GitHub Releases 并写入 src/data/releases.json 快照。
 * 供页面在 GitHub API 不可用或尚未刷新时兜底。
 *
 * 用法：npm run update-releases
 */

import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { OLIVADICE_REPO, deriveSnapshot, validateSnapshot } from "../src/lib/releases.js";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const TARGET = `${ROOT}src/data/releases.json`;

const headers = { Accept: "application/vnd.github+json" };
if (process.env.GITHUB_TOKEN) {
  headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
}

const response = await fetch(
  `https://api.github.com/repos/${OLIVADICE_REPO}/releases?per_page=30`,
  { headers }
);
if (!response.ok) {
  console.error(`GitHub API HTTP ${response.status}`);
  process.exit(1);
}
const releases = await response.json();
if (!Array.isArray(releases)) {
  console.error("GitHub API 返回了无法识别的数据");
  process.exit(1);
}

const snapshot = validateSnapshot(
  deriveSnapshot({ olivadiceReleases: releases, generatedAt: new Date().toISOString() })
);
if (!snapshot || !snapshot.products.olivadice) {
  console.error("未能从 GitHub Releases 解析出发行版");
  process.exit(1);
}

writeFileSync(TARGET, `${JSON.stringify(snapshot, null, 2)}\n`, "utf8");
console.log(`releases: ${OLIVADICE_REPO} -> src/data/releases.json`);
