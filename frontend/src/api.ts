import axios from "axios";
import { auth, mock } from "./auth";
import type {
  Exchange,
  Rules,
  Member,
  Wishlist,
  Assignment,
  Pair,
  Gift,
  Recovery,
  Dropout,
  Notice,
} from "./types";
const client = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  timeout: 12000,
});
client.interceptors.request.use(async (config) => {
  const token = await auth.token();
  if (!token) {
    window.dispatchEvent(new Event("expired"));
    throw Error("Session expired");
  }
  config.headers.Authorization = "Bearer " + token;
  return config;
});
client.interceptors.response.use(
  (r) => r,
  async (error) => {
    const status = error.response?.status,
      c = error.config;
    if (status === 401) window.dispatchEvent(new Event("expired"));
    if (c?.method === "get" && !c.retried && (!status || status >= 500)) {
      await new Promise((r) => setTimeout(r, 500));
      return client.request({ ...c, retried: true });
    }
    throw Error(
      status === 403
        ? "Access denied"
        : status === 401
          ? "Session expired"
          : error.response?.data?.message || error.message || "Request failed",
    );
  },
);
async function call<T>(
  url: string,
  method = "GET",
  data?: unknown,
): Promise<T> {
  if (import.meta.env.DEV && mock)
    return structuredClone(
      await (await import("./mock")).respond(url, method, data),
    ) as T;
  const response = await client.request<T>({ url, method, data });
  if (String(response.headers["content-type"]).includes("text/html"))
    throw Error("Exchange API unavailable. Check VITE_API_BASE_URL.");
  return response.data;
}
const path = (id: string) => "/events/" + encodeURIComponent(id);
export const api = {
  events: () => call<Exchange[]>("/events"),
  create: (data: Rules) => call<Exchange>("/events", "POST", data),
  preview: (code: string) =>
    call<Exchange>("/events/preview/" + encodeURIComponent(code)),
  join: (code: string) => call<Exchange>("/events/join", "POST", { code }),
  update: (id: string, changes: Pick<Rules, "description" | "instructions">) =>
    call<void>(path(id), "PATCH", changes),
  event: (id: string) => call<Exchange>(path(id)),
  members: (id: string) => call<Member[]>(path(id) + "/participants"),
  wishlist: (id: string) => call<Wishlist>(path(id) + "/wishlist"),
  save: (id: string, w: Wishlist) =>
    call<void>(path(id) + "/wishlist", "PUT", w),
  restriction: (id: string, p: Pair, remove: boolean) =>
    call<void>(path(id) + "/restrictions", "POST", { ...p, remove }),
  draw: (id: string, impossible: boolean) =>
    call<void>(path(id) + "/draw", "POST", mock ? { impossible } : {}),
  close: (id: string) =>
    call<void>(path(id) + "/registration", "PATCH", { closed: true }),
  assignment: (id: string) => call<Assignment>(path(id) + "/assignment/me"),
  dropout: (id: string, d: Dropout) =>
    call<Recovery>(path(id) + "/dropout", "POST", d),
  gift: (id: string, g: Gift) =>
    call<void>(path(id) + "/gift-status", "PATCH", g),
};
export const notifications = {
  list: () => call<Notice[]>("/notifications"),
  read: (id?: string) => call<void>("/notifications", "PATCH", { id }),
};
