import {
  createContext,
  useEffect,
  useState,
  useRef,
  type ReactNode,
} from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { auth } from "../auth";
import type { AuthState, Profile } from "../types/auth";
export const AuthContext = createContext<AuthState | null>(null);
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Profile | null>(null),
    [loading, setLoading] = useState(true),
    [dark, setDark] = useState(() => localStorage.theme === "dark");
  const version = useRef(0),
    ending = useRef(false),
    navigate = useNavigate();
  async function refresh() {
    const request = ++version.current;
    const profile = await auth.profile();
    if (request === version.current) {
      setUser(profile);
      if (!profile && user) toast.error("Session expired. Sign in again.");
    }
  }
  async function login(email: string, password: string) {
    const step = await auth.login(email, password);
    if (step === "signedIn") {
      try {
        const profile = await auth.profile();
        if (!profile)
          throw Error("Could not retrieve your account. Please sign in again.");
        ++version.current;
        setUser(profile);
      } catch (error) {
        await auth.logout().catch(() => undefined);
        throw error;
      }
    }
    return step;
  }
  async function end(expired: boolean) {
    if (ending.current) return;
    ending.current = true;
    ++version.current;
    setUser(null);
    if (expired) toast.error("Session expired. Sign in again.");
    else navigate("/login", { replace: true });
    try {
      await auth.logout();
      if (!expired) toast.success("Signed out");
    } catch {
      toast.error("Could not complete sign out. Please try again.");
    } finally {
      ending.current = false;
    }
  }
  useEffect(() => {
    refresh()
      .catch(() =>
        toast.error(
          "Unable to restore your session. Check your connection and Cognito configuration.",
        ),
      )
      .finally(() => setLoading(false));
    function expire() {
      void end(true);
    }
    window.addEventListener("expired", expire);
    return () => window.removeEventListener("expired", expire);
  }, []);
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.theme = dark ? "dark" : "light";
  }, [dark]);
  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        loading,
        login,
        refresh,
        logout: () => end(false),
        dark,
        toggle: () => setDark((d) => !d),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
