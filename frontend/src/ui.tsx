import { useAuth } from "./hooks/useAuth";
import { Component, useState, useEffect, useRef, type ReactNode } from "react";
import { Gift, Moon, Sun, Eye, EyeOff, LoaderCircle, Copy } from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import type { Exchange } from "./types";

export function ThemeToggle() {
  const { dark, toggle } = useAuth();
  return (
    <button className="icon" aria-label="Switch theme" onClick={toggle}>
      {dark ? <Sun /> : <Moon />}
    </button>
  );
}
export function Logo() {
  return (
    <Link to="/" className="logo">
      <Gift />
      SantaSync
    </Link>
  );
}
export function LoadingSkeleton() {
  return (
    <div role="status" aria-label="Loading" className="loading">
      <div className="h-6 w-1/3 rounded bg-current opacity-10" />
      <div className="mt-4 h-4 rounded bg-current opacity-10" />
      <div className="mt-3 h-4 w-2/3 rounded bg-current opacity-10" />
    </div>
  );
}
export function EmptyState({ children }: { children: ReactNode }) {
  return (
    <div className="empty">
      <Gift size={44} />
      {children}
    </div>
  );
}
export function useData<T>(fetcher: () => Promise<T>, key = "") {
  const [version, reload] = useState(0),
    [result, set] = useState<{ key: string; data?: T; error?: string }>({
      key,
    });
  useEffect(() => {
    let active = true;
    fetcher()
      .then((data) => {
        if (active) set({ key, data });
      })
      .catch((e) => {
        if (active) set({ key, error: e.message });
      });
    return () => {
      active = false;
    };
  }, [key, version]);
  const retry = () => reload((v) => v + 1);
  return {
    data: key === result.key ? result.data : undefined,
    retry,
    loading: result.error ? (
      <div role="alert">
        {result.error} <button onClick={retry}>Retry</button>
      </div>
    ) : (
      <LoadingSkeleton />
    ),
  };
}
export function useAction() {
  const [busy, set] = useState(false),
    [error, fail] = useState("");
  async function run(fn: () => Promise<unknown>, message = "") {
    if (busy) return;
    set(true);
    fail("");
    try {
      await fn();
      if (message) toast.success(message);
    } catch (e) {
      fail(e instanceof Error ? e.message : "Request failed");
    } finally {
      set(false);
    }
  }
  return {
    busy,
    run,
    feedback: (
      <>
        {busy && <LoaderCircle className="animate-spin" aria-label="Working" />}
        {error && <p role="alert">{error}</p>}
      </>
    ),
  };
}
export function Password({ label, name }: { label: string; name: string }) {
  const [show, set] = useState(false);
  return (
    <div>
      <label>
        {label}
        <input
          name={name}
          required
          minLength={8}
          maxLength={256}
          autoComplete={
            name === "old"
              ? "current-password"
              : name === "new" || name === "confirm"
                ? "new-password"
                : undefined
          }
          type={show ? "text" : "password"}
        />
      </label>
      <button className="small" type="button" onClick={() => set(!show)}>
        {show ? <EyeOff /> : <Eye />}
        {show ? "Hide" : "Show"} {label.toLowerCase()}
      </button>
    </div>
  );
}
export function ConfirmationModal({
  title,
  confirm,
  close,
}: {
  title: string;
  confirm: () => void;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog ref={ref} aria-label={title} onCancel={close}>
      <h3>{title}</h3>
      <div className="row">
        <button className="outline" onClick={close}>
          Cancel
        </button>
        <button
          onClick={() => {
            close();
            confirm();
          }}
        >
          Confirm
        </button>
      </div>
    </dialog>
  );
}
export function CountdownTimer({ date }: { date: string }) {
  const [now, set] = useState(Date.now);
  useEffect(() => {
    const t = setInterval(() => set(Date.now()), 60000);
    return () => clearInterval(t);
  }, []);
  const d = new Date(date + "T00:00").getTime() - now;
  return (
    <span>
      {d <= 0
        ? "Exchange day reached"
        : Math.floor(d / 86400000) +
          "d " +
          Math.floor((d / 3600000) % 24) +
          "h " +
          Math.floor((d / 60000) % 60) +
          "m"}
    </span>
  );
}
export function Invite({ e }: { e: Exchange }) {
  const { run, feedback } = useAction();
  return (
    <section className="card">
      <h3>Invite participants</h3>
      <strong>{e.code}</strong>
      <div className="row">
        {["code", "link"].map((v, i) => (
          <button
            className="outline"
            key={v}
            onClick={() =>
              run(
                () =>
                  navigator.clipboard.writeText(
                    i ? location.origin + "/join?code=" + e.code : e.code!,
                  ),
                "Copied",
              )
            }
          >
            <Copy />
            Copy {v}
          </button>
        ))}
      </div>
      {feedback}
    </section>
  );
}
export class ErrorBoundary extends Component<{ children: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <button onClick={() => location.reload()}>
        Something went wrong. Reload
      </button>
    ) : (
      this.props.children
    );
  }
}
