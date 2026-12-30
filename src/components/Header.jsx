import { useEffect, useRef, useState } from "react";
import { currentTheme, toggleTheme } from "../lib/theme.js";
import Icon from "./Icons.jsx";
import logoUrl from "../assets/logo.png";

const NAV_LINKS = [
  { href: "#/", label: "主页", match: "home" },
  { href: "#/download", label: "下载", match: "download" },
  { href: "https://wiki.dice.center", label: "文档", external: true },
  {
    href: "https://plugins.olivos.run/#/bundle/olivadice-standard",
    label: "插件",
    external: true,
  },
  { href: "https://forum.olivos.run", label: "论坛", external: true },
  { href: "https://afdian.com/a/OlivOS", label: "赞助", external: true },
  {
    href: "https://github.com/OlivOS-Team/OlivaDiceCore",
    label: "GitHub",
    external: true,
  },
];

export default function Header({ route, routeInfo, probeState, onOpenProxy }) {
  const [theme, setTheme] = useState(() => currentTheme());
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const headerRef = useRef(null);
  const isDark = theme === "dark";
  const routeName = route ? route.name : "home";
  const isDownloadRoute = routeName === "download";
  const proxyActive = Boolean(routeInfo && routeInfo.mode === "proxy");
  const routeLabel = routeInfo ? routeInfo.label : "GitHub 直连";
  const probing = probeState === "probing";
  const lineLabel = `下载线路：${routeLabel}${probing ? "（后台测速中…）" : ""}`;

  useEffect(() => {
    const sync = () => setTheme(currentTheme());
    window.addEventListener("app:themechange", sync);
    return () => window.removeEventListener("app:themechange", sync);
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    const onOutsideClick = (event) => {
      if (headerRef.current && !headerRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("click", onOutsideClick);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("click", onOutsideClick);
    };
  }, [menuOpen]);

  // 已在主页时点击「主页」标签：直接回到顶部并清理旧锚点（已在下载页时走 hash 路由）
  const handleNavClick = (event, link) => {
    setMenuOpen(false);
    if (link.match === "home" && routeName === "home") {
      event.preventDefault();
      const prefersReduced =
        typeof window.matchMedia === "function" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollTo({ top: 0, behavior: prefersReduced ? "auto" : "smooth" });
      if (window.location.hash && window.location.hash !== "#/") {
        window.history.replaceState(null, "", "#/");
      }
    }
  };

  return (
    <header className={`site-header${scrolled ? " is-scrolled" : ""}`} ref={headerRef}>
      <div className="container header-inner">
        <a className="brand" href="#hero" aria-label="OlivaDice 青果核心 · 返回顶部">
          <img className="brand-logo" src={logoUrl} alt="OlivaDice" width="34" height="34" />
          <span className="brand-text">OlivaDice 青果核心</span>
        </a>
        <div className="header-end">
          <button
            type="button"
            className={`line-toggle${proxyActive ? " is-on" : ""}`}
            onClick={onOpenProxy}
            aria-label={lineLabel}
            aria-pressed={proxyActive}
            title="下载线路与测速"
          >
            <Icon name="route" size={16} />
            <span className="line-toggle-label">线路</span>
            <span className="line-dot" aria-hidden="true" />
          </button>
          <button
            type="button"
            className="theme-toggle"
            onClick={toggleTheme}
            aria-label={isDark ? "切换浅色模式" : "切换深色模式"}
            aria-pressed={isDark}
            title={isDark ? "切换浅色模式" : "切换深色模式"}
          >
            <Icon name="sun" size={18} className="icon-sun" />
            <Icon name="moon" size={18} className="icon-moon" />
          </button>
          <button
            type="button"
            className="menu-toggle"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label={menuOpen ? "关闭导航菜单" : "打开导航菜单"}
            aria-expanded={menuOpen}
            aria-controls="site-nav"
            title={menuOpen ? "关闭导航菜单" : "打开导航菜单"}
          >
            <Icon name={menuOpen ? "close" : "menu"} size={20} />
          </button>
          <nav
            id="site-nav"
            className={`site-nav${menuOpen ? " is-open" : ""}`}
            aria-label="主导航"
          >
            {NAV_LINKS.map((link) => {
              const active = link.match === "home"
                ? routeName === "home"
                : link.match === "download"
                  ? isDownloadRoute
                  : false;
              return (
                <a
                  key={link.href}
                  href={link.href}
                  className={active ? "is-active" : undefined}
                  aria-current={active ? "page" : undefined}
                  onClick={(event) => handleNavClick(event, link)}
                  {...(link.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                >
                  {link.label}
                </a>
              );
            })}
          </nav>
        </div>
      </div>
    </header>
  );
}
