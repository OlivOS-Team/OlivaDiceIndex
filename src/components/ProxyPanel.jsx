import { useEffect, useMemo, useRef } from "react";
import Icon from "./Icons.jsx";
import { findMirror, listProxyStations, resolveAutoMirror } from "../lib/mirrors.js";
import { describeRoute } from "../lib/proxySettings.js";
import { formatDateTime } from "../lib/releases.js";

function formatSpeed(value) {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) return "";
  if (value < 1024) return `${Math.round(value)} B/s`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KiB/s`;
  return `${(value / 1024 / 1024).toFixed(2)} MiB/s`;
}

function probeMetricsText(probe) {
  if (!probe || !probe.ok) return "";
  const parts = [];
  if (typeof probe.rtt_ms === "number") parts.push(`${probe.rtt_ms} ms`);
  const speed = formatSpeed(probe.speed_bps);
  if (speed) parts.push(speed);
  return parts.join(" · ");
}

function probeStatusText(mirror, probe, probeState) {
  if (mirror.type === "direct") return { text: "直连（不参与测速）", className: "is-pending" };
  if (probe && probe.ok) return { text: probeMetricsText(probe) || "可用", className: "is-ok" };
  if (probe && !probe.ok) {
    return { text: `失败：${probe.error || "未知错误"}`, className: "is-fail" };
  }
  if (probeState === "probing") return { text: "测速中…", className: "is-pending" };
  if (probeState === "error") return { text: "测速失败", className: "is-fail" };
  return { text: "未测速", className: "is-pending" };
}

function VersionCheckStatus({ liveState, snapshot }) {
  if (liveState.status === "loading") {
    return <span className="mirror-status is-pending">正在检查 GitHub 最新版本…</span>;
  }
  if (liveState.status === "live") {
    return (
      <span className="mirror-status is-ok">
        已获取最新版本信息 · {formatDateTime(snapshot.generated_at)}
      </span>
    );
  }
  if (liveState.status === "error") {
    return (
      <span
        className="mirror-status is-fail"
        title={liveState.error || "无法连接 GitHub API"}
      >
        版本查询失败，已使用内置快照（{formatDateTime(snapshot.generated_at)}）
      </span>
    );
  }
  return null;
}

/**
 * 访问线路面板（参考插件市场的线路模式）：
 * - 自动（默认）：后台静默测速全部线路，自动选择最快的健康线路，无需手动切换；
 * - 直连 / 手动指定某个代理站；
 * - 展示每条线路的 RTT、速度、失败原因与「自动选择」标记。
 */
export default function ProxyPanel({
  mirrors,
  mirrorsUpdatedAt = "",
  settings,
  onChange,
  probes = {},
  probeState = "idle",
  probedAt = "",
  onProbe,
  liveState,
  onRetry,
  snapshot,
}) {
  const stations = useMemo(() => listProxyStations(mirrors), [mirrors]);
  const directMirror = useMemo(
    () => mirrors.find((mirror) => mirror && mirror.type === "direct") || null,
    [mirrors]
  );
  const selection = settings && typeof settings.selection === "string" ? settings.selection : "auto";
  const autoMirror = useMemo(() => resolveAutoMirror(mirrors, probes), [mirrors, probes]);
  const autoProbe = autoMirror ? probes[autoMirror.id] : null;
  const routeInfo = describeRoute(settings, mirrors, probes);
  const activeProbe = routeInfo.mirror ? probes[routeInfo.mirror.id] : null;
  const probing = probeState === "probing";

  const selectedMirror = selection === "auto" ? null : findMirror(mirrors, selection);
  const directSelected = selection === "direct" || Boolean(selectedMirror && selectedMirror.type === "direct");
  const manualSelection =
    selectedMirror && selectedMirror.type !== "direct" ? selectedMirror : null;

  const activeMetrics = probeMetricsText(activeProbe);
  const statusParts = [`当前线路：${routeInfo.label}`];
  if (activeMetrics) statusParts.push(activeMetrics);
  if (probing) statusParts.push("后台测速中…");

  let boardSummary;
  if (selection === "auto") {
    if (autoMirror) {
      const metrics = probeMetricsText(autoProbe);
      boardSummary = `自动选择：${autoMirror.name}${metrics ? ` · ${metrics}` : ""}`;
    } else if (probing) {
      boardSummary = "正在测速，自动选择最快的可用线路…";
    } else {
      boardSummary = "暂无可用代理站，将回退 GitHub 直连";
    }
  } else if (directSelected) {
    boardSummary = "当前选择：GitHub 直连";
  } else {
    boardSummary = `当前选择：${manualSelection ? manualSelection.name : "GitHub 直连"}`;
  }

  const options = [...(directMirror ? [directMirror] : []), ...stations];
  const probeMeta = probedAt
    ? `测速：${formatDateTime(probedAt)}`
    : probing
      ? "测速中…"
      : "尚未测速";

  return (
    <div className="proxy-panel">
      <div className="mirror-actions">
        <button
          type="button"
          className="btn btn-sm"
          onClick={onProbe}
          disabled={probing || typeof onProbe !== "function"}
        >
          <Icon name="refresh" size={14} />
          {probing ? "测速中…" : "重新测速"}
        </button>
        {typeof onRetry === "function" ? (
          <button type="button" className="btn btn-sm" onClick={onRetry}>
            <Icon name="refresh" size={14} />
            重新检查版本
          </button>
        ) : null}
      </div>
      <p className="mirror-meta">{statusParts.join(" · ")}</p>

      <section className="mirror-section" aria-label="线路选择">
        <div className="mirror-section-head">
          <h3>线路选择</h3>
          <span className="mirror-meta">
            {`内置默认${mirrorsUpdatedAt ? ` · ${formatDateTime(mirrorsUpdatedAt)}` : ""} · ${probeMeta}`}
          </span>
        </div>
        <p className="mirror-board-selection">{boardSummary}</p>
        <div className="mirror-choice-list" role="group" aria-label="线路">
          <button
            type="button"
            className={`mirror-choice${selection === "auto" ? " is-active" : ""}`}
            aria-pressed={selection === "auto"}
            onClick={() => onChange({ selection: "auto" })}
          >
            <span className="mirror-choice-row">
              <strong>自动</strong>
              <span className="mirror-source-side">
                <span
                  className={`mirror-status ${selection === "auto" ? "is-ok" : "is-pending"}`}
                >
                  {autoMirror ? `→ ${autoMirror.name}` : probing ? "测速中…" : "按测速选优"}
                </span>
              </span>
            </span>
            <small>静默后台测速，自动选择最快的可用线路（全部不可用时回退 GitHub 直连）</small>
          </button>

          {options.map((mirror) => {
            const isDirect = mirror.type === "direct";
            const selected = isDirect ? directSelected : Boolean(manualSelection && manualSelection.id === mirror.id);
            const isAutoTarget = Boolean(autoMirror && autoMirror.id === mirror.id);
            const showAutoBadge = isAutoTarget && selection === "auto";
            const status = probeStatusText(mirror, probes[mirror.id], probeState);
            return (
              <button
                key={mirror.id}
                type="button"
                className={`mirror-choice${selected ? " is-active" : ""}${
                  showAutoBadge ? " is-auto-target" : ""
                }`}
                aria-pressed={selected}
                onClick={() => onChange({ selection: isDirect ? "direct" : mirror.id })}
                title={isDirect ? undefined : mirror.base_url}
              >
                <span className="mirror-choice-row">
                  <strong>{mirror.name}</strong>
                  <span className="mirror-source-side">
                    {showAutoBadge ? <span className="mirror-auto-badge">自动选择</span> : null}
                    <span className={`mirror-status ${status.className}`}>{status.text}</span>
                  </span>
                </span>
                <small>
                  {isDirect
                    ? mirror.note || "直连 GitHub，不经过代理站"
                    : `${mirror.base_url}${mirror.region === "cn" ? " · 中国大陆加速" : ""}${
                        mirror.note ? ` · ${mirror.note}` : ""
                      }`}
                </small>
              </button>
            );
          })}
        </div>
      </section>

      <div className="proxy-status">
        <div className="proxy-status-row">
          <span className={`proxy-pill${routeInfo.mode === "proxy" ? " is-on" : ""}`}>
            <Icon name="route" size={14} />
            {routeInfo.label}
          </span>
          <VersionCheckStatus liveState={liveState} snapshot={snapshot} />
        </div>
        <p className="mirror-note">
          默认「自动」：页面打开后在后台静默测速所有线路（耗时、速度与 SHA-256 校验），自动选择最快的可用线路，无需手动切换；全部不可用时回退 GitHub 直连。也可以手动指定某条线路或直连。线路定义与 OlivOS 插件市场、OlivOS 托盘内置镜像同源，仅转发官方 GitHub 地址。
        </p>
      </div>
    </div>
  );
}

export function ProxyModal({ open, onClose, title = "访问线路", children }) {
  const closeButtonRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    if (closeButtonRef.current) closeButtonRef.current.focus();
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="mirror-panel-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="mirror-panel-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="proxy-panel-title"
      >
        <div className="mirror-panel-header">
          <h2 id="proxy-panel-title">{title}</h2>
          <button
            ref={closeButtonRef}
            type="button"
            className="mirror-panel-close"
            onClick={onClose}
            aria-label="关闭"
            title="关闭"
          >
            <Icon name="close" size={18} />
          </button>
        </div>
        <div className="mirror-panel-body">{children}</div>
      </div>
    </div>
  );
}
