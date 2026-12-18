import { useAuth } from "./hooks/useAuth";
import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { CountdownTimer, EmptyState, useData } from "./ui";
import { NotificationDropdown } from "./Layout";
import { api } from "./api";
import { budget, today, type Exchange } from "./types";
export function StatCard({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="card">
      <p>{label}</p>
      <h3>{value}</h3>
    </div>
  );
}
function EventCard({ e, tab }: { e: Exchange; tab: string }) {
  return (
    <Link className="card event" to={"/events/" + e.id + "/" + tab}>
      <div className={"cover " + e.cover}>
        {e.owner ? "Organizer" : "Participant"}
      </div>
      <h3>{e.name}</h3>
      <p>
        {e.date} · {e.count} members
      </p>
      <div className="between">
        {budget(e)}
        <span className="chip">
          {e.drawn ? "Draw complete" : e.closed ? "Closed" : "Open"}
        </span>
      </div>
    </Link>
  );
}
export default function Dashboard() {
  const { user } = useAuth(),
    p = useLocation().pathname.slice(1),
    home = p === "dashboard",
    [search, set] = useState(""),
    { data, retry, loading } = useData(api.events);
  const year =
    Number(today().slice(0, 4)) + (today().slice(5) > "12-25" ? 1 : 0);
  if (p === "notifications") return <NotificationDropdown full />;
  if (!data)
    return (
      <>
        {home && <h2>Welcome, {user?.name.split(" ")[0]}</h2>}
        {loading}
      </>
    );
  const events = data.filter((e) =>
    e.name.toLowerCase().includes(search.toLowerCase()),
  );
  return (
    <>
      {home && (
        <>
          <div className="between">
            <h2>Welcome, {user?.name.split(" ")[0]}</h2>
            <div className="row">
              <Link className="btn" to="/create">
                Create Exchange
              </Link>
              <Link className="btn outline" to="/join">
                Join Exchange
              </Link>
            </div>
          </div>
          <div className="gridCards">
            {[
              [
                "Active exchanges",
                data.filter((e) => e.date >= today()).length,
              ],
              ["Upcoming draws", data.filter((e) => !e.drawn).length],
              [
                "Pending gifts",
                data.filter((e) => e.drawn && e.gift.status !== "Delivered")
                  .length,
              ],
              ["Christmas", <CountdownTimer date={year + "-12-25"} />],
            ].map(([label, value]) => (
              <StatCard
                key={String(label)}
                label={String(label)}
                value={value}
              />
            ))}
          </div>
        </>
      )}
      <div className="between">
        <h3>
          {home || p === "exchanges" ? "Your exchanges" : "Choose an exchange"}
        </h3>
        <input
          className="search"
          type="search"
          aria-label="Search exchanges"
          placeholder="Search exchanges"
          value={search}
          onChange={(ev) => set(ev.target.value)}
        />
      </div>
      <div className="gridCards">
        {events.map((e) => (
          <EventCard
            key={e.id}
            e={e}
            tab={home || p === "exchanges" ? "overview" : p}
          />
        ))}
      </div>
      {!events.length && (
        <EmptyState>
          No exchanges found. <Link to="/join">Join one</Link> or{" "}
          <button className="small" onClick={retry}>
            Refresh
          </button>
        </EmptyState>
      )}
      {home && (
        <>
          <h3>Recent activity</h3>
          <NotificationDropdown full />
        </>
      )}
    </>
  );
}
