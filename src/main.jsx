import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import { initTheme } from "./lib/theme.js";
import { initSeo } from "./lib/seo.js";
import "./styles/index.css";
import "./styles/home.css";
import "./styles/posters.css";
import "./styles/downloads.css";

initTheme();
initSeo();

const rootElement = document.getElementById("root");
// 清掉 index.html 里的静态首屏兜底内容，交由 React 接管渲染
if (rootElement) rootElement.textContent = "";

createRoot(rootElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
