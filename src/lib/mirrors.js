/**
 * GitHub 代理站（下载加速镜像）的解析、URL 改写与测速选路。
 *
 * 数据定义与 OlivOS 插件市场（OlivOSPluginHub/config/mirrors.json）以及
 * OlivOS 托盘内置的 builtinProxyStations 保持同源，构建时由 vite.config.js
 * 注入为 __OLIVADICE_INDEX_MIRRORS__。
 *
 * 线路模式参考插件市场：
 * - selection = "auto"（默认）：后台静默测速全部代理站（耗时 / 速度 / SHA-256 校验），
 *   自动选择最快的健康线路；全部不可用时回退 GitHub 直连；
 * - selection = "direct"：始终直连 GitHub；
 * - selection = "<mirrorId>"：手动指定某个代理站。
 */

const MIRROR_TYPES = new Set(["direct", "prefix", "template"]);
const CORS_HINTS = new Set(["supported", "blocked", "raw_only", "unknown"]);
const MIRROR_ID_RE = /^[a-z0-9][a-z0-9-]{0,63}$/;
const SHA256_RE = /^[0-9a-f]{64}$/;

/** 与插件市场一致的 RTT 优先级带宽：带宽内按 priority 选，超出才按 RTT 严格排序。 */
export const RTT_PRIORITY_BAND_MS = 80;

// 插件市场的 mirrors.json 只声明了 github.com / raw.githubusercontent.com；
// 而前缀式代理站（GH-Proxy 系）同样可以转发 api.github.com（已实测返回
// Access-Control-Allow-Origin: *），版本查询走代理站时依赖这条放行规则。
const API_HOST = "api.github.com";

function isPlainObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function clampInt(value, min, max, fallback) {
  return Number.isInteger(value) && value >= min && value <= max ? value : fallback;
}

export function isHttpsUrlText(value) {
  if (typeof value !== "string" || !value.trim()) return false;
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:";
  } catch (_error) {
    return false;
  }
}

export function hostnameOf(url) {
  try {
    return new URL(url).hostname.toLowerCase();
  } catch (_error) {
    return "";
  }
}

function normalizeMirrorEntry(raw, seenIds) {
  if (!isPlainObject(raw)) return null;
  const id = typeof raw.id === "string" ? raw.id.trim() : "";
  if (!MIRROR_ID_RE.test(id) || seenIds.has(id)) return null;
  const name = typeof raw.name === "string" ? raw.name.trim() : "";
  if (!name) return null;
  const type = typeof raw.type === "string" ? raw.type : "";
  if (!MIRROR_TYPES.has(type)) return null;
  let baseUrl = "";
  let template = "";
  if (type === "prefix") {
    if (!isHttpsUrlText(raw.base_url)) return null;
    baseUrl = raw.base_url.trim();
  } else if (type === "template") {
    if (!isHttpsUrlText(raw.template)) return null;
    template = raw.template.trim();
    if (!template.includes("{url}") && !template.includes("{url_encoded}")) return null;
  }
  const appliesTo = Array.isArray(raw.applies_to)
    ? raw.applies_to
        .filter((item) => typeof item === "string" && item.trim())
        .map((item) => item.trim().toLowerCase())
    : [];
  if (!appliesTo.length) return null;
  const corsHint = CORS_HINTS.has(raw.cors_hint) ? raw.cors_hint : "unknown";
  const region = typeof raw.region === "string" && raw.region.trim() ? raw.region.trim() : "global";
  const rawPriority = raw.priority;
  const priority =
    Number.isInteger(rawPriority) && rawPriority >= 0 && rawPriority <= 1000 ? rawPriority : 100;
  const enabled = typeof raw.enabled === "boolean" ? raw.enabled : true;
  const note = typeof raw.note === "string" ? raw.note : "";
  seenIds.add(id);
  return {
    id,
    name,
    type,
    base_url: baseUrl,
    template,
    applies_to: appliesTo,
    cors_hint: corsHint,
    region,
    priority,
    enabled,
    note,
  };
}

/** 测速配置（与插件市场同源）；缺失或非法时返回 null（不参与静默测速）。 */
function normalizeProbeConfig(raw) {
  if (!isPlainObject(raw)) return null;
  const rawTarget = isHttpsUrlText(raw.github_raw_target) ? raw.github_raw_target.trim() : "";
  const releaseTarget = isHttpsUrlText(raw.github_release_target)
    ? raw.github_release_target.trim()
    : "";
  if (!rawTarget && !releaseTarget) return null;
  const expected = typeof raw.expected_sha256 === "string" ? raw.expected_sha256.toLowerCase() : "";
  if (!SHA256_RE.test(expected)) return null;
  const maxBytes = clampInt(raw.max_bytes, 64, 65536, null);
  const timeoutMs = clampInt(raw.timeout_ms, 500, 30000, null);
  if (maxBytes === null || timeoutMs === null) return null;
  return {
    github_raw_target: rawTarget,
    github_release_target: releaseTarget,
    expected_sha256: expected,
    max_bytes: maxBytes,
    timeout_ms: timeoutMs,
  };
}

export function normalizeMirrorsConfig(raw) {
  if (!isPlainObject(raw) || raw.schema_version !== 1 || !Array.isArray(raw.mirrors)) return null;
  const seenIds = new Set();
  const mirrors = [];
  for (const item of raw.mirrors) {
    const normalized = normalizeMirrorEntry(item, seenIds);
    if (normalized) mirrors.push(normalized);
  }
  if (!mirrors.length) return null;
  return {
    schema_version: 1,
    updated_at: typeof raw.updated_at === "string" ? raw.updated_at : "",
    probe: normalizeProbeConfig(raw.probe),
    mirrors,
  };
}

export function getDefaultMirrorsConfig() {
  if (typeof __OLIVADICE_INDEX_MIRRORS__ === "undefined") return null;
  return normalizeMirrorsConfig(__OLIVADICE_INDEX_MIRRORS__);
}

/**
 * 代理站是否应当改写该目标地址。
 * 直连条目永不改写；否则按 applies_to 匹配主机名，并额外放行 api.github.com
 * 给前缀式代理站（用于版本查询）。
 */
export function mirrorAppliesTo(mirror, originUrl) {
  if (!mirror || mirror.type === "direct") return false;
  if (!isHttpsUrlText(originUrl)) return false;
  const host = hostnameOf(originUrl);
  if (!host) return false;
  if (mirror.applies_to.includes(host)) return true;
  return host === API_HOST && mirror.type === "prefix";
}

/** 按插件市场 / 托盘相同的语义，把 GitHub 原始地址改写为经代理站的地址。 */
export function rewriteMirrorUrl(originUrl, mirror) {
  if (!mirror || mirror.type === "direct") return originUrl;
  if (!mirrorAppliesTo(mirror, originUrl)) return originUrl;
  if (mirror.type === "prefix") {
    const base = String(mirror.base_url || "");
    if (!isHttpsUrlText(base)) return originUrl;
    const rewritten = `${base.endsWith("/") ? base : `${base}/`}${originUrl}`;
    return isHttpsUrlText(rewritten) ? rewritten : originUrl;
  }
  if (mirror.type === "template") {
    const rewritten = String(mirror.template || "")
      .replaceAll("{url_encoded}", encodeURIComponent(originUrl))
      .replaceAll("{url}", originUrl);
    return isHttpsUrlText(rewritten) ? rewritten : originUrl;
  }
  return originUrl;
}

export function findMirror(mirrors, id) {
  if (!Array.isArray(mirrors) || typeof id !== "string") return null;
  return mirrors.find((mirror) => mirror && mirror.id === id) || null;
}

/** 可供选择的代理站（不含直连条目），按 priority 升序。 */
export function listProxyStations(mirrors) {
  return (Array.isArray(mirrors) ? mirrors : [])
    .filter((mirror) => mirror && mirror.enabled !== false && mirror.type !== "direct")
    .sort((a, b) => (a.priority ?? 100) - (b.priority ?? 100) || String(a.id).localeCompare(String(b.id)));
}

/* =====================================================================
   测速与自动选路（与插件市场同一套规则）
   ===================================================================== */

/** 测速目标地址：优先 raw 资源，其次 Release 资源。 */
export function mirrorProbeTarget(doc) {
  if (!doc || !doc.probe) return "";
  return doc.probe.github_raw_target || doc.probe.github_release_target || "";
}

function probeRtt(probe) {
  return probe && probe.ok && typeof probe.rtt_ms === "number" && probe.rtt_ms >= 0
    ? probe.rtt_ms
    : null;
}

/**
 * 按 RTT 排序代理站：RTT 相差不超过 RTT_PRIORITY_BAND_MS 的视为同一档，
 * 同档内按 priority 升序（避免纯 RTT 抖动导致线路来回跳）；无 RTT 的按 priority 排在后面。
 */
export function sortMirrorsByRtt(mirrors, probeMap = {}) {
  const withRtt = [];
  const withoutRtt = [];
  for (const mirror of Array.isArray(mirrors) ? mirrors : []) {
    const rtt = probeRtt(probeMap && probeMap[mirror.id]);
    if (rtt !== null) withRtt.push([rtt, mirror]);
    else withoutRtt.push(mirror);
  }
  withRtt.sort(
    (a, b) =>
      a[0] - b[0] ||
      (a[1].priority ?? 100) - (b[1].priority ?? 100) ||
      String(a[1].id).localeCompare(String(b[1].id))
  );
  const ordered = [];
  let band = [];
  let anchor = null;
  const flush = () => {
    if (!band.length) return;
    band.sort(
      (a, b) =>
        (a[1].priority ?? 100) - (b[1].priority ?? 100) ||
        a[0] - b[0] ||
        String(a[1].id).localeCompare(String(b[1].id))
    );
    for (const pair of band) ordered.push(pair[1]);
    band = [];
  };
  for (const pair of withRtt) {
    if (anchor === null || pair[0] - anchor <= RTT_PRIORITY_BAND_MS) {
      if (anchor === null) anchor = pair[0];
      band.push(pair);
    } else {
      flush();
      band.push(pair);
      anchor = pair[0];
    }
  }
  flush();
  withoutRtt.sort(
    (a, b) =>
      (a.priority ?? 100) - (b.priority ?? 100) || String(a.id).localeCompare(String(b.id))
  );
  return [...ordered, ...withoutRtt];
}

/** 有测速结果时：健康 → 未测速 → 失败；无结果时按 priority。 */
export function orderMirrorsByProbeHealth(mirrors, probeMap = {}) {
  const list = Array.isArray(mirrors) ? mirrors.filter(Boolean) : [];
  if (!probeMap || Object.keys(probeMap).length === 0) {
    return sortMirrorsByRtt(list, {});
  }
  const healthy = list.filter((mirror) => probeMap[mirror.id] && probeMap[mirror.id].ok === true);
  const unprobed = list.filter((mirror) => !probeMap[mirror.id]);
  const failed = list.filter((mirror) => probeMap[mirror.id] && probeMap[mirror.id].ok !== true);
  return [
    ...sortMirrorsByRtt(healthy, probeMap),
    ...sortMirrorsByRtt(unprobed, {}),
    ...sortMirrorsByRtt(failed, {}),
  ];
}

/**
 * 自动选路：在启用的代理站中选最优的一条。
 * - 尚未测速：按 priority 取第一条（先保证可用，等静默测速完成后重选）；
 * - 已有测速结果：只在通过的线路里按 RTT / priority 选，全部失败返回 null（回退直连）。
 */
export function resolveAutoMirror(mirrors, probeMap = {}) {
  const stations = listProxyStations(mirrors);
  if (!stations.length) return null;
  const hasProbes = probeMap && Object.keys(probeMap).length > 0;
  if (hasProbes) {
    const healthy = stations.filter(
      (mirror) => probeMap[mirror.id] && probeMap[mirror.id].ok === true
    );
    if (!healthy.length) return null;
    return sortMirrorsByRtt(healthy, probeMap)[0] || null;
  }
  return sortMirrorsByRtt(stations, {})[0] || null;
}

/** 某条线路选择（auto / direct / mirror id）当前应使用的代理站；直连返回 null。 */
export function resolveSelectedMirror(selection, mirrors, probeMap = {}) {
  if (selection === "auto") return resolveAutoMirror(mirrors, probeMap);
  if (!selection || selection === "direct") return null;
  const mirror = findMirror(mirrors, selection);
  if (!mirror || mirror.enabled === false || mirror.type === "direct") return null;
  return mirror;
}

/** 兼容旧的 { proxyEnabled, mirrorId } 与新的 { selection } 上下文。 */
export function routeSelectionFromContext(context = {}) {
  if (typeof context.selection === "string" && context.selection) return context.selection;
  if (typeof context.proxyEnabled === "boolean") {
    return context.proxyEnabled ? context.mirrorId || "auto" : "direct";
  }
  return "auto";
}

/**
 * 解析某个 GitHub 地址最终应使用的下载地址。
 *
 * - selection="auto"：按测速结果自动选最快健康代理站；全部不可用 → 直连；
 * - selection="direct"：直连；
 * - selection="<mirrorId>"：经该代理站改写；缺失/停用/不适用时回退直连。
 * 兼容旧调用：context.proxyEnabled=false → 直连；true → 使用 context.mirrorId。
 */
export function resolveRoute(originUrl, context = {}) {
  const { mirrors = [], probes = {} } = context || {};
  const selection = routeSelectionFromContext(context);
  if (!isHttpsUrlText(originUrl)) {
    return { url: originUrl, via: "direct", mirror: null, originUrl, strategy: "origin" };
  }
  const strategy = selection === "auto" ? "auto" : selection === "direct" ? "direct" : "manual";
  const mirror = resolveSelectedMirror(selection, mirrors, probes);
  if (!mirror) {
    return { url: originUrl, via: "direct", mirror: null, originUrl, strategy };
  }
  const url = rewriteMirrorUrl(originUrl, mirror);
  if (url === originUrl) {
    return { url: originUrl, via: "direct", mirror: null, originUrl, strategy };
  }
  return { url, via: "proxy", mirror, originUrl, strategy, rttMs: probeRtt(probes && probes[mirror.id]) };
}

/**
 * 版本查询等需要自动回退时的线路选择顺序：
 * - direct：只直连；
 * - 手动线路：先指定线路，再回退直连；
 * - auto：按测速健康度与 RTT 排序的代理站依次尝试，最后回退直连。
 */
export function routeSelectionOrder(mirrors, selection = "auto", probes = {}) {
  if (selection === "direct") return ["direct"];
  if (selection !== "auto") {
    const mirror = findMirror(mirrors, selection);
    if (!mirror || mirror.enabled === false || mirror.type === "direct") return ["direct"];
    return [selection, "direct"];
  }
  const stations = listProxyStations(mirrors);
  const hasProbes = probes && Object.keys(probes).length > 0;
  const ordered = hasProbes
    ? sortMirrorsByRtt(
        stations.filter((mirror) => probes[mirror.id] && probes[mirror.id].ok === true),
        probes
      )
    : sortMirrorsByRtt(stations, {});
  return [...ordered.map((mirror) => mirror.id), "direct"];
}

/* =====================================================================
   测速实现（浏览器 fetch + WebCrypto；测试可注入 fetchImpl / cryptoImpl）
   ===================================================================== */

async function readBoundedBytes(response, maxBytes) {
  if (!response.body || typeof response.body.getReader !== "function") {
    const buffer = new Uint8Array(await response.arrayBuffer());
    if (buffer.byteLength > maxBytes) throw new Error("Response size exceeded");
    return buffer;
  }
  const reader = response.body.getReader();
  const chunks = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      const chunk = value instanceof Uint8Array ? value : new Uint8Array(value);
      total += chunk.byteLength;
      if (total > maxBytes) {
        try {
          await reader.cancel();
        } catch (_error) {
          // ignore cancel errors
        }
        throw new Error("Response size exceeded");
      }
      chunks.push(chunk);
    }
  } finally {
    try {
      reader.releaseLock();
    } catch (_error) {
      // ignore release errors
    }
  }
  const result = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    result.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return result;
}

async function computeSha256Hex(bytes, cryptoImpl) {
  const subtle = (cryptoImpl || (typeof crypto !== "undefined" ? crypto : null))?.subtle;
  if (!subtle) throw new Error("WebCrypto 不可用");
  const digest = await subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

function probeErrorMessage(error) {
  if (!error) return "Unknown error";
  if (error.name === "AbortError") return "Timeout";
  const message = String(error.message || error);
  if (/Failed to fetch|NetworkError|Load failed|CORS/i.test(message)) {
    return "CORS / Network error";
  }
  return message;
}

async function probeUrl(url, probeCfg, { fetchImpl, cryptoImpl, name, id }) {
  const testedAt = new Date().toISOString();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), probeCfg.timeout_ms);
  const now = () => (typeof performance !== "undefined" ? performance.now() : Date.now());
  const started = now();
  try {
    const response = await fetchImpl(url, {
      method: "GET",
      credentials: "omit",
      cache: "no-store",
      signal: controller.signal,
    });
    if (!response.ok) {
      try {
        await response.body?.cancel?.();
      } catch (_error) {
        // ignore cancel errors
      }
      return {
        id,
        name,
        ok: false,
        rtt_ms: null,
        speed_bps: null,
        bytes: 0,
        error: `HTTP ${response.status}`,
        tested_at: testedAt,
      };
    }
    const bytes = await readBoundedBytes(response, probeCfg.max_bytes);
    const elapsedMs = Math.max(now() - started, 0.001);
    const rtt = Math.round(elapsedMs * 10) / 10;
    const speedBps = Math.max(1, Math.round((bytes.byteLength / elapsedMs) * 1000));
    if (probeCfg.expected_sha256) {
      const sha = await computeSha256Hex(bytes, cryptoImpl);
      if (sha.toLowerCase() !== probeCfg.expected_sha256) {
        return {
          id,
          name,
          ok: false,
          rtt_ms: null,
          speed_bps: null,
          bytes: bytes.byteLength,
          error: "SHA-256 mismatch",
          tested_at: testedAt,
        };
      }
    }
    return {
      id,
      name,
      ok: true,
      rtt_ms: rtt,
      speed_bps: speedBps,
      bytes: bytes.byteLength,
      error: null,
      tested_at: testedAt,
    };
  } catch (error) {
    return {
      id,
      name,
      ok: false,
      rtt_ms: null,
      speed_bps: null,
      bytes: 0,
      error: probeErrorMessage(error),
      tested_at: testedAt,
    };
  } finally {
    clearTimeout(timer);
  }
}

async function mapWithConcurrency(items, limit, worker) {
  const results = new Array(items.length);
  let cursor = 0;
  const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (true) {
      const index = cursor;
      cursor += 1;
      if (index >= items.length) return;
      results[index] = await worker(items[index], index);
    }
  });
  await Promise.all(runners);
  return results;
}

export async function probeResourceUrl(url, config = {}, options = {}) {
  const probeCfg = {
    timeout_ms: clampInt(config.timeout_ms, 500, 30000, 4000),
    max_bytes: clampInt(config.max_bytes, 64, 65536, 65536),
    expected_sha256:
      typeof config.expected_sha256 === "string" ? config.expected_sha256.toLowerCase() : "",
  };
  return probeUrl(url, probeCfg, {
    fetchImpl: options.fetchImpl || fetch,
    cryptoImpl: options.cryptoImpl || (typeof crypto !== "undefined" ? crypto : null),
    id: options.id || "resource",
    name: options.name || "resource",
  });
}

/**
 * 对配置中的全部代理站并发测速：经代理站请求 probe 目标资源，
 * 校验 SHA-256 并记录耗时与速度。纯后台执行，不阻塞页面、不弹任何提示。
 */
export async function probeMirrorsDoc(doc, options = {}) {
  if (!doc || !Array.isArray(doc.mirrors) || !doc.probe) return {};
  const target = mirrorProbeTarget(doc);
  if (!target) return {};
  const fetchImpl = options.fetchImpl || fetch;
  const cryptoImpl = options.cryptoImpl || (typeof crypto !== "undefined" ? crypto : null);
  const mirrors = listProxyStations(doc.mirrors).filter((mirror) => mirrorAppliesTo(mirror, target));
  const results = await mapWithConcurrency(mirrors, 6, (mirror) =>
    probeUrl(rewriteMirrorUrl(target, mirror), doc.probe, {
      fetchImpl,
      cryptoImpl,
      id: mirror.id,
      name: mirror.name,
    })
  );
  return Object.fromEntries(results.map((item) => [item.id, item]));
}
