import { createRoot } from "react-dom/client";
import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "sonner";
import { MotionConfig } from "framer-motion";
import { ErrorBoundary, LoadingSkeleton } from "./ui";
import { mock } from "./auth";
import { configureAmplify } from "./config/amplify";
import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
configureAmplify();
import "@fontsource-variable/inter";
import "./style.css";
const Landing = lazy(() => import("./Landing")),
  Account = lazy(() => import("./Account")),
  Layout = lazy(() => import("./Layout")),
  Dashboard = lazy(() => import("./Dashboard")),
  Create = lazy(() => import("./Create")),
  Join = lazy(() => import("./Join")),
  EventPage = lazy(() => import("./EventPage"));
function App() {
  return (
    <AuthProvider>
      <Toaster richColors />
      {mock && <div className="demo">Development · Mock mode</div>}
      <Suspense fallback={<LoadingSkeleton />}>
        <Routes>
          <Route path="/" element={<Landing />} />
          {[
            "login",
            "register",
            "verify",
            "forgot",
            "reset",
            "new-password",
          ].map((p) => (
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
      </Suspense>
    </AuthProvider>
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
