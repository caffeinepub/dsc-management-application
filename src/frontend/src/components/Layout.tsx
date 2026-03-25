import { Button } from "@/components/ui/button";
import { usePwaInstall } from "@/hooks/usePwaInstall";
import { Download, LogOut, Monitor, Moon, Sun, User } from "lucide-react";
import { useTheme } from "next-themes";
import type React from "react";

const DSC_ICON =
  "/assets/generated/dsc-manager-icon-transparent.dim_256x256.png";

interface LayoutProps {
  children: React.ReactNode;
  userName?: string;
  onLogout?: () => void;
}

export default function Layout({ children, userName, onLogout }: LayoutProps) {
  const { theme, setTheme } = useTheme();
  const { isInstallable, isInstalled, install } = usePwaInstall();

  const appId = encodeURIComponent(
    typeof window !== "undefined" ? window.location.hostname : "dsc-manager",
  );

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <header className="sticky top-0 z-50 bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 shadow-2xl">
        <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
                className="flex-shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 rounded-xl"
                aria-label="Scroll to top"
              >
                <img
                  src={DSC_ICON}
                  alt="DSC Manager"
                  className="h-10 w-10 rounded-xl object-cover shadow-md hover:shadow-lg transition-shadow"
                />
              </button>
              <div>
                <h1 className="text-base font-bold text-white leading-tight tracking-tight">
                  DSC Manager
                </h1>
                <p className="text-xs text-blue-300 leading-tight hidden sm:block">
                  Digital Signature Certificate Portal
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {userName && (
                <div className="hidden sm:flex items-center gap-1.5 text-sm text-white bg-white/10 backdrop-blur-sm px-3 py-1.5 rounded-lg border border-white/20">
                  <User className="h-3.5 w-3.5 text-blue-300" />
                  <span className="font-medium max-w-[140px] truncate">
                    {userName}
                  </span>
                </div>
              )}

              <Button
                variant="ghost"
                size="icon"
                onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                aria-label="Toggle theme"
                className="h-9 w-9 text-white hover:text-white hover:bg-white/10"
              >
                {theme === "dark" ? (
                  <Sun className="h-4 w-4" />
                ) : (
                  <Moon className="h-4 w-4" />
                )}
              </Button>

              {onLogout && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onLogout}
                  className="text-white/80 hover:text-white hover:bg-white/10 gap-1.5"
                  aria-label="Logout"
                >
                  <LogOut className="h-4 w-4" />
                  <span className="hidden sm:inline">Logout</span>
                </Button>
              )}

              {isInstallable && (
                <Button
                  size="sm"
                  onClick={install}
                  className="bg-emerald-500 hover:bg-emerald-400 text-white gap-1.5 shadow-lg border-0"
                >
                  <Download className="h-4 w-4" />
                  <span className="hidden sm:inline">Install App</span>
                </Button>
              )}

              {isInstalled && (
                <div className="hidden sm:flex items-center gap-1.5 text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-1 rounded-lg">
                  <Monitor className="h-3.5 w-3.5" />
                  Installed ✓
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full">{children}</main>

      <footer className="border-t border-border bg-card mt-auto">
        <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-muted-foreground">
            <p>
              © {new Date().getFullYear()} DSC Manager. All rights reserved.
            </p>
            <p>
              Built with <span className="text-destructive">♥</span> using{" "}
              <a
                href={`https://caffeine.ai/?utm_source=Caffeine-footer&utm_medium=referral&utm_content=${appId}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary hover:underline font-medium"
              >
                caffeine.ai
              </a>
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
