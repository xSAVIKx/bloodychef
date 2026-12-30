import { useEffect, useRef, useState } from "preact/hooks";
import { GITHUB_URL, pageUrl } from "../lib/paths";
import { applyThemeMeta, readStoredTheme } from "../lib/storage";
import type { ThemePref } from "../types";
import { BrandMark } from "./BrandMark";

export type SiteRoute = "home" | "app" | "benchmarks" | "docs";

interface SiteHeaderProps {
  active: SiteRoute;
}

const NEXT_THEME: Record<ThemePref, ThemePref> = {
  system: "dark",
  dark: "light",
  light: "system",
};

const THEME_LABEL: Record<ThemePref, string> = {
  system: "System",
  dark: "Dark",
  light: "Light",
};

export function SiteHeader({ active }: SiteHeaderProps) {
  const headerRef = useRef<HTMLElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLUListElement>(null);
  const [wide, setWide] = useState(true);
  const [theme, setTheme] = useState<ThemePref>(() =>
    typeof window !== "undefined" ? readStoredTheme() : "system",
  );

  useEffect(() => {
    const header = headerRef.current;
    const inner = innerRef.current;
    const menu = menuRef.current;
    if (!header || !inner || !menu) return;

    let lastCollapsedWidth = 0;

    const measure = () => {
      const wasOpen = menu.matches(":popover-open");
      header.classList.add("is-measuring");
      header.classList.add("is-wide");
      menu.removeAttribute("popover");

      const fits = inner.scrollWidth <= inner.clientWidth;
      if (fits) {
        setWide(true);
        lastCollapsedWidth = 0;
      } else {
        header.classList.remove("is-wide");
        menu.setAttribute("popover", "auto");
        setWide(false);
        lastCollapsedWidth = header.clientWidth;
        if (wasOpen && typeof menu.showPopover === "function") {
          try {
            menu.showPopover();
          } catch {
            // ignore if already open
          }
        }
      }
      requestAnimationFrame(() => header.classList.remove("is-measuring"));
    };

    measure();

    const ro = new ResizeObserver(() => {
      if (header.classList.contains("is-wide")) {
        measure();
      } else if (header.clientWidth > lastCollapsedWidth + 1) {
        measure();
      }
    });
    ro.observe(header);
    ro.observe(menu);
    return () => ro.disconnect();
  }, []);

  function cycleTheme() {
    const next = NEXT_THEME[theme];
    setTheme(next);
    applyThemeMeta(next);
  }

  const navLinks: Array<{ route: SiteRoute; label: string; href: string }> = [
    { route: "home", label: "Overview", href: pageUrl("") },
    { route: "app", label: "Workbench", href: pageUrl("app/") },
    { route: "benchmarks", label: "Benchmarks", href: pageUrl("benchmarks/") },
    { route: "docs", label: "Docs", href: pageUrl("docs/") },
  ];

  return (
    <>
      <a href="#main-content" class="skip-link">
        Skip to main content
      </a>
      <header ref={headerRef} class={`site-header${wide ? " is-wide" : ""}`}>
      <div ref={innerRef} class="header-inner">
        <a class="site-brand" href={pageUrl("")}>
          <BrandMark className="site-brand-mark" />
          <span>BloodyChef</span>
        </a>

        <nav class="site-nav" aria-label="Primary">
          <button
            type="button"
            class="menu-button"
            aria-controls="site-menu"
            {...({ popovertarget: "site-menu", popovertargetaction: "toggle" } as Record<string, string>)}
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M4 6h16M4 12h16M4 18h16" />
            </svg>
            <span>Menu</span>
          </button>

          <ul
            ref={menuRef}
            id="site-menu"
            class="site-menu"
            {...(!wide ? ({ popover: "auto" } as Record<string, string>) : {})}
          >
            {navLinks.map((link) => (
              <li key={link.route}>
                <a
                  href={link.href}
                  aria-current={active === link.route ? "page" : undefined}
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div class="site-header-actions">
          <button
            type="button"
            class="site-btn site-btn-icon"
            onClick={cycleTheme}
            aria-label={`Color theme: ${THEME_LABEL[theme]}. Click to switch.`}
            title={`Theme: ${THEME_LABEL[theme]}`}
          >
            {theme === "dark" ? (
              <svg aria-hidden="true" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
              </svg>
            ) : theme === "light" ? (
              <svg aria-hidden="true" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32l1.41-1.41" />
              </svg>
            ) : (
              <svg aria-hidden="true" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="9" />
                <path d="M12 3a9 9 0 0 1 0 18Z" fill="currentColor" stroke="none" />
              </svg>
            )}
          </button>

          <a
            href={GITHUB_URL}
            target="_blank"
            rel="noopener noreferrer"
            class="site-btn site-btn-icon"
            aria-label="GitHub repository"
            title="GitHub repository"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" width="17" height="17" fill="currentColor">
              <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
            </svg>
          </a>
        </div>
      </div>
    </header>
    </>
  );
}
