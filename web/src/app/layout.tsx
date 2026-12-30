"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import Script from "next/script";
import { Jost, Courier_Prime } from "next/font/google";
import { Sun, Moon, LogOut, Mail } from "lucide-react";
import { getSavedTheme, saveTheme } from "@/lib/theme";
import "./globals.css";

// Self-hosted by next/font at build time (no request to Google from the
// browser). Each exposes a CSS variable that globals.css maps to the
// `font-sans` and `font-typed` Tailwind utilities.
const jost = Jost({ subsets: ["latin"], variable: "--font-jost", display: "swap" });
const courier = Courier_Prime({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-courier",
  display: "swap",
});

const GithubIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    {...props}
  >
    <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
    <path d="M9 18c-4.51 2-5-2-7-2" />
  </svg>
);

const LinkedinIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    {...props}
  >
    <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
    <rect width="4" height="12" x="2" y="9" />
    <circle cx="4" cy="4" r="2" />
  </svg>
);

// Runs before the first paint, so a dark-mode user never sees the light page
// fade to dark on load. The effect in RootLayout then syncs React's state.
const THEME_BOOT = `try{if(localStorage.getItem("theme")==="dark")document.documentElement.classList.add("dark")}catch(e){}`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [queryClient] = useState(() => new QueryClient());
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const pathname = usePathname();
  const router = useRouter();

  // Load initial theme
  useEffect(() => {
    const saved = getSavedTheme();
    setTheme(saved);
    if (saved === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, []);

  const toggleTheme = () => {
    const nextTheme = theme === "light" ? "dark" : "light";
    setTheme(nextTheme);
    saveTheme(nextTheme);
    if (nextTheme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  };

  const isLoginPage = pathname === "/login";

  function handleLogout() {
    localStorage.removeItem("token");
    router.push("/login");
  }

  return (
    // suppressHydrationWarning: THEME_BOOT may add "dark" before React hydrates
    <html lang="en" className={`${theme} ${jost.variable} ${courier.variable}`} suppressHydrationWarning>
      <head>
        <Script id="theme-boot" strategy="beforeInteractive">{THEME_BOOT}</Script>
      </head>
      <body className="min-h-screen flex flex-col font-sans bg-room text-ink">
        <QueryClientProvider client={queryClient}>
          {!isLoginPage && (
            <header className="w-full max-w-[1160px] mx-auto px-[18px] sm:px-8 py-3.5 sm:py-[18px] flex items-center justify-between">
              <button
                type="button"
                onClick={() => router.push("/")}
                className="flex items-center gap-[11px] text-[23px] font-semibold tracking-[-0.01em] cursor-pointer"
              >
                <i className="rc-logo" aria-hidden="true" />
                Recall
              </button>
              <div className="flex items-center gap-1">
                <button
                  onClick={toggleTheme}
                  className="rc-icon-btn"
                  aria-label={theme === "light" ? "Switch to dark mode" : "Switch to light mode"}
                >
                  {theme === "light" ? <Moon size={19} /> : <Sun size={19} />}
                </button>
                <button onClick={handleLogout} className="rc-icon-btn" aria-label="Log out">
                  <LogOut size={19} />
                </button>
              </div>
            </header>
          )}

          <div className="flex-1 flex flex-col w-full">
            {children}
          </div>

          {!isLoginPage && (
            <footer className="w-full max-w-[1160px] mx-auto px-[18px] sm:px-8 py-7 mt-6 border-t border-line flex flex-col sm:flex-row items-center justify-between gap-4 text-[14.5px] text-mute">
              <div>© 2026 Victor Fernandes · All rights reserved</div>
              <div className="flex items-center gap-1">
                <a href="https://linkedin.com" target="_blank" rel="noopener noreferrer" className="rc-icon-btn" aria-label="LinkedIn">
                  <LinkedinIcon className="w-[18px] h-[18px]" />
                </a>
                <a href="https://github.com" target="_blank" rel="noopener noreferrer" className="rc-icon-btn" aria-label="GitHub">
                  <GithubIcon className="w-[18px] h-[18px]" />
                </a>
                <a href="mailto:victor@example.com" className="rc-icon-btn" aria-label="Email">
                  <Mail size={18} />
                </a>
              </div>
            </footer>
          )}
        </QueryClientProvider>
      </body>
    </html>
  );
}
