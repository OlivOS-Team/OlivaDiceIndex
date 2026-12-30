/**
 * Hash 路由：主页（#/）与下载页（#/download）。
 * 主页的区块锚点（#features、#commands 等）仍然视为主页路由，交由浏览器原生锚点滚动；
 * 静态托管无需服务端 rewrite。
 */

export function currentHash() {
  if (typeof window === "undefined") return "#/";
  return window.location.hash || "#/";
}

export function parseRouteFromHash(hash) {
  const rawHash = String(hash || "#/");
  if (!rawHash.startsWith("#/")) {
    return { name: "home", anchor: rawHash.replace(/^#/, "") };
  }
  const raw = rawHash
    .replace(/^#\/?/, "")
    .replace(/[?#].*$/, "");
  const path = raw.replace(/\/+$/, "");
  if (path === "" || path === "home") return { name: "home", anchor: "" };
  if (path === "download") return { name: "download" };
  return { name: "notfound", path };
}

export function navigate(hash) {
  if (typeof window === "undefined") return;
  if (window.location.hash === hash) return;
  window.location.hash = hash;
}
