import { createRoot } from "react-dom/client";
import { lazy, Suspense, useState, useEffect, useContext } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  Outlet,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { Toaster, toast } from "sonner";
import { MotionConfig } from "framer-motion";
import { Session, ErrorBoundary, LoadingSkeleton } from "./ui";
import { auth, mock } from "./auth";
import type { Profile } from "./types";
import "@fontsource-variable/inter";
import "./style.css";
const Landing = lazy(() => import("./Landing")),
  Account = lazy(() => import("./Account")),
  Layout = lazy(() => import("./Layout")),
  Dashboard = lazy(() => import("./Dashboard")),
  Create = lazy(() => import("./Create")),
  Join = lazy(() => import("./Join")),
  EventPage = lazy(() => import("./EventPage"));
function ProtectedRoute() {
  const loc = useLocation();
  return useContext(Session).user ? (
    <Outlet />
  ) : (
    <Navigate
      replace
      to={"/login?next=" + encodeURIComponent(loc.pathname + loc.search)}
    />
  );
}
function App() {
  const [user, set] = useState<Profile | null>(null),
    [loading, wait] = useState(true),
    [dark, theme] = useState(() => localStorage.theme === "dark"),
    nav = useNavigate();
  async function refresh() {
    set(await auth.profile());
  }
  async function logout() {
    set(null);
    nav("/login");
    await auth
      .logout()
      .catch(() => toast.error("Unable to end remote session"));
  }
  useEffect(() => {
    refresh()
      .catch(() => set(null))
      .finally(() => wait(false));
    function expire() {
      set(null);
      void auth.logout().catch(() => undefined);
      toast.error("Session expired. Sign in again.");
    }
    window.addEventListener("expired", expire);
    return () => window.removeEventListener("expired", expire);
  }, []);
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.theme = dark ? "dark" : "light";
  }, [dark]);
  return (
    <Session.Provider
      value={{ user, refresh, logout, dark, toggle: () => theme(!dark) }}
    >
      <Toaster richColors />
      {mock && <div className="demo">Development · Mock mode</div>}
      <Suspense fallback={<LoadingSkeleton />}>
        {loading ? (
          <LoadingSkeleton />
        ) : (
          <Routes>
            <Route path="/" element={<Landing />} />
            {["login", "register", "verify", "forgot", "reset"].map((p) => (
              <Route key={p} path={p} element={<Account key={p} />} />
            ))}
            <Route element={<ProtectedRoute />}>
              <Route element={<Layout />}>
                {["dashboard", "exchanges", "notifications"].map((p) => (
                  <Route key={p} path={p} element={<Dashboard />} />
                ))}
                <Route path="settings" element={<Account />} />
                <Route path="create" element={<Create />} />
                <Route path="join" element={<Join />} />
                <Route path="events/:id/:tab?" element={<EventPage />} />
                {["wishlist", "assignment", "tracking"].map((p) => (
                  <Route key={p} path={p} element={<Dashboard />} />
                ))}
              </Route>
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        )}
      </Suspense>
    </Session.Provider>
  );
}
createRoot(document.getElementById("root")!).render(
  <ErrorBoundary>
    <BrowserRouter>
      <MotionConfig reducedMotion="user">
        <App />
      </MotionConfig>
    </BrowserRouter>
  </ErrorBoundary>,
);
