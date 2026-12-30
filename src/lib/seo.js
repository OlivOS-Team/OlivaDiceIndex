/**
 * 运行时 SEO 辅助：
 * 构建时未配置 SITE_URL（页面资源按相对路径输出）时，把相对 canonical / og:url /
 * og:image 按当前访问地址补全为绝对地址。
 */

function isAbsoluteHttpUrl(value) {
  return /^https?:\/\//i.test(String(value || ""));
}

export function initSeo() {
  if (typeof document === "undefined") return;
  try {
    const base = new URL("./", window.location.href).href;
    const canonical = document.getElementById("canonicalLink");
    if (canonical && !isAbsoluteHttpUrl(canonical.getAttribute("href"))) {
      canonical.setAttribute("href", base);
    }
    const ogUrl = document.querySelector('meta[property="og:url"]');
    if (ogUrl && !isAbsoluteHttpUrl(ogUrl.getAttribute("content"))) {
      ogUrl.setAttribute("content", base);
    }
    for (const selector of ['meta[property="og:image"]', 'meta[name="twitter:image"]']) {
      const element = document.querySelector(selector);
      if (!element) continue;
      const current = element.getAttribute("content") || "";
      if (current && !isAbsoluteHttpUrl(current)) {
        try {
          element.setAttribute("content", new URL(current, window.location.href).href);
        } catch (_error) {
          // 保留原值
        }
      }
    }
  } catch (_error) {
    // 忽略非浏览器环境异常
  }
}

function setMetaContent(selector, value) {
  const element = document.querySelector(selector);
  if (element) element.setAttribute("content", value);
}

/** 路由切换时更新标题相关元信息与 robots（404 页面 noindex）。 */
export function applyRouteSeo(title, { noindex = false } = {}) {
  if (typeof document === "undefined") return;
  try {
    if (title) {
      setMetaContent('meta[property="og:title"]', title);
      setMetaContent('meta[name="twitter:title"]', title);
    }
    const robots = document.getElementById("robotsMeta");
    if (robots) {
      robots.setAttribute(
        "content",
        noindex ? "noindex,nofollow" : "index,follow,max-image-preview:large"
      );
    }
  } catch (_error) {
    // 忽略
  }
}
