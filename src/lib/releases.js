/**
 * OlivaDice 发行版数据模型。
 *
 * 版本信息以 GitHub Releases 为准（实时查询失败时回退到构建时写入的
 * src/data/releases.json 快照）。每个产品维护一张「下载目标」表，用来把
 * release 资产名映射到用户可理解的平台/架构标签。
 *
 * 下载地址都会经过 mirrors.js 的线路解析（自动测速 / 手动线路 / 直连）。
 */

import { resolveRoute, routeSelectionFromContext, routeSelectionOrder } from "./mirrors.js";

export const OLIVADICE_REPO = "OlivOS-Team/OlivaDiceCore";

const GROUP_ORDER = ["windows", "linux"];

const GROUP_LABELS = {
  windows: "Windows",
  linux: "Linux",
};

/** 把 release tag（如 v1.1.0 / 3.5.38）规范成版本号文本。 */
export function versionFromTag(tag) {
  const text = String(tag || "").trim();
  return text.startsWith("v") || text.startsWith("V") ? text.slice(1) : text;
}

export function parseVersion(text) {
  const match = /^v?(\d+)\.(\d+)\.(\d+)(?:-(.+))?$/.exec(String(text || "").trim());
  if (!match) return null;
  return {
    major: Number(match[1]),
    minor: Number(match[2]),
    patch: Number(match[3]),
    prerelease: match[4] || "",
  };
}

function comparePrerelease(a, b) {
  if (!a && !b) return 0;
  if (!a) return 1;
  if (!b) return -1;
  const as = a.split(".").map((part) => (/^\d+$/.test(part) ? Number(part) : part));
  const bs = b.split(".").map((part) => (/^\d+$/.test(part) ? Number(part) : part));
  const length = Math.max(as.length, bs.length);
  for (let index = 0; index < length; index += 1) {
    const x = as[index];
    const y = bs[index];
    if (x === undefined) return -1;
    if (y === undefined) return 1;
    if (x === y) continue;
    if (typeof x === "number" && typeof y === "number") return x < y ? -1 : 1;
    return String(x) < String(y) ? -1 : 1;
  }
  return 0;
}

/** 语义化版本比较：a < b 返回 -1，相等 0，a > b 返回 1。无法解析时返回 0。 */
export function compareVersions(a, b) {
  const va = parseVersion(a);
  const vb = parseVersion(b);
  if (!va || !vb) return 0;
  if (va.major !== vb.major) return va.major < vb.major ? -1 : 1;
  if (va.minor !== vb.minor) return va.minor < vb.minor ? -1 : 1;
  if (va.patch !== vb.patch) return va.patch < vb.patch ? -1 : 1;
  return comparePrerelease(va.prerelease, vb.prerelease);
}

export const PRODUCTS = {
  olivadice: {
    id: "olivadice",
    repo: OLIVADICE_REPO,
    name: "OlivaDice 懒人包",
    badge: "OlivOS + OlivaDice",
    tagline: "含 OlivOS 的一体化整合包",
    description: "解压即用，已整合 OlivOS 与 OlivaDice 青果核心及常用配置，适合快速开团。",
    releaseUrl: `https://github.com/${OLIVADICE_REPO}/releases`,
    channels: ["stable"],
    defaultChannel: "stable",
    fallbackTargetId: "win-x64",
    targets: [
      {
        id: "win-x64",
        os: "windows",
        group: "windows",
        arch: "x64",
        variant: "default",
        label: "Windows x64",
        detail: "包含 OlivOS",
        recommended: true,
        names: () => ["OlivaDice-OlivOS-Win.zip"],
      },
      {
        id: "linux-x64",
        os: "linux",
        group: "linux",
        arch: "x64",
        variant: "default",
        label: "Linux x64",
        detail: "包含 OlivOS",
        recommended: true,
        names: () => ["OlivaDice-OlivOS-Linux.zip"],
      },
    ],
  },

};

function assetSha256(asset) {
  if (!asset) return "";
  if (typeof asset.sha256 === "string" && /^[0-9a-f]{64}$/i.test(asset.sha256.trim())) {
    return asset.sha256.trim().toLowerCase();
  }
  if (typeof asset.digest === "string" && asset.digest.toLowerCase().startsWith("sha256:")) {
    const value = asset.digest.slice(7).trim().toLowerCase();
    if (/^[0-9a-f]{64}$/.test(value)) return value;
  }
  return "";
}

/** 把 GitHub Releases API 的单个 release 对象精简成快照格式。 */
export function summarizeRelease(raw) {
  if (!raw || typeof raw.tag_name !== "string") return null;
  const assets = [];
  for (const asset of Array.isArray(raw.assets) ? raw.assets : []) {
    if (!asset || typeof asset.name !== "string" || typeof asset.browser_download_url !== "string") {
      continue;
    }
    if (asset.name.endsWith(".sha256")) continue;
    assets.push({
      name: asset.name,
      size: Number.isFinite(asset.size) ? asset.size : 0,
      url: asset.browser_download_url,
      sha256: assetSha256(asset),
    });
  }
  return {
    tag: raw.tag_name,
    name: typeof raw.name === "string" && raw.name ? raw.name : raw.tag_name,
    version: versionFromTag(raw.tag_name),
    published_at: typeof raw.published_at === "string" ? raw.published_at : "",
    html_url: typeof raw.html_url === "string" ? raw.html_url : "",
    prerelease: Boolean(raw.prerelease),
    assets,
  };
}

/**
 * 从 GitHub Releases 列表（按 API 默认的创建时间倒序）派生快照：
 * 取最新的非预发布版本作为 stable。
 */
export function deriveProductSnapshot(productId, rawReleases) {
  const product = PRODUCTS[productId];
  const list = (Array.isArray(rawReleases) ? rawReleases : [])
    .filter((item) => item && !item.draft && typeof item.tag_name === "string")
    .map(summarizeRelease)
    .filter(Boolean);
  const channels = {};
  const stable = list.find((item) => !item.prerelease);
  if (stable) channels.stable = stable;
  return { repo: product.repo, channels };
}

export function deriveSnapshot({ olivadiceReleases, generatedAt }) {
  return {
    schema_version: 1,
    generated_at: generatedAt || new Date().toISOString(),
    products: {
      olivadice: deriveProductSnapshot("olivadice", olivadiceReleases),
    },
  };
}

/** 校验快照结构（内置兜底数据与运行时刷新结果都要过这一关）。 */
export function validateSnapshot(raw) {
  if (!raw || typeof raw !== "object" || raw.schema_version !== 1) return null;
  const products = raw.products;
  if (!products || typeof products !== "object") return null;
  const out = {
    schema_version: 1,
    generated_at: typeof raw.generated_at === "string" ? raw.generated_at : "",
    products: {},
  };
  for (const productId of Object.keys(PRODUCTS)) {
    const source = products[productId];
    if (!source || typeof source !== "object" || !source.channels) continue;
    const channels = {};
    for (const channel of PRODUCTS[productId].channels) {
      const release = source.channels[channel];
      if (!release || typeof release.tag !== "string") continue;
      channels[channel] = {
        tag: release.tag,
        name: typeof release.name === "string" ? release.name : release.tag,
        version: typeof release.version === "string" ? release.version : versionFromTag(release.tag),
        published_at: typeof release.published_at === "string" ? release.published_at : "",
        html_url: typeof release.html_url === "string" ? release.html_url : "",
        prerelease: Boolean(release.prerelease),
        assets: (Array.isArray(release.assets) ? release.assets : [])
          .filter(
            (asset) =>
              asset &&
              typeof asset.name === "string" &&
              typeof asset.url === "string" &&
              asset.url.startsWith("https://")
          )
          .map((asset) => ({
            name: asset.name,
            size: Number.isFinite(asset.size) ? asset.size : 0,
            url: asset.url,
            sha256: typeof asset.sha256 === "string" ? asset.sha256 : "",
          })),
      };
    }
    if (Object.keys(channels).length) {
      out.products[productId] = { repo: source.repo || PRODUCTS[productId].repo, channels };
    }
  }
  return out;
}

export function getRelease(snapshot, productId, channel) {
  const product = snapshot && snapshot.products ? snapshot.products[productId] : null;
  if (!product || !product.channels) return null;
  return product.channels[channel] || null;
}

/**
 * 把某个 release 的资产解析为产品所有可用下载目标。
 * 返回数组元素形如 { ...target, asset: { name, size, url, sha256 } }，
 * 未找到对应资产的 target 会被过滤掉。
 */
export function resolveReleaseTargets(productId, release) {
  const product = PRODUCTS[productId];
  if (!product || !release || !Array.isArray(release.assets)) return [];
  const assetByName = new Map(release.assets.map((asset) => [asset.name, asset]));
  const version = release.version || versionFromTag(release.tag);
  const resolved = [];
  for (const target of product.targets) {
    const candidates = target.names(version);
    let asset = null;
    for (const name of candidates) {
      if (assetByName.has(name)) {
        asset = assetByName.get(name);
        break;
      }
    }
    if (!asset) continue;
    resolved.push({
      ...target,
      asset: {
        name: asset.name,
        size: asset.size,
        url: asset.url,
        sha256: asset.sha256 || "",
      },
    });
  }
  return resolved;
}

/**
 * 根据当前平台选出默认推荐的下载目标。
 * @returns {{ target: object|null, isFallback: boolean }}
 */
export function pickPrimaryTarget(productId, resolvedTargets, platform = {}) {
  const product = PRODUCTS[productId];
  if (!product || !resolvedTargets.length) return { target: null, isFallback: true };
  const os = platform.os || "unknown";
  const byId = (id) => resolvedTargets.find((target) => target.id === id) || null;

  const preferredId = { windows: "win-x64", linux: "linux-x64" }[os];
  if (preferredId) {
    const found = byId(preferredId);
    if (found) return { target: found, isFallback: false };
    const sameOs = resolvedTargets.find((target) => target.os === os);
    if (sameOs) return { target: sameOs, isFallback: true };
  }
  const fallback = byId(product.fallbackTargetId) || resolvedTargets[0];
  return { target: fallback, isFallback: true };
}

/** 把可用目标按展示分组整理，供「全部平台」列表渲染。 */
export function groupTargets(resolvedTargets) {
  const groups = new Map();
  for (const target of resolvedTargets) {
    if (!groups.has(target.group)) groups.set(target.group, []);
    groups.get(target.group).push(target);
  }
  return GROUP_ORDER.filter((group) => groups.has(group)).map((group) => ({
    id: group,
    label: GROUP_LABELS[group] || group,
    targets: groups.get(group),
  }));
}

/**
 * 查询 OlivaDiceCore 的最新发行版。所有请求都受下载线路控制
 * （api.github.com 也会被前缀式代理站改写），失败时由调用方回退到内置快照。
 */
export async function fetchLatestReleases(context = {}) {
  const {
    mirrors = [],
    probes = {},
    selection,
    proxyEnabled,
    mirrorId,
    fetchImpl = fetch,
    timeoutMs = 8000,
  } = context;
  const baseSelection = routeSelectionFromContext({ selection, proxyEnabled, mirrorId });
  const selections = routeSelectionOrder(mirrors, baseSelection, probes);
  const headers = { Accept: "application/vnd.github+json" };
  const load = async (url) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetchImpl(url, { headers, signal: controller.signal });
      if (!response.ok) {
        const error = new Error(`GitHub API HTTP ${response.status}`);
        error.status = response.status;
        throw error;
      }
      return await response.json();
    } finally {
      clearTimeout(timer);
    }
  };
  let lastError = null;
  for (const routeSelection of selections) {
    const route = (path) =>
      resolveRoute(`https://api.github.com${path}`, { mirrors, selection: routeSelection }).url;
    try {
      const olivadiceReleases = await load(
        route(`/repos/${OLIVADICE_REPO}/releases?per_page=30`)
      );
      if (!Array.isArray(olivadiceReleases)) {
        throw new Error("GitHub API 返回了无法识别的数据");
      }
      const snapshot = deriveSnapshot({
        olivadiceReleases,
        generatedAt: new Date().toISOString(),
      });
      const validated = validateSnapshot(snapshot);
      if (!validated || !getRelease(validated, "olivadice", "stable")) {
        throw new Error("未能从 GitHub Releases 解析出发行版");
      }
      return validated;
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError || new Error("无法连接 GitHub API");
}

export function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return "";
  const units = ["B", "KB", "MB", "GB"];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  const digits = unit === 0 ? 0 : value >= 100 ? 0 : 1;
  return `${value.toFixed(digits)} ${units[unit]}`;
}

export function formatDate(iso) {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function formatDateTime(iso) {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${formatDate(iso)} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
