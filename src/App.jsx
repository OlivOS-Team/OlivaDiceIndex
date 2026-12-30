import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import builtinSnapshotRaw from "./data/releases.json";
import { fetchLatestReleases, validateSnapshot } from "./lib/releases.js";
import { getDefaultMirrorsConfig, probeMirrorsDoc, resolveRoute } from "./lib/mirrors.js";
import { loadProxySettings, saveProxySettings, describeRoute } from "./lib/proxySettings.js";
import { detectPlatform } from "./lib/platform.js";
import { currentHash, parseRouteFromHash } from "./lib/router.js";
import { applyRouteSeo } from "./lib/seo.js";
import Header from "./components/Header.jsx";
import Footer from "./components/Footer.jsx";
import ProxyPanel, { ProxyModal } from "./components/ProxyPanel.jsx";
import {
  AmbientBackground,
  CursorGlow,
  PageScrollbar,
  ScrollProgress,
} from "./components/Effects.jsx";
import HomePage from "./pages/HomePage.jsx";
import DownloadPage from "./pages/DownloadPage.jsx";

const BUILTIN_SNAPSHOT = validateSnapshot(builtinSnapshotRaw) || {
  schema_version: 1,
  generated_at: "",
  products: {},
};

const PAGE_TITLES = {
  home: "OlivaDice 青果核心 · 跑团掷骰机器人官网",
  download: "下载 · OlivaDice 青果核心",
  notfound: "页面未找到 · OlivaDice",
};

export default function App() {
  const mirrorsDoc = useMemo(() => getDefaultMirrorsConfig(), []);
  const mirrors = useMemo(() => mirrorsDoc?.mirrors || [], [mirrorsDoc]);
  const platform = useMemo(() => detectPlatform(), []);
  const [settings, setSettings] = useState(() => loadProxySettings(mirrors));
  const [probes, setProbes] = useState({});
  const [probeState, setProbeState] = useState("idle");
  const [probedAt, setProbedAt] = useState("");
  const [snapshot, setSnapshot] = useState(BUILTIN_SNAPSHOT);
  const [liveState, setLiveState] = useState({ status: "idle", error: "" });
  const [proxyModalOpen, setProxyModalOpen] = useState(false);
  const [route, setRoute] = useState(() => parseRouteFromHash(currentHash()));
  const requestRef = useRef(0);
  const probeRequestRef = useRef(0);
  const prevRouteRef = useRef({ name: "", anchor: "" });

  useEffect(() => {
    if (!window.location.hash) {
      window.history.replaceState(null, "", "#/");
    }
    const onHashChange = () => setRoute(parseRouteFromHash(currentHash()));
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  useEffect(() => {
    const title = PAGE_TITLES[route.name] || PAGE_TITLES.notfound;
    document.title = title;
    applyRouteSeo(title, { noindex: route.name === "notfound" });

    const previous = prevRouteRef.current;
    prevRouteRef.current = { name: route.name, anchor: route.anchor || "" };
    if (route.name === "home") {
      if (route.anchor) {
        const frame = window.requestAnimationFrame(() => {
          const target = document.getElementById(route.anchor);
          if (target) target.scrollIntoView({ block: "start" });
          else window.scrollTo(0, 0);
        });
        return () => window.cancelAnimationFrame(frame);
      }
      if (previous.name !== "home" || previous.anchor) window.scrollTo(0, 0);
      return undefined;
    }
    if (previous.name !== route.name) window.scrollTo(0, 0);
    return undefined;
  }, [route]);

  // 静默自动选路：页面加载后立即在后台测速全部线路（不阻塞页面、无需打开线路面板）
  const runProbes = useCallback(async () => {
    if (!mirrorsDoc || !mirrorsDoc.probe) return;
    const requestId = probeRequestRef.current + 1;
    probeRequestRef.current = requestId;
    setProbeState("probing");
    try {
      const results = await probeMirrorsDoc(mirrorsDoc);
      if (requestId !== probeRequestRef.current) return;
      setProbes(results);
      setProbeState("ready");
      setProbedAt(new Date().toISOString());
    } catch (_error) {
      if (requestId !== probeRequestRef.current) return;
      setProbeState("error");
    }
  }, [mirrorsDoc]);

  useEffect(() => {
    runProbes();
  }, [runProbes]);

  const updateSettings = useCallback(
    (next) => {
      setSettings(saveProxySettings(next, mirrors));
    },
    [mirrors]
  );

  const proxyContext = useMemo(
    () => ({
      mirrors,
      selection: settings.selection,
      probes,
    }),
    [mirrors, settings.selection, probes]
  );
  const proxyContextRef = useRef(proxyContext);
  proxyContextRef.current = proxyContext;

  // 当前实际生效的版本查询线路（含自动选路结果）；线路变化时才重新查询
  const routeKey = useMemo(() => {
    const resolved = resolveRoute("https://api.github.com/", proxyContext);
    return `${settings.selection}|${resolved.via}|${resolved.mirror ? resolved.mirror.id : "direct"}`;
  }, [proxyContext, settings.selection]);

  const refresh = useCallback(async () => {
    const requestId = requestRef.current + 1;
    requestRef.current = requestId;
    setLiveState({ status: "loading", error: "" });
    try {
      const live = await fetchLatestReleases({ ...proxyContextRef.current });
      if (requestId !== requestRef.current) return;
      setSnapshot(live);
      setLiveState({ status: "live", error: "" });
    } catch (error) {
      if (requestId !== requestRef.current) return;
      setLiveState({
        status: "error",
        error: String((error && error.message) || error),
      });
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh, routeKey]);

  const routeInfo = useMemo(
    () => describeRoute(settings, mirrors, probes),
    [settings, mirrors, probes]
  );

  const openProxyModal = useCallback(() => setProxyModalOpen(true), []);
  const closeProxyModal = useCallback(() => setProxyModalOpen(false), []);
  const retry = useCallback(() => refresh(), [refresh]);

  const panelProps = {
    mirrors,
    mirrorsUpdatedAt: mirrorsDoc?.updated_at || "",
    settings,
    onChange: updateSettings,
    probes,
    probeState,
    probedAt,
    onProbe: runProbes,
    liveState,
    onRetry: retry,
    snapshot,
  };

  let content;
  if (route.name === "download") {
    content = (
      <div className="container download-shell">
        <DownloadPage snapshot={snapshot} platform={platform} proxyContext={proxyContext} />
      </div>
    );
  } else if (route.name === "home") {
    content = (
      <HomePage snapshot={snapshot} platform={platform} proxyContext={proxyContext} />
    );
  } else {
    content = (
      <div className="container">
        <section className="page-notfound">
          <h1>页面未找到</h1>
          <p>你访问的页面不存在，或链接已失效。</p>
          <a className="btn btn-primary" href="#/">
            返回主页
          </a>
        </section>
      </div>
    );
  }

  return (
    <>
      <AmbientBackground />
      <ScrollProgress />
      <CursorGlow />
      <PageScrollbar />
      <a className="skip-link" href="#main-content">
        跳到主要内容
      </a>
      <Header
        route={route}
        routeInfo={routeInfo}
        probeState={probeState}
        onOpenProxy={openProxyModal}
      />
      <main id="main-content" tabIndex={-1}>
        {content}
      </main>
      <Footer />
      <ProxyModal open={proxyModalOpen} onClose={closeProxyModal}>
        <ProxyPanel {...panelProps} />
      </ProxyModal>
    </>
  );
}
