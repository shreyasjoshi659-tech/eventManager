"use client";

import { Menu, Moon, Search, Sun, X } from "lucide-react";
import { useEffect, useState } from "react";
import { ThreefoldKnotLogo } from "@/components/VertexPrimitives";
import { PresetSample } from "@/lib/presets";

function PresetSearchModal({
  presets,
  onSelectPreset,
  onClose,
}: {
  presets: PresetSample[];
  onSelectPreset: (preset: PresetSample) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const filteredPresets = presets.filter(
    (p) =>
      p.label.toLowerCase().includes(query.toLowerCase()) ||
      p.tagline.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Quick event preset launcher"
      className="no-print fixed inset-0 z-50 flex items-start justify-center bg-black/65 pt-20 px-4 animate-fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-xl border border-[var(--border-illustration)] bg-[var(--card)] shadow-2xl overflow-hidden animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 border-b border-[var(--border)] px-4 py-3">
          <Search className="h-4 w-4 text-[var(--muted-foreground)] shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to event preset or action…"
            className="w-full bg-transparent text-sm text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-mono px-1.5 py-0.5 rounded border border-[var(--border)] text-[var(--muted-foreground)] hover:text-[var(--foreground)] cursor-pointer"
          >
            ESC
          </button>
        </div>
        <div className="p-2 max-h-72 overflow-y-auto space-y-1">
          {filteredPresets.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                onSelectPreset(p);
                onClose();
              }}
              className="w-full flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left hover:bg-[var(--accent)] transition-colors cursor-pointer"
            >
              <div className="min-w-0">
                <p className="text-sm font-medium text-[var(--foreground)] truncate">{p.label}</p>
                <p className="text-xs text-[var(--muted-foreground)] truncate">{p.tagline}</p>
              </div>
              <span className="font-mono text-xs px-2 py-0.5 rounded bg-[var(--secondary)] border border-[var(--border)] text-[var(--foreground)] shrink-0">
                {p.badge}
              </span>
            </button>
          ))}
          {filteredPresets.length === 0 && (
            <p className="px-3 py-6 text-center text-xs text-[var(--muted-foreground)]">
              No matching presets. Press ESC and enter any custom event type.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function MobileNavDrawer({
  onClose,
  onRunDemo,
}: {
  onClose: () => void;
  onRunDemo: () => void;
}) {
  return (
    <div className="md:hidden border-t border-[var(--border)] bg-[var(--background)] px-4 py-3 space-y-1 animate-fade-in">
      {[
        { label: "Studio", href: "#studio" },
        { label: "Features", href: "#features" },
        { label: "Rule Matrix", href: "#rules" },
        { label: "FAQ", href: "#faq" },
        { label: "Wireframe Blueprint", href: "/wireframe" },
      ].map((item) => (
        <a
          key={item.label}
          href={item.href}
          onClick={onClose}
          className="flex min-h-11 items-center rounded-md px-3 text-sm font-medium text-[var(--muted-foreground)] hover:bg-[var(--accent)] hover:text-[var(--foreground)]"
        >
          {item.label}
        </a>
      ))}
      <button
        type="button"
        onClick={() => {
          onClose();
          onRunDemo();
        }}
        className="w-full flex min-h-11 items-center rounded-md px-3 text-sm font-medium text-[var(--foreground)] bg-[var(--secondary)] mt-1 cursor-pointer"
      >
        Run 1-Click College Fest Demo
      </button>
    </div>
  );
}

export function Header({
  presets,
  onSelectPreset,
  onPlanClick,
  onRunDemo,
}: {
  presets: PresetSample[];
  onSelectPreset: (preset: PresetSample) => void;
  onPlanClick: () => void;
  onRunDemo: () => void;
}) {
  const [theme, setTheme] = useState<"dark" | "light">(() => {
    if (typeof window === "undefined") return "dark";
    try {
      const saved = localStorage.getItem("threefold_theme_v1");
      return saved === "light" ? "light" : "dark";
    } catch {
      return "dark";
    }
  });
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    document.documentElement.classList.toggle("light", theme === "light");
  }, [theme]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setSearchOpen(false);
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    try {
      localStorage.setItem("threefold_theme_v1", next);
    } catch {
      // ignore
    }
  };

  return (
    <>
      <header className="no-print sticky top-0 z-50 w-full border-b border-[var(--border)] bg-[var(--background)]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
          {/* Left brand */}
          <a
            href="#top"
            aria-label="Threefold Home"
            className="flex h-11 items-center gap-2.5 text-[var(--foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] rounded-md px-1"
          >
            <ThreefoldKnotLogo className="h-7 w-7 text-[var(--foreground)]" />
            <span className="font-semibold text-xl tracking-tight">
              Threefold
            </span>
          </a>

          {/* Center nav (Desktop) */}
          <nav
            aria-label="Main"
            className="hidden md:flex items-center justify-center gap-1"
          >
            {[
              { label: "Studio", href: "#studio" },
              { label: "Features", href: "#features" },
              { label: "Rule Matrix", href: "#rules" },
              { label: "FAQ", href: "#faq" },
              { label: "Wireframe", href: "/wireframe" },
            ].map((item) => (
              <a
                key={item.label}
                href={item.href}
                className="inline-flex h-9 items-center justify-center rounded-md px-3.5 py-1 text-sm font-medium text-[var(--muted-foreground)] hover:bg-[var(--accent)]/60 hover:text-[var(--foreground)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
              >
                {item.label}
              </a>
            ))}
          </nav>

          {/* Right controls */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              aria-label="Quick search presets (Ctrl+K)"
              title="Search presets (Ctrl+K)"
              onClick={() => setSearchOpen(true)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-md text-[var(--muted-foreground)] hover:bg-[var(--accent)]/60 hover:text-[var(--foreground)] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
            >
              <Search className="h-4 w-4" />
            </button>

            <button
              type="button"
              aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
              onClick={toggleTheme}
              className="inline-flex h-10 w-10 items-center justify-center rounded-md text-[var(--muted-foreground)] hover:bg-[var(--accent)]/60 hover:text-[var(--foreground)] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
            >
              {theme === "dark" ? (
                <Moon className="h-4 w-4" />
              ) : (
                <Sun className="h-4 w-4" />
              )}
            </button>

            <button
              type="button"
              onClick={onRunDemo}
              className="hidden sm:inline-flex h-9 items-center justify-center rounded-md px-3 text-sm font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
            >
              Run demo
            </button>

            <button
              type="button"
              onClick={onPlanClick}
              className="inline-flex h-9 items-center justify-center rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)] px-4 text-sm font-medium hover:opacity-90 active:scale-[0.98] transition-[opacity,transform] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
            >
              Get Started
            </button>

            <button
              type="button"
              aria-label="Toggle menu"
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="md:hidden inline-flex h-11 w-11 items-center justify-center rounded-md text-[var(--muted-foreground)] hover:bg-[var(--accent)]/60 hover:text-[var(--foreground)] cursor-pointer"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <MobileNavDrawer
            onClose={() => setMobileMenuOpen(false)}
            onRunDemo={onRunDemo}
          />
        )}
      </header>

      {searchOpen && (
        <PresetSearchModal
          presets={presets}
          onSelectPreset={onSelectPreset}
          onClose={() => setSearchOpen(false)}
        />
      )}
    </>
  );
}
