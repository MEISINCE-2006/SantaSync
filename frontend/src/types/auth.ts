export interface Profile {
  userId: string;
  email: string;
  name: string;
  city: string;
  reminders: boolean;
}
export type LoginStep = "signedIn" | "verify" | "forgot" | "new-password";
export interface AuthState {
  user: Profile | null;
  isAuthenticated: boolean;
  loading: boolean;
  login: (email: string, password: string) => Promise<LoginStep>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
  dark: boolean;
  toggle: () => void;
}
