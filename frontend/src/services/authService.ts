import {
  signUp,
  confirmSignUp,
  resendSignUpCode,
  signIn,
  confirmSignIn,
  signOut,
  getCurrentUser,
  fetchUserAttributes,
  fetchAuthSession,
  resetPassword,
  confirmResetPassword,
  updatePassword,
  updateUserAttributes,
} from "aws-amplify/auth";
import type { LoginStep, Profile } from "../types/auth";
import { mock } from "../config/amplify";

const demo: Profile = {
  userId: "demo",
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
function account(email: string) {
  const u = accounts.get(email);
  if (!u) throw Error("Incorrect email or password");
  return u;
}
function check(code: string) {
  if (code !== "123456") throw Error("Incorrect verification code");
}
const messages: Record<string, string> = {
  UsernameExistsException:
    "Email already registered. Sign in or reset your password.",
  CodeMismatchException: "Incorrect verification code. Try again.",
  ExpiredCodeException: "This code has expired. Request a new code.",
  NotAuthorizedException: "Incorrect email or password.",
  UserNotFoundException: "Incorrect email or password.",
  InvalidPasswordException:
    "Password does not meet the account password policy.",
  LimitExceededException: "Too many attempts. Please wait and try again.",
  TooManyRequestsException: "Too many attempts. Please wait and try again.",
  AuthUserPoolException:
    "Cognito is not configured. Check your environment settings.",
  UserAlreadyAuthenticatedException:
    "You are already signed in. Open your dashboard or sign out first.",
  NetworkError: "Unable to reach Cognito. Check your connection.",
};
async function request<T>(operation: () => Promise<T>) {
  try {
    return await operation();
  } catch (error) {
    const name = error instanceof Error ? error.name : "";
    throw Error(
      messages[name] ??
        "Authentication request failed. Please check your details and try again.",
    );
  }
}
async function token() {
  if (mock) return "";
  try {
    return (await fetchAuthSession()).tokens?.accessToken.toString();
  } catch (error) {
    if (
      error instanceof Error &&
      [
        "UserUnAuthenticatedException",
        "NotAuthorizedException",
        "TokenRefreshException",
      ].includes(error.name)
    )
      return undefined;
    throw Error("Could not refresh your session. Check your connection.");
  }
}
export const auth = {
  token,
  async profile(): Promise<Profile | null> {
    if (mock) return accounts.get(current)?.profile ?? null;
    if (!(await token())) return null;
    const { userId } = await request(() => getCurrentUser());
    const attributes = await request(() => fetchUserAttributes());
    if (!attributes.email)
      throw Error(
        "Cognito did not return an email. Check app client read permissions.",
      );
    return {
      userId,
      email: attributes.email,
      name: attributes.name?.trim() || attributes.email.split("@")[0],
      city: "",
      reminders: false,
    };
  },
  async register(p: Pick<Profile, "email" | "name">, password: string) {
    const { email, name } = p;
    if (mock) {
      if (accounts.has(email)) throw Error("Email already registered");
      accounts.set(email, {
        profile: {
          email,
          name,
          userId: crypto.randomUUID(),
          city: "",
          reminders: true,
        },
        password,
        verified: false,
      });
      return "verify";
    }
    const result = await request(() =>
      signUp({
        username: email,
        password,
        options: { userAttributes: { email, name } },
      }),
    );
    if (result.nextStep.signUpStep === "CONFIRM_SIGN_UP") return "verify";
    if (result.isSignUpComplete) return "login";
    throw Error("Account setup is incomplete. Please contact support.");
  },
  async verify(username: string, confirmationCode: string) {
    if (mock) {
      check(confirmationCode);
      account(username).verified = true;
      return;
    }
    const result = await request(() =>
      confirmSignUp({ username, confirmationCode }),
    );
    if (!result.isSignUpComplete)
      throw Error("Email verification is not complete.");
  },
  async resend(username: string) {
    if (mock) {
      account(username);
      return;
    }
    await request(() => resendSignUpCode({ username }));
  },
  async login(username: string, password: string): Promise<LoginStep> {
    if (mock) {
      const user = account(username);
      if (user.password !== password)
        throw Error("Incorrect email or password");
      if (!user.verified) return "verify";
      current = username;
      return "signedIn";
    }
    return request(async () => {
      try {
        const result = await signIn({ username, password });
        const step = result.nextStep.signInStep;
        if (result.isSignedIn && step === "DONE") return "signedIn" as const;
        if (step === "CONFIRM_SIGN_UP") return "verify" as const;
        if (step === "RESET_PASSWORD") return "forgot" as const;
        if (step === "CONFIRM_SIGN_IN_WITH_NEW_PASSWORD_REQUIRED")
          return "new-password" as const;
        throw Error("Additional authentication required");
      } catch (error) {
        if (
          error instanceof Error &&
          error.name === "UserNotConfirmedException"
        )
          return "verify" as const;
        if (
          error instanceof Error &&
          error.name === "PasswordResetRequiredException"
        )
          return "forgot" as const;
        throw error;
      }
    });
  },
  async finishChallenge(password: string) {
    if (mock) throw Error("Sign in again to change your password.");
    const result = await request(() =>
      confirmSignIn({ challengeResponse: password }),
    );
    if (!result.isSignedIn || result.nextStep.signInStep !== "DONE")
      throw Error(
        "Additional verification is required. Please contact support.",
      );
  },
  async forgot(username: string) {
    if (mock) {
      account(username);
      return;
    }
    const result = await request(() => resetPassword({ username }));
    if (
      result.nextStep.resetPasswordStep !== "CONFIRM_RESET_PASSWORD_WITH_CODE"
    )
      throw Error("No reset code was requested. Please try signing in.");
  },
  async reset(username: string, confirmationCode: string, newPassword: string) {
    if (mock) {
      check(confirmationCode);
      account(username).password = newPassword;
      return;
    }
    await request(() =>
      confirmResetPassword({ username, confirmationCode, newPassword }),
    );
  },
  async change(oldPassword: string, newPassword: string) {
    if (mock) {
      const u = account(current);
      if (oldPassword !== u.password) throw Error("Incorrect current password");
      u.password = newPassword;
      return;
    }
    await request(() => updatePassword({ oldPassword, newPassword }));
  },
  async update(p: Profile) {
    if (mock) {
      account(current).profile = p;
      return;
    }
    await request(() =>
      updateUserAttributes({ userAttributes: { name: p.name } }),
    );
  },
  async logout() {
    if (mock) current = "";
    else await request(() => signOut());
  },
};
