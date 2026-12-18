import { toast } from "sonner";
import { useAuth } from "./hooks/useAuth";

import {
  Link,
  useNavigate,
  useSearchParams,
  useLocation,
} from "react-router-dom";
import { z } from "zod";
import { Logo, Password, ThemeToggle, useAction } from "./ui";
import { auth, mock } from "./auth";
const titles: Record<string, string> = {
  login: "Welcome back",
  register: "Create account",
  verify: "Verify email",
  forgot: "Forgot password",
  reset: "Reset password",
  "new-password": "Set new password",
  settings: "Profile",
};
export default function Account() {
  const p = useLocation().pathname.slice(1),
    [params] = useSearchParams(),
    nav = useNavigate(),
    { user, refresh, logout, login: signIn, loading } = useAuth(),
    { run, busy, feedback } = useAction();
  const settings = p === "settings",
    login = p === "login",
    profile = settings || p === "register",
    code = p === "verify" || p === "reset",
    next = params.get("next") || "/dashboard",
    q = "?next=" + encodeURIComponent(next);
  return (
    <main className="narrow">
      {!settings && (
        <div className="between">
          <Logo />
          <ThemeToggle />
        </div>
      )}
      <section className="card">
        <h2>{titles[p]}</h2>
        {mock && !settings && (
          <p>
            Use fictional data only.{" "}
            {login
              ? "Demo: demo@example.com / Winter123!"
              : code
                ? "Demo code: 123456"
                : "Accounts reset on reload."}
          </p>
        )}
        {code && <p>Enter the six-digit code sent to your email.</p>}
        <form
          onSubmit={(ev) => {
            ev.preventDefault();
            const d = Object.fromEntries(
              new FormData(ev.currentTarget),
            ) as Record<string, string>;
            run(
              async () => {
                const email = d.email.trim().toLowerCase(),
                  suffix = q + "&email=" + encodeURIComponent(email);
                if (!z.email().safeParse(email).success)
                  throw Error("Enter a valid email address");
                if (
                  d.password &&
                  !login &&
                  !z.string().min(8).max(256).safeParse(d.password).success
                )
                  throw Error("Use 8 to 256 characters for your password");
                if (
                  d.password &&
                  d.confirm !== undefined &&
                  d.password !== d.confirm
                )
                  throw Error("Passwords do not match");
                if (profile) {
                  if (
                    !z.string().trim().min(1).safeParse(d.name).success ||
                    (mock && settings && !d.city.trim())
                  )
                    throw Error("Enter your full name");
                  const info = {
                    email,
                    name: d.name.trim(),
                    city: d.city?.trim() ?? "",
                    reminders: !!d.reminders || !settings,
                  };
                  if (settings) {
                    if (!user) throw Error("Sign in again");
                    await auth.update({ ...user, ...info });
                    await refresh();
                    return;
                  }
                  const step = await auth.register(info, d.password);
                  toast.success(
                    step === "verify"
                      ? "Check your email for a verification code."
                      : "Account created. Sign in to continue.",
                  );
                  nav("/" + step + suffix);
                } else if (login) {
                  const step = await signIn(email, d.password);
                  if (step !== "signedIn") {
                    toast.info(
                      step === "verify"
                        ? "Verify your email to continue."
                        : "Reset your password to continue.",
                    );
                    nav("/" + step + suffix);
                    return;
                  }
                  toast.success("Signed in");
                  nav(/^\/(?![\/\\])/.test(next) ? next : "/dashboard", {
                    replace: true,
                  });
                } else if (p === "new-password") {
                  await auth.finishChallenge(d.password);
                  await refresh();
                  toast.success("Password updated");
                  nav("/dashboard", { replace: true });
                } else if (p === "forgot") {
                  await auth.forgot(email);
                  toast.success("Check your email for a reset code.");
                  nav("/reset" + suffix);
                } else {
                  if (p === "verify") await auth.verify(email, d.code);
                  else await auth.reset(email, d.code, d.password);
                  toast.success(
                    p === "verify"
                      ? "Email verified. Sign in to continue."
                      : "Password reset. Sign in with your new password.",
                  );
                  nav("/login" + suffix);
                }
              },
              settings ? "Profile saved" : "",
            );
          }}
        >
          {profile && (
            <>
              <label>
                Full name
                <input
                  name="name"
                  required
                  maxLength={80}
                  defaultValue={user?.name}
                />
              </label>
              {settings && mock && (
                <label>
                  City
                  <input
                    name="city"
                    required
                    maxLength={80}
                    defaultValue={user?.city}
                  />
                </label>
              )}
            </>
          )}
          <label>
            Email address
            <input
              type="email"
              name="email"
              required
              readOnly={settings || p === "new-password"}
              defaultValue={
                settings
                  ? user?.email
                  : (params.get("email") ??
                    (mock && login ? "demo@example.com" : ""))
              }
            />
          </label>
          {code && (
            <label>
              Verification code
              <input
                required
                name="code"
                autoComplete="one-time-code"
                inputMode="numeric"
                pattern="[0-9]{6}"
              />
            </label>
          )}
          {!settings && p !== "forgot" && p !== "verify" && (
            <>
              <Password
                name="password"
                label={p === "new-password" ? "New password" : "Password"}
              />
              {!login && <Password name="confirm" label="Confirm password" />}
            </>
          )}
          {settings && mock && (
            <label>
              <input
                type="checkbox"
                name="reminders"
                defaultChecked={user?.reminders}
              />{" "}
              Email reminders
            </label>
          )}
          {code && (
            <button
              type="button"
              className="small"
              disabled={busy}
              onClick={(ev) => {
                const form = ev.currentTarget.form!;
                const email = String(new FormData(form).get("email"))
                  .trim()
                  .toLowerCase();
                run(async () => {
                  if (!z.email().safeParse(email).success)
                    throw Error("Enter a valid email address");
                  if (p === "verify") await auth.resend(email);
                  else await auth.forgot(email);
                  const input = form.elements.namedItem(
                    "code",
                  ) as HTMLInputElement;
                  input.value = "";
                  input.focus();
                }, "New code sent. Check your email.");
              }}
            >
              Resend code
            </button>
          )}
          <button disabled={busy || loading}>
            {settings
              ? "Save profile"
              : login
                ? "Login"
                : p === "forgot"
                  ? "Send reset code"
                  : titles[p]}
          </button>
        </form>
        {feedback}
        {!settings && (
          <div className="between">
            {login ? (
              <>
                <Link to={"/register" + q}>Create account</Link>
                <Link to={"/forgot" + q}>Forgot password?</Link>
              </>
            ) : (
              <Link to={"/login" + q}>Back to login</Link>
            )}
          </div>
        )}
      </section>
      {settings && (
        <section className="card">
          <div className="between">
            <h3>Theme</h3>
            <ThemeToggle />
          </div>
          <h3>Account security</h3>
          <form
            onSubmit={(ev) => {
              ev.preventDefault();
              const f = ev.currentTarget,
                d = new FormData(f);
              run(async () => {
                await auth.change(String(d.get("old")), String(d.get("new")));
                f.reset();
              }, "Password updated");
            }}
          >
            <Password name="old" label="Current password" />
            <Password name="new" label="New password" />
            <button disabled={busy}>Change password</button>
          </form>
          <button className="small" disabled={busy} onClick={logout}>
            Logout
          </button>
        </section>
      )}
    </main>
  );
}
