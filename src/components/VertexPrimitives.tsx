"use client";

import { useEffect, useRef, useState } from "react";

export function SectionDivider() {
  return (
    <div
      aria-hidden="true"
      className="relative h-10 md:h-12 w-full border-y border-dashed border-[var(--border)] vertex-hatch"
    >
      {/* Top-left crosshair */}
      <div className="vertex-crosshair left-0 top-0 -translate-x-[calc(50%+0.5px)] -translate-y-[calc(50%+0.5px)]" />
      {/* Top-right crosshair */}
      <div className="vertex-crosshair right-0 top-0 translate-x-[calc(50%+0.5px)] -translate-y-[calc(50%+0.5px)]" />
      {/* Bottom-left crosshair */}
      <div className="vertex-crosshair left-0 bottom-0 -translate-x-[calc(50%+0.5px)] translate-y-[calc(50%+0.5px)]" />
      {/* Bottom-right crosshair */}
      <div className="vertex-crosshair right-0 bottom-0 translate-x-[calc(50%+0.5px)] translate-y-[calc(50%+0.5px)]" />
    </div>
  );
}

export function DiamondDot({
  color,
  pulse = false,
}: {
  color: string;
  pulse?: boolean;
}) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block h-2 w-2 rotate-45 rounded-[1.5px] shrink-0 ${
        pulse ? "animate-pulse" : ""
      }`}
      style={{ backgroundColor: color }}
    />
  );
}

export function ThreefoldKnotLogo({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <g stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polygon points="16,3.5 27.5,23.5 4.5,23.5" strokeOpacity="0.32" />
        <circle cx="16" cy="10" r="5" />
        <circle cx="10.5" cy="19.5" r="5" />
        <circle cx="21.5" cy="19.5" r="5" />
      </g>
    </svg>
  );
}

export function Reveal({
  children,
  delayMs = 0,
  className = "",
}: {
  children: React.ReactNode;
  delayMs?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1, rootMargin: "0px 0px -40px 0px" }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{
        transitionDelay: `${delayMs}ms`,
        transitionDuration: "560ms",
        transitionTimingFunction: "var(--ease-out-expo)",
      }}
      className={`transition-[opacity,transform] will-change-[opacity,transform] ${
        visible
          ? "opacity-100 translate-y-0"
          : "opacity-0 translate-y-5"
      } ${className}`}
    >
      {children}
    </div>
  );
}
