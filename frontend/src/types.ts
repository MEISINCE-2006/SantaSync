export interface Profile {
  name: string;
  city: string;
  email: string;
  reminders: boolean;
}
export interface Member {
  id: string;
  name: string;
  city: string;
  joined: string;
  ready: boolean;
  withdrawal?: string;
}
export interface Rules {
  name: string;
  description: string;
  date: string;
  deadline: string;
  min: number;
  max: number;
  currency: string;
  limit: number;
  instructions: string;
  cover: string;
}
export interface Exchange extends Rules {
  id: string;
  organizer: string;
  owner: boolean;
  code?: string;
  count: number;
  completed: number;
  delivered: number;
  drawn: boolean;
  closed: boolean;
  gift: Gift;
  restrictions: Pair[];
  withdrawing?: boolean;
}
export interface Pair {
  giver: string;
  blocked: string;
  mutual: boolean;
}
export interface Item {
  name: string;
  description: string;
  category: string;
  price: number;
  url: string;
  priority: string;
}
export interface Wishlist {
  items: Item[];
  interests: string;
  preferences: string;
  avoid: string;
}
export interface Assignment {
  name: string;
  city: string;
  wishlist: Wishlist;
}
export const stages = [
  "Pending",
  "Purchased",
  "Packed",
  "Shipped",
  "Delivered",
] as const;
export interface Gift {
  status: (typeof stages)[number];
  tracking: string;
  shipment: string;
}
export interface Notice {
  id: string;
  type: string;
  read: boolean;
  eventId: string;
}
export interface Recovery {
  status:
    | "Recovery successful"
    | "No valid reassignment"
    | "Purchased gift conflict"
    | "Organizer intervention required";
  remaining: number;
  changed: number;
  preserved: number;
  percentage: number;
}
export interface Dropout {
  memberId?: string;
  reason?: string;
  scenario?: Recovery["status"];
}
export const today = () => new Date().toLocaleDateString("sv-SE");
export const budget = (e: Rules) => e.currency + " " + e.min + " – " + e.max;
