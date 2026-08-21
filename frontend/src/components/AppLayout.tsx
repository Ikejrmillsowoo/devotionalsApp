import { type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../lib/AuthContext";

export default function AppLayout({ children }: { children: ReactNode }) {
  const { user, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const initials = (user?.displayName ?? user?.email ?? "?")
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="min-h-screen bg-brand-50">
      <header className="border-b border-brand-200/70 bg-white/70 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-6 py-4">
          <Link to="/" className="font-display text-xl text-brand-800">
            Daily Focus
          </Link>
          <nav className="flex items-center gap-6">
            <Link
              to="/"
              className={`text-sm font-medium transition-colors ${
                location.pathname === "/" ? "text-brand-700" : "text-stone-500 hover:text-brand-600"
              }`}
            >
              Today
            </Link>
            <Link
              to="/preferences"
              className={`text-sm font-medium transition-colors ${
                location.pathname === "/preferences" ? "text-brand-700" : "text-stone-500 hover:text-brand-600"
              }`}
            >
              Preferences
            </Link>
            <div className="flex items-center gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-200 text-xs font-semibold text-brand-800">
                {initials}
              </div>
              <button
                onClick={async () => {
                  await signOut();
                  navigate("/login");
                }}
                className="text-sm font-medium text-stone-500 hover:text-brand-600"
              >
                Sign out
              </button>
            </div>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-6 py-10">{children}</main>
    </div>
  );
}
