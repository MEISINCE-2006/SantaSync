import { auth } from "./auth";
import {
  today,
  type Exchange,
  type Member,
  type Wishlist,
  type Pair,
  type Recovery,
  type Gift,
  type Rules,
} from "./types";
function future(days: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toLocaleDateString("sv-SE");
}
function seed() {
  const events = new Map<string, Exchange>(),
    members = new Map<string, Member[]>(),
    lists = new Map<string, Wishlist>();
  const notices = [
    "Participant withdrawal",
    "Draw completed",
    "Event invitation",
    "Wishlist updated",
    "Gift deadline reminder",
    "Gift status updated",
  ].map((type, i) => ({ type, id: String(i), eventId: "PINE", read: i > 1 }));
  function add(
    id: string,
    name: string,
    owner: boolean,
    drawn: boolean,
    joined: boolean,
  ) {
    const people = [
      "Diya Rao|Pune",
      "Kabir Shah|Delhi",
      "Isha Das|Kolkata",
      "Neel Kumar|Chennai",
      "Riya Nair|Kochi",
      "Dev Singh|Jaipur",
    ].map((v, i) => ({
      id: String(i),
      name: v.split("|")[0],
      city: v.split("|")[1],
      ready: i < 4,
      joined: future(-5),
      withdrawal:
        id === "PINE" && i === 4 ? "Travelling over Christmas" : undefined,
    }));
    members.set(id, people);
    events.set(id, {
      id,
      name,
      owner,
      drawn,
      closed: drawn,
      code: owner ? id : undefined,
      organizer: "Diya Rao",
      date: future(7),
      deadline: future(3),
      currency: "INR",
      min: 500,
      max: 1500,
      limit: 20,
      description: "A little festive cheer across cities.",
      instructions: "Include a handwritten note.",
      cover: owner ? "Pine" : "Berry",
      count: 6,
      completed: 4,
      delivered: drawn ? 2 : 0,
      restrictions: owner ? [{ giver: "0", blocked: "1", mutual: true }] : [],
      gift: { status: "Pending", tracking: "", shipment: "" },
    });
    if (joined) people.pop();
  }
  add("PINE", "Studio Christmas", true, true, true);
  add("FAMILY", "Family festivities", false, true, true);
  add("TEAM", "Coffee club", true, false, true);
  for (const code of ["SNOW", "FULL", "EXPIRED"])
    add(code, "Winter book club", false, false, false);
  events.get("FULL")!.limit = 6;
  events.get("EXPIRED")!.deadline = future(-1);
  return { events, members, lists, notices };
}
const sessions = new Map<string, ReturnType<typeof seed>>();
export async function respond(url: string, method: string, data: unknown) {
  await new Promise((r) => setTimeout(r, url.endsWith("dropout") ? 950 : 220));
  const user = await auth.profile();
  if (!user) throw Error("Sign in first");
  const me = {
    name: user.name,
    city: user.city,
    id: "me",
    ready: false,
    joined: today(),
  };
  if (!sessions.has(user.email)) {
    const s = seed();
    sessions.set(user.email, s);
    for (const e of s.events.values()) {
      if (e.owner) e.organizer = user.name;
      const m = s.members.get(e.id)!;
      if (m.length === 5) m.push({ ...me });
    }
  }
  const { events, members, lists, notices } = sessions.get(user.email)!;
  if (url === "/notifications") {
    if (method === "PATCH") {
      const { id } = data as { id?: string };
      notices.forEach((n) => {
        if (!id || n.id === id) n.read = true;
      });
    }
    return notices;
  }
  const [, , key, action] = url.split("/");
  const joined = (id: string) => members.get(id)?.some((m) => m.id === "me");
  if (!key) {
    if (method === "GET")
      return [...events.values()].filter((e) => joined(e.id));
    const id = crypto.randomUUID().slice(0, 8).toUpperCase();
    const e: Exchange = {
      ...events.get("TEAM")!,
      ...(data as Rules),
      id,
      code: id,
      completed: 0,
      count: 1,
      restrictions: [],
      gift: { status: "Pending", shipment: "", tracking: "" },
      closed: false,
      drawn: false,
      delivered: 0,
    };
    events.set(id, e);
    members.set(id, [me]);
    return e;
  }
  const id =
    key === "preview"
      ? action
      : key === "join"
        ? (data as { code: string }).code
        : key;
  const e = events.get(id);
  if (!e) throw Error("Invalid invitation or exchange");
  const people = members.get(id)!;
  if (key === "preview" || key === "join") {
    if (joined(id)) throw Error("Already a member");
    if (e.deadline < today() || e.closed) throw Error("Invitation expired");
    if (e.count >= e.limit) throw Error("Exchange is full");
    if (key === "join") {
      people.push(me);
      e.count++;
    }
    return e;
  }
  if (!joined(id)) throw Error("Access denied");
  const notice = (type: string) =>
    notices.unshift({
      id: crypto.randomUUID(),
      type,
      eventId: id,
      read: false,
    });
  if (!action) {
    if (method === "PATCH") {
      if (!e.owner) throw Error("Organizer only");
      const changes = data as Pick<Rules, "description" | "instructions">;
      e.description = changes.description;
      e.instructions = changes.instructions;
    }
    return e;
  }
  Object.assign(
    people.find((m) => m.id === "me")!,
    { name: user.name, city: user.city },
  );
  if (e.owner) e.organizer = user.name;
  if (action === "participants")
    return e.owner
      ? people
      : people.map((m) => ({
          ...m,
          withdrawal: m.withdrawal ? "Pending" : undefined,
        }));
  const self = people.find((m) => m.id === "me")!;
  if (action === "wishlist") {
    if (method === "PUT") {
      lists.set(id, data as Wishlist);
      self.ready = !!lists.get(id)?.items.length;
      e.completed = people.filter((m) => m.ready).length;
      notice("Wishlist updated");
    }
    return (
      lists.get(id) ?? { items: [], preferences: "", interests: "", avoid: "" }
    );
  }
  if (action === "assignment" && e.drawn) {
    const recipient = people.find(
      (m) =>
        m.id !== "me" &&
        !e.restrictions.some(
          (p) =>
            (p.giver === "me" && p.blocked === m.id) ||
            (p.mutual && p.blocked === "me" && p.giver === m.id),
        ),
    );
    if (!recipient) throw Error("No assignment available");
    return {
      name: recipient.name,
      city: recipient.city,
      wishlist: {
        preferences: "Earth tones",
        avoid: "Plastic",
        interests: "Coffee and hiking",
        items: [
          {
            name: "Stoneware mug",
            price: 750,
            category: "Home",
            description: "Handmade, forest green",
            priority: "High",
            url: "",
          },
        ],
      },
    };
  }
  if (action === "gift-status" && e.drawn) {
    const gift = data as Gift;
    e.delivered +=
      Number(gift.status === "Delivered") -
      Number(e.gift.status === "Delivered");
    e.gift = gift;
    notice("Gift status updated");
    return;
  }
  if (action === "dropout" && !(data as { memberId?: string }).memberId) {
    self.withdrawal = (data as { reason: string }).reason;
    e.withdrawing = true;
    return;
  }
  if (!e.owner) throw Error("Organizer only");
  if (action === "registration") e.closed = true;
  if (action === "restrictions" && !e.drawn) {
    const { remove, ...p } = data as Pair & { remove: boolean };
    if (remove)
      e.restrictions = e.restrictions.filter(
        (x) => x.giver !== p.giver || x.blocked !== p.blocked,
      );
    else e.restrictions.push(p);
  }
  if (action === "draw") {
    if (e.drawn || e.count < 3 || (data as { impossible: boolean }).impossible)
      throw Error(
        "No valid draw. Invite at least three people or relax restrictions.",
      );
    e.drawn = e.closed = true;
    notice("Draw completed");
  }
  if (action === "dropout") {
    const { memberId, scenario } = data as {
      memberId: string;
      scenario?: Recovery["status"];
    };
    const index = people.findIndex((m) => m.id === memberId);
    if (index < 0 || memberId === "me") throw Error("Invalid member");
    const status =
      e.drawn && e.count <= 3
        ? "No valid reassignment"
        : (scenario ?? "Recovery successful");
    const success = status === "Recovery successful";
    if (success) {
      people.splice(index, 1);
      e.count--;
      e.completed = people.filter((m) => m.ready).length;
      e.restrictions = e.restrictions.filter(
        (p) => ![p.giver, p.blocked].includes(memberId),
      );
      if (e.drawn && index === 0) notice("Assignment changed");
    }
    const changed = success && e.drawn ? 1 : 0,
      preserved = e.drawn ? e.count - changed : 0;
    return {
      status,
      remaining: e.count,
      changed,
      preserved,
      percentage: Math.round((100 * preserved) / e.count),
    };
  }
}
