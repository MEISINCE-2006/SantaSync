import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { LoadingSkeleton } from "../ui";
export default function ProtectedRoute() {
  const { isAuthenticated, loading } = useAuth(),
    loc = useLocation();
  if (loading) return <LoadingSkeleton />;
  return isAuthenticated ? (
    <Outlet />
  ) : (
    <Navigate
      replace
      to={"/login?next=" + encodeURIComponent(loc.pathname + loc.search)}
    />
  );
}
