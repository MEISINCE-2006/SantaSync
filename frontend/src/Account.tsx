import { useContext } from "react";
import {
  Link,
  useNavigate,
  useSearchParams,
  useLocation,
} from "react-router-dom";
import { z } from "zod";
import { Session, Logo, Password, ThemeToggle, useAction } from "./ui";
import { auth, mock } from "./auth";
const titles: Record<string, string> = {
  login: "Welcome back",
  register: "Create account",
  verify: "Verify email",
  forgot: "Forgot password",
  reset: "Reset password",
  settings: "Profile",
};
export default function Account() {
  const p = useLocation().pathname.slice(1),
    [params] = useSearchParams(),
    nav = useNavigate(),
    { user, refresh, logout } = useContext(Session),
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
                if (
                  d.password &&
                  d.confirm !== undefined &&
                  d.password !== d.confirm
                )
                  throw Error("Passwords do not match");
                if (profile) {
                  if (
                    !z.string().trim().min(1).safeParse(d.name).success ||
                    !d.city.trim()
                  )
                    throw Error("Enter name and city");
                  const info = {
                    email,
                    name: d.name.trim(),
                    city: d.city.trim(),
                    reminders: !!d.reminders || !settings,
                  };
                  if (settings) {
                    await auth.update(info);
                    await refresh();
                    return;
                  }
                  await auth.register(info, d.password);
                  nav("/verify" + suffix);
                } else if (login) {
                  await auth.login(email, d.password);
                  await refresh();
                  nav(/^\/(?![\/\\])/.test(next) ? next : "/dashboard", {
                    replace: true,
                  });
                } else if (p === "forgot") {
                  await auth.forgot(email);
                  nav("/reset" + suffix);
                } else {
                  if (p === "verify") await auth.verify(email, d.code);
                  else await auth.reset(email, d.code, d.password);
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
              <label>
                City
                <input
                  name="city"
                  required
                  maxLength={80}
                  defaultValue={user?.city}
                />
              </label>
            </>
          )}
          <label>
            Email address
            <input
              type="email"
              name="email"
              required
              readOnly={settings}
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
                inputMode="numeric"
                pattern="[0-9]{6}"
              />
            </label>
          )}
          {!settings && p !== "forgot" && p !== "verify" && (
            <>
              <Password name="password" label="Password" />
              {!login && <Password name="confirm" label="Confirm password" />}
            </>
          )}
          {settings && (
            <label>
              <input
                type="checkbox"
                name="reminders"
                defaultChecked={user?.reminders}
              />{" "}
              Email reminders
            </label>
          )}
          <button disabled={busy}>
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
          <button className="small" onClick={logout}>
            Logout
          </button>
        </section>
      )}
    </main>
  );
}
