import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

// 与 OlivOS 插件市场 / OlivOSIndex 共用同一份 GitHub 代理站定义，
// 构建时注入前端，避免在组件里散落硬编码的镜像地址。
const mirrorsConfig = JSON.parse(
  readFileSync(fileURLToPath(new URL("./config/mirrors.json", import.meta.url)), "utf8")
);

export default defineConfig(({ mode }) => {
  // 站点主域名（默认 dice.trpgwiki.com，可用 SITE_URL 环境变量覆盖，不带结尾斜杠）：
  // index.html 中的 canonical / og:url / og:image 输出主站绝对地址（静态托管在任意子路径
  // 时也会指向主站）；页面资源本身仍是相对路径，部署不依赖域名。
  const DEFAULT_SITE_URL = "https://dice.trpgwiki.com";
  const env = loadEnv(mode, process.cwd(), "");
  const rawFromEnv = env.SITE_URL !== undefined ? env.SITE_URL : process.env.SITE_URL;
  const rawSiteUrl = String(rawFromEnv !== undefined ? rawFromEnv : DEFAULT_SITE_URL).trim();
  const siteUrl = rawSiteUrl.replace(/\/+$/, "");
  const siteBase = /^https?:\/\//i.test(siteUrl) ? `${siteUrl}/` : "./";

  return {
    plugins: [
      react(),
      {
        name: "olivadice-site-url",
        transformIndexHtml(html) {
          return html.replaceAll("__SITE_URL__/", siteBase);
        },
      },
    ],
    base: "./",
    define: {
      __OLIVADICE_INDEX_MIRRORS__: JSON.stringify(mirrorsConfig),
    },
    build: {
      outDir: "dist",
      emptyOutDir: true,
    },
  };
});
