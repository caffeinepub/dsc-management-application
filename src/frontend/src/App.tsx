import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Toaster } from "@/components/ui/sonner";
import { Loader2, LogIn, Shield } from "lucide-react";
import { ThemeProvider } from "next-themes";
import React, { useEffect, useState } from "react";
import DscDashboard from "./components/DscDashboard";
import Layout from "./components/Layout";
import { useActor } from "./hooks/useActor";
import { useInternetIdentity } from "./hooks/useInternetIdentity";

const DSC_ICON =
  "/assets/generated/dsc-manager-icon-transparent.dim_256x256.png";

class ErrorBoundary extends React.Component<
  { children: React.ReactNode; fallback?: React.ReactNode },
  { hasError: boolean; error: Error | null }
> {
  constructor(props: {
    children: React.ReactNode;
    fallback?: React.ReactNode;
  }) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }
  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error("App ErrorBoundary caught:", error, info);
  }
  render() {
    if (this.state.hasError) {
      return (
        this.props.fallback || (
          <div className="min-h-screen flex items-center justify-center bg-white text-black p-8">
            <div className="max-w-md text-center space-y-4">
              <h1 className="text-2xl font-bold text-red-600">
                Something went wrong
              </h1>
              <p className="text-gray-600 text-sm">
                {this.state.error?.message || "An unexpected error occurred."}
              </p>
              <button
                type="button"
                onClick={() => {
                  this.setState({ hasError: false, error: null });
                  window.location.reload();
                }}
                className="px-4 py-2 bg-blue-700 text-white rounded-md text-sm font-medium hover:bg-blue-800 transition-colors"
              >
                Reload Page
              </button>
            </div>
          </div>
        )
      );
    }
    return this.props.children;
  }
}

function LoginScreen() {
  const { login, isLoggingIn, isInitializing } = useInternetIdentity();

  return (
    <div className="min-h-screen flex flex-col md:flex-row">
      {/* Left decorative panel */}
      <div className="hidden md:flex md:w-1/2 bg-gradient-to-br from-blue-900 via-blue-800 to-slate-900 items-center justify-center p-10">
        <div className="max-w-sm text-center space-y-8">
          <img
            src={DSC_ICON}
            alt="DSC Manager"
            className="w-40 h-40 mx-auto rounded-3xl shadow-2xl object-cover"
          />
          <div className="text-white space-y-3">
            <h2 className="text-3xl font-extrabold tracking-tight">
              DSC Management Portal
            </h2>
            <p className="text-blue-200 text-sm leading-relaxed">
              Securely manage your clients' Digital Signature Certificates —
              track issuance, expiry, Inward/Outward movements, and send
              professional email notifications.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-4 text-center">
            {["Track DSCs", "Email Alerts", "Excel Reports"].map((f) => (
              <div key={f} className="bg-white/10 rounded-xl p-3">
                <p className="text-white text-xs font-semibold">{f}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right login panel */}
      <div className="flex flex-1 flex-col items-center justify-center bg-white px-6 py-12">
        <div className="w-full max-w-sm space-y-8">
          <div className="flex flex-col items-center gap-4">
            <img
              src={DSC_ICON}
              alt="DSC Manager Icon"
              className="h-24 w-24 rounded-2xl shadow-xl object-cover"
            />
            <div className="text-center">
              <h1 className="text-3xl font-extrabold text-gray-900 leading-tight">
                DSC Manager
              </h1>
              <p className="text-sm text-gray-500 mt-1">
                Digital Signature Certificate Portal
              </p>
            </div>
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-sm text-blue-800 text-center">
            <Shield className="h-5 w-5 inline-block mr-1 mb-0.5 text-blue-600" />
            Each user's records are <strong>completely private</strong>.<br />
            No password required — sign in with Google, Apple, or Microsoft.
          </div>

          <Button
            className="w-full bg-blue-700 hover:bg-blue-800 text-white font-semibold rounded-xl py-4 text-base gap-2 shadow-lg"
            onClick={login}
            disabled={isLoggingIn || isInitializing}
            data-ocid="login.submit_button"
          >
            {isLoggingIn || isInitializing ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <LogIn className="h-5 w-5" />
            )}
            {isLoggingIn ? "Signing In…" : "Sign In — No Password Needed"}
          </Button>

          <p className="text-xs text-gray-400 text-center leading-relaxed">
            Uses Internet Identity — choose Google, Apple, or Microsoft. Your
            DSC records are private and visible only to you.
          </p>
        </div>
      </div>
    </div>
  );
}

function NameEntryScreen({ onSaved }: { onSaved: (name: string) => void }) {
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const { actor } = useActor();

  const handleSave = async () => {
    if (!name.trim()) {
      setError("Please enter your name.");
      return;
    }
    setSaving(true);
    try {
      if (actor) {
        await actor.saveCallerUserProfile({ name: name.trim() });
      }
    } catch (e) {
      console.warn("Backend name save failed, using localStorage fallback:", e);
    } finally {
      localStorage.setItem("dsc_user_name", name.trim());
      onSaved(name.trim());
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-white px-6">
      <div className="w-full max-w-sm bg-white rounded-2xl shadow-xl p-8 space-y-6">
        <div className="flex flex-col items-center gap-3">
          <img
            src={DSC_ICON}
            alt="DSC Manager"
            className="h-16 w-16 rounded-xl shadow-md object-cover"
          />
          <h1 className="text-2xl font-bold text-gray-900">Welcome!</h1>
          <p className="text-sm text-gray-500 text-center">
            Enter your name to get started.
          </p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="user-name" className="text-black font-medium">
            Your Name
          </Label>
          <Input
            id="user-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSave()}
            placeholder="Enter your full name"
            className="text-black bg-white border-gray-300"
            autoFocus
          />
          {error && <p className="text-red-600 text-sm">{error}</p>}
        </div>
        <Button
          className="w-full bg-blue-700 hover:bg-blue-800 text-white font-semibold rounded-lg py-3"
          onClick={handleSave}
          disabled={saving}
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            "Get Started"
          )}
        </Button>
      </div>
    </div>
  );
}

function AppInner() {
  const { identity, isInitializing, clear } = useInternetIdentity();
  const { actor, isFetching } = useActor();
  const [userName, setUserName] = useState<string | null>(null);
  const [nameChecked, setNameChecked] = useState(false);

  const isLoggedIn = !!identity && !identity.getPrincipal().isAnonymous();

  useEffect(() => {
    if (!isLoggedIn) {
      setNameChecked(false);
      setUserName(null);
      return;
    }
    if (!actor || isFetching) return;

    let cancelled = false;
    (async () => {
      try {
        const profile = await actor.getCallerUserProfile();
        if (cancelled) return;
        if (profile?.name) {
          setUserName(profile.name);
          localStorage.setItem("dsc_user_name", profile.name);
        } else {
          // fallback to localStorage
          const saved = localStorage.getItem("dsc_user_name");
          setUserName(saved || null);
        }
      } catch {
        const saved = localStorage.getItem("dsc_user_name");
        setUserName(saved || null);
      } finally {
        if (!cancelled) setNameChecked(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isLoggedIn, actor, isFetching]);

  if (isInitializing) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <Loader2 className="h-10 w-10 animate-spin text-blue-700" />
      </div>
    );
  }

  if (!isLoggedIn) {
    return <LoginScreen />;
  }

  if (!nameChecked || isFetching) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <Loader2 className="h-10 w-10 animate-spin text-blue-700" />
      </div>
    );
  }

  if (!userName) {
    return <NameEntryScreen onSaved={(n) => setUserName(n)} />;
  }

  return (
    <Layout
      userName={userName}
      onLogout={() => {
        localStorage.removeItem("dsc_user_name");
        setUserName(null);
        clear();
      }}
    >
      <ErrorBoundary>
        <DscDashboard />
      </ErrorBoundary>
    </Layout>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider attribute="class" defaultTheme="light" enableSystem>
        <ErrorBoundary>
          <AppInner />
        </ErrorBoundary>
        <Toaster />
      </ThemeProvider>
    </ErrorBoundary>
  );
}
