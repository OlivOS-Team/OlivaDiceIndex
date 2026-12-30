/**
 * 从浏览器环境推断当前操作系统与 CPU 架构，用来决定下载卡默认推荐的资产。
 * 仅做启发式判断：无法确定时回退到各平台最常见的默认值，用户仍可在
 * 「其他平台」中手动选择。
 */

const OS_LABELS = {
  windows: "Windows",
  macos: "macOS",
  linux: "Linux",
  android: "Android",
  ios: "iOS",
  unknown: "未知系统",
};

export function osLabel(os) {
  return OS_LABELS[os] || OS_LABELS.unknown;
}

/**
 * @param {{ userAgent?: string, platform?: string, userAgentData?: { platform?: string, architecture?: string, bitness?: string } | null, maxTouchPoints?: number }} env
 * @returns {{ os: "windows"|"macos"|"linux"|"android"|"ios"|"unknown", arch: "x64"|"arm64"|"unknown" }}
 */
export function parsePlatform(env = {}) {
  const ua = String(env.userAgent || "");
  const uaData = env.userAgentData || null;
  const dataPlatform = uaData && typeof uaData.platform === "string" ? uaData.platform.toLowerCase() : "";
  const maxTouchPoints = Number(env.maxTouchPoints) || 0;

  let os = "unknown";
  if (/android/i.test(ua) || dataPlatform === "android") {
    os = "android";
  } else if (/iphone|ipad|ipod/i.test(ua)) {
    os = "ios";
  } else if (dataPlatform === "macos" || /macintosh|mac os x/i.test(ua)) {
    // iPadOS 13+ 的 Safari 默认伪装成 macOS，用触点数区分
    os = maxTouchPoints > 1 && !dataPlatform ? "ios" : "macos";
  } else if (dataPlatform === "windows" || /windows nt|win32|win64/i.test(ua)) {
    os = "windows";
  } else if (/cros/i.test(ua)) {
    os = "unknown";
  } else if (dataPlatform === "linux" || /linux|x11/i.test(ua)) {
    os = "linux";
  }

  let arch = "unknown";
  const archHint = uaData && typeof uaData.architecture === "string" ? uaData.architecture : "";
  if (archHint) {
    if (archHint === "arm") {
      arch = "arm64";
    } else if (archHint === "x86") {
      arch = uaData.bitness === "32" ? "x86" : "x64";
    }
  }
  if (arch === "unknown") {
    if (/arm64|aarch64|armv8/i.test(ua)) {
      arch = "arm64";
    } else if (/wow64|win64; x64|x86_64|x64;|intel mac os x/i.test(ua)) {
      arch = /intel mac os x/i.test(ua) ? "unknown" : "x64";
    }
  }

  return { os, arch };
}

/** 读取当前浏览器的平台信息。 */
export function detectPlatform() {
  if (typeof navigator === "undefined") return { os: "unknown", arch: "unknown" };
  return parsePlatform({
    userAgent: navigator.userAgent,
    platform: navigator.platform,
    userAgentData: navigator.userAgentData || null,
    maxTouchPoints: navigator.maxTouchPoints,
  });
}

/** 把检测到的平台落到某个产品可用的「首选目标」上。 */
export function preferredArch(os, arch) {
  if (arch === "x64" || arch === "arm64" || arch === "x86" || arch === "x86_64") return arch;
  if (os === "macos") return "arm64";
  if (os === "windows" || os === "linux") return "x64";
  return "any";
}
