import type { Profile } from "./types";
const env = import.meta.env;
export const mock =
  import.meta.env.DEV && import.meta.env.VITE_USE_MOCK === "true";
let configured = false;
async function amplify() {
  if (!env.VITE_USER_POOL_ID || !env.VITE_USER_POOL_CLIENT_ID)
    throw Error("Configure Cognito in your environment first.");
  const { Amplify } = await import("aws-amplify");
  if (!configured)
    Amplify.configure({
      Auth: {
        Cognito: {
          userPoolId: env.VITE_USER_POOL_ID,
          userPoolClientId: env.VITE_USER_POOL_CLIENT_ID,
        },
      },
    });
  configured = true;
  return import("aws-amplify/auth");
}
const demo: Profile = {
  name: "Aarav Mehta",
  email: "demo@example.com",
  city: "Mumbai",
  reminders: true,
};
const accounts = new Map(
  mock
    ? [[demo.email, { profile: demo, password: "Winter123!", verified: true }]]
    : [],
);
let current = "";
function check(code: string) {
  if (code !== "123456") throw Error("Incorrect verification code");
}
export const auth = {
  async token() {
    return mock
      ? ""
      : (
          await (await amplify()).fetchAuthSession()
        ).tokens?.accessToken.toString();
  },
  async profile(): Promise<Profile | null> {
    if (mock) return accounts.get(current)?.profile ?? null;
    const a = await amplify();
    if (!(await auth.token())) return null;
    const p = await a.fetchUserAttributes();
    return {
      name: p.name ?? "",
      email: p.email ?? "",
      city: p["custom:city"] ?? "",
      reminders: p["custom:reminders"] !== "false",
    };
  },
  async register(p: Profile, password: string) {
    if (mock) {
      if (accounts.has(p.email)) throw Error("Email already registered");
      accounts.set(p.email, { profile: p, password, verified: false });
      return;
    }
    await (
      await amplify()
    ).signUp({
      username: p.email,
      password,
      options: {
        userAttributes: { email: p.email, name: p.name, "custom:city": p.city },
      },
    });
  },
  async verify(username: string, confirmationCode: string) {
    if (mock) {
      check(confirmationCode);
      account(username).verified = true;
      return;
    }
    await (await amplify()).confirmSignUp({ username, confirmationCode });
  },
  async login(username: string, password: string) {
    if (mock) {
      const u = account(username);
      if (!u.verified || password !== u.password)
        throw Error("Verify your email and check your password");
      current = username;
      return;
    }
    const r = await (await amplify()).signIn({ username, password });
    if (!r.isSignedIn)
      throw Error("Additional sign-in step required: " + r.nextStep.signInStep);
  },
  async forgot(username: string) {
    if (mock) {
      account(username);
      return;
    }
    await (await amplify()).resetPassword({ username });
  },
  async reset(username: string, confirmationCode: string, newPassword: string) {
    if (mock) {
      check(confirmationCode);
      account(username).password = newPassword;
      return;
    }
    await (
      await amplify()
    ).confirmResetPassword({ username, confirmationCode, newPassword });
  },
  async change(oldPassword: string, newPassword: string) {
    if (mock) {
      const u = account(current);
      if (oldPassword !== u.password) throw Error("Incorrect current password");
      u.password = newPassword;
      return;
    }
    await (await amplify()).updatePassword({ oldPassword, newPassword });
  },
  async update(p: Profile) {
    if (mock) {
      account(current).profile = p;
      return;
    }
    await (
      await amplify()
    ).updateUserAttributes({
      userAttributes: {
        name: p.name,
        "custom:city": p.city,
        "custom:reminders": String(p.reminders),
      },
    });
  },
  async logout() {
    if (mock) current = "";
    else await (await amplify()).signOut();
  },
};
function account(email: string) {
  const u = accounts.get(email);
  if (!u) throw Error("Account not found");
  return u;
}
