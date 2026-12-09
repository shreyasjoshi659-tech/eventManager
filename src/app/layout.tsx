import type { Metadata } from "next";
import { Geist, Geist_Mono, Newsreader } from "next/font/google";
import "./globals.css";

const geist = Geist({
  subsets: ["latin"],
  variable: "--font-geist",
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
});

const newsreader = Newsreader({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-editorial",
});

export const metadata: Metadata = {
  title: "Threefold — AI-Native Event Orchestration by Three Agents",
  description:
    "Mastermind plans, Workhorse builds, and Devil's Advocate audits your event schedule, INR budget split, and execution checklist in real time.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geist.variable} ${geistMono.variable} ${newsreader.variable} dark`}
      suppressHydrationWarning
    >
      <body className="relative flex min-h-svh flex-col overflow-x-hidden antialiased bg-[var(--background)] text-[var(--foreground)] font-sans selection:bg-[var(--accent)] selection:text-[var(--foreground)]">
        {children}
      </body>
    </html>
  );
}
