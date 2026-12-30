# OlivaDice 青果核心 · 官网首页

## 调试

需要 Node.js 20.19+ 或 22.12+。

```bash
npm install
npm run dev        # 本地开发 http://localhost:5173
npm run build      # 生产构建，输出到 dist/
npm run preview    # 预览构建产物
npm run update-releases  # 拉取 OlivaDiceCore 最新 Releases 并更新 src/data/releases.json 快照
```

`npm run build` 的 `postbuild` 会执行 `scripts/generate-seo.mjs`，按站点主域名生成 `dist/sitemap.xml` 并在 `dist/robots.txt` 中写入 Sitemap 行。站点主域名默认 `https://dice.trpgwiki.com`，可用 `SITE_URL` 环境变量或 `.env` 覆盖（显式留空 `SITE_URL=` 可跳过 sitemap 生成）。

