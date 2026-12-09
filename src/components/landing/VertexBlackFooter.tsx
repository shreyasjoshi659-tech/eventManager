"use client";

import { DiamondDot, ThreefoldKnotLogo } from "@/components/VertexPrimitives";
import type { PresetSample } from "@/lib/presets";

/** Full-bleed pure black footer with live deployment link and presets. */
export function VertexBlackFooter({
  presets,
  onSelectPreset,
}: {
  presets: PresetSample[];
  onSelectPreset: (preset: PresetSample) => void;
}) {
  return (
    <footer className="no-print bg-black text-neutral-100 relative flex min-h-[36svh] w-full flex-col justify-between border-t border-[#242424]">
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 py-14 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-8">
        <div className="col-span-2 sm:col-span-3 lg:col-span-1 space-y-3">
          <a href="#top" className="inline-flex items-center gap-2.5 text-white">
            <ThreefoldKnotLogo className="h-7 w-7 text-white" />
            <span className="font-semibold text-xl tracking-tight">Threefold</span>
          </a>
          <p className="text-xs text-neutral-400 leading-relaxed max-w-xs">
            Mastermind, Workhorse, and Devil’s Advocate plan, build, and audit your
            Schedule, Budget split, and Checklist before event day.
          </p>
        </div>

        <div className="space-y-2.5">
          <h2 className="text-xs font-mono uppercase tracking-wider text-neutral-400">
            Platform
          </h2>
          <ul className="space-y-2 text-sm text-neutral-300">
            <li>
              <a href="#studio" className="hover:text-white transition-colors">
                Event Brief Studio
              </a>
            </li>
            <li>
              <a href="#features" className="hover:text-white transition-colors">
                3-Agent Architecture
              </a>
            </li>
            <li>
              <a href="#rules" className="hover:text-white transition-colors">
                Rule Matrix
              </a>
            </li>
            <li>
              <a href="#faq" className="hover:text-white transition-colors">
                FAQ
              </a>
            </li>
          </ul>
        </div>

        <div className="space-y-2.5">
          <h2 className="text-xs font-mono uppercase tracking-wider text-neutral-400">
            Presets
          </h2>
          <ul className="space-y-2 text-sm text-neutral-300">
            {presets.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => onSelectPreset(p)}
                  className="hover:text-white transition-colors cursor-pointer text-left"
                >
                  {p.label} ({p.badge})
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-2.5">
          <h2 className="text-xs font-mono uppercase tracking-wider text-neutral-400">
            Agents
          </h2>
          <ul className="space-y-2 text-sm text-neutral-300">
            <li className="flex items-center gap-2">
              <DiamondDot color="#60A5FA" />
              <span>Mastermind (0.4)</span>
            </li>
            <li className="flex items-center gap-2">
              <DiamondDot color="#F59E0B" />
              <span>Workhorse (0.7)</span>
            </li>
            <li className="flex items-center gap-2">
              <DiamondDot color="#FB7185" />
              <span>Devil’s Advocate (0.2)</span>
            </li>
          </ul>
        </div>

        <div className="space-y-2.5">
          <h2 className="text-xs font-mono uppercase tracking-wider text-neutral-400">
            Repository &amp; Health
          </h2>
          <ul className="space-y-2 text-sm text-neutral-300">
            <li>
              <a href="/wireframe" className="hover:text-white transition-colors">
                Interactive Wireframe
              </a>
            </li>
            <li>
              <a href="/api/health" className="font-mono text-xs hover:text-white transition-colors">
                GET /api/health
              </a>
            </li>
            <li>
              <a
                href="https://github.com/shreyasjoshi659-tech/eventManager"
                target="_blank"
                rel="noreferrer"
                className="hover:text-white transition-colors"
              >
                GitHub Repo
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-neutral-900">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-neutral-400">
          <p>© 2026 Threefold (Agent Trio) · PromptWars × Syntax Squad</p>
          <p className="font-mono">
            Live App: https://github.com/shreyasjoshi659-tech/eventManager
          </p>
        </div>
      </div>
    </footer>
  );
}
