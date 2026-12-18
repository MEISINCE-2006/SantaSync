import { useAuth } from "./hooks/useAuth";
import { useState } from "react";
import { NavLink, Link, Outlet, useLocation } from "react-router-dom";
import {
  House,
  CalendarDays,
  PlusCircle,
  Ticket,
  Heart,
  Gift,
  Truck,
  Bell,
  Settings,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { motion } from "framer-motion";
import { ThemeToggle, Logo, useData, useAction } from "./ui";
import { notifications } from "./api";
const links = [
  ["dashboard", "Dashboard", House],
  ["exchanges", "My Exchanges", CalendarDays],
  ["create", "Create Exchange", PlusCircle],
  ["join", "Join Exchange", Ticket],
  ["wishlist", "My Wishlist", Heart],
  ["assignment", "My Assignment", Gift],
  ["tracking", "Gift Tracking", Truck],
  ["notifications", "Notifications", Bell],
  ["settings", "Settings", Settings],
] as const;
function Sidebar({ close }: { close: () => void }) {
  const { logout } = useAuth();
  return (
    <aside>
      <div className="between">
        <Logo />
        <button className="icon" aria-label="Close sidebar" onClick={close}>
          <X />
        </button>
      </div>
      <nav
        onClick={() => {
          if (innerWidth < 950) close();
        }}
      >
        {links.map(([path, title, Icon]) => (
          <NavLink key={path} to={"/" + path}>
            <Icon />
            {title}
          </NavLink>
        ))}
      </nav>
      <button onClick={logout}>
        <LogOut />
        Logout
      </button>
    </aside>
  );
}
export function NotificationDropdown({ full = false }: { full?: boolean }) {
  const { data, retry, loading } = useData(notifications.list),
    { run, feedback, busy } = useAction();
  const mark = (id?: string) =>
    run(async () => {
      await notifications.read(id);
      retry();
    });
  const content = (
    <section className="card">
      {!data ? (
        loading
      ) : (
        <>
          <button className="small" disabled={busy} onClick={() => mark()}>
            Mark all as read
          </button>
          {data.slice(0, full ? undefined : 4).map((n) => (
            <div className="between line" key={n.id}>
              <Link to={"/events/" + n.eventId}>
                {!n.read ? "● " : ""}
                {[
                  "Event invitation",
                  "Draw completed",
                  "Wishlist updated",
                  "Gift deadline reminder",
                  "Participant withdrawal",
                  "Gift status updated",
                  "Assignment changed",
                ].includes(n.type)
                  ? n.type
                  : "Exchange update"}
              </Link>
              {!n.read && (
                <button
                  className="small"
                  disabled={busy}
                  onClick={() => mark(n.id)}
                >
                  Mark read
                </button>
              )}
            </div>
          ))}
          {!data.length && "No notifications"}
          {!full && <Link to="/notifications">View all notifications</Link>}
        </>
      )}
      {feedback}
    </section>
  );
  return full ? (
    content
  ) : (
    <details
      onToggle={(ev) => {
        if (ev.currentTarget.open) retry();
      }}
    >
      <summary aria-label="Notifications">
        <Bell />
        {data?.some((n) => !n.read) && "●"}
      </summary>
      {content}
    </details>
  );
}
export default function AppLayout() {
  const [open, set] = useState(innerWidth >= 950),
    { user, logout } = useAuth(),
    { pathname } = useLocation();
  return (
    <div className="shell">
      {open && <Sidebar close={() => set(false)} />}
      <div className="flex-1 min-w-0">
        <header className="between">
          <div className="row">
            <button
              className="icon"
              aria-label="Toggle sidebar"
              onClick={() => set(!open)}
            >
              <Menu />
            </button>
            <strong>
              {links.find(([p]) => "/" + p === pathname)?.[1] ?? "Exchange"}
            </strong>
          </div>
          <div className="row">
            <ThemeToggle />
            <NotificationDropdown key={pathname} />
            <details key={"user" + pathname}>
              <summary aria-label="Profile" className="avatar">
                {user?.name[0]}
              </summary>
              <section className="card">
                <Link to="/settings">Profile & settings</Link>
                <button onClick={logout}>Logout</button>
              </section>
            </details>
          </div>
        </header>
        <motion.div
          key={pathname}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="workspace"
        >
          <Outlet />
        </motion.div>
      </div>
    </div>
  );
}
