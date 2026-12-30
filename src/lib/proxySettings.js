/**
 * 线路选择与持久化（localStorage）。
 *
 * 设置结构：{ selection: "auto" | "direct" | "<mirrorId>" }
 * - auto：默认。打开页面后在后台静默测速全部代理站，自动选择最快的可用线路；
 *   全部不可用时回退 GitHub 直连。
 * - direct：始终直连 GitHub。
 * - <mirrorId>：手动指定某个代理站。
 *
 * 兼容旧版存储 { proxyEnabled, mirrorId }：旧版权衡后统一迁到 "auto"（静默自动选路，
 * 不可用时回退直连）；proxyEnabled=true 且指定了有效 mirrorId 时保留该手动线路。
 */

import { findMirror, listProxyStations, resolveSelectedMirror } from "./mirrors.js";

export const PROXY_STORAGE_KEY = "olivadice-index-proxy";
export const DEFAULT_SELECTION = "auto";

/** 默认选择优先级最高的代理站（通常为 GH-Proxy）。 */
export function defaultMirrorId(mirrors) {
  const stations = listProxyStations(mirrors);
  return stations.length ? stations[0].id : "";
}

/** 规范化线路选择：auto / direct / 有效且启用的镜像 id（含 direct 条目）；非法回退 auto。 */
export function normalizeRouteSelection(selection, mirrors) {
  if (selection === "auto") return "auto";
  if (selection === "direct") return "direct";
  if (typeof selection === "string" && selection.trim()) {
    const mirror = findMirror(mirrors, selection.trim());
    if (mirror && mirror.enabled !== false) return mirror.id;
  }
  return DEFAULT_SELECTION;
}

export function defaultProxySettings() {
  return { selection: DEFAULT_SELECTION };
}

/**
 * 规范化已保存的设置：兼容旧版 { proxyEnabled, mirrorId }；
 * 忽略不存在的线路（例如官方镜像列表调整过），无法识别时回退 auto。
 */
export function normalizeProxySettings(raw, mirrors) {
  if (raw && typeof raw === "object") {
    if (typeof raw.selection === "string") {
      return { selection: normalizeRouteSelection(raw.selection, mirrors) };
    }
    if (typeof raw.proxyEnabled === "boolean") {
      if (!raw.proxyEnabled) return { selection: "auto" };
      return { selection: normalizeRouteSelection(raw.mirrorId || "auto", mirrors) };
    }
  }
  return defaultProxySettings();
}

export function loadProxySettings(mirrors) {
  try {
    const text = window.localStorage.getItem(PROXY_STORAGE_KEY);
    if (!text) return defaultProxySettings();
    return normalizeProxySettings(JSON.parse(text), mirrors);
  } catch (_error) {
    return defaultProxySettings();
  }
}

export function saveProxySettings(settings, mirrors) {
  const normalized = normalizeProxySettings(settings, mirrors);
  try {
    window.localStorage.setItem(PROXY_STORAGE_KEY, JSON.stringify(normalized));
  } catch (_error) {
    // 隐私模式下写入失败时仍返回规范化后的值供当前会话使用
  }
  return normalized;
}

/** 当前实际生效的代理站（自动模式按测速结果；直连或无可选线路时返回 null）。 */
export function activeMirror(settings, mirrors, probes = {}) {
  const selection =
    settings && typeof settings.selection === "string" ? settings.selection : DEFAULT_SELECTION;
  return resolveSelectedMirror(selection, mirrors, probes);
}

/** 一份对 UI（顶部线路按钮、线路面板）通用的线路描述。 */
export function describeRoute(settings, mirrors, probes = {}) {
  const selection =
    settings && typeof settings.selection === "string" ? settings.selection : DEFAULT_SELECTION;
  const auto = selection === "auto";
  const mirror = resolveSelectedMirror(selection, mirrors, probes);
  if (mirror) {
    const probe = probes && probes[mirror.id];
    return {
      mode: "proxy",
      selection,
      auto,
      label: auto ? `自动 · ${mirror.name}` : mirror.name,
      shortLabel: auto ? `自动 · ${shortMirrorName(mirror)}` : shortMirrorName(mirror),
      mirror,
      probe: probe || null,
    };
  }
  return {
    mode: "direct",
    selection,
    auto,
    label: auto ? "自动 · GitHub 直连" : "GitHub 直连",
    shortLabel: auto ? "自动 · 直连" : "直连 GitHub",
    mirror: null,
    probe: null,
  };
}

/** "GH-Proxy (gh-proxy.com)" → "GH-Proxy"；"GHFast (ghfast.top)" → "GHFast" */
export function shortMirrorName(mirror) {
  if (!mirror || !mirror.name) return "";
  return String(mirror.name).replace(/\s*\([^)]*\)\s*$/, "").trim() || mirror.name;
}
