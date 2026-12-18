import { useState } from "react";
import { NavLink, useParams } from "react-router-dom";
import { api } from "./api";
import { mock } from "./auth";
import { budget } from "./types";
import {
  Invite,
  CountdownTimer,
  useAction,
  useData,
  ConfirmationModal,
} from "./ui";
import Manage from "./Manage";
import {
  WishlistPage,
  AssignmentReveal,
  GiftProgressTimeline,
} from "./Private";
const tabs = {
  overview: "Overview",
  participants: "Participants",
  restrictions: "Restrictions",
  wishlist: "My Wishlist",
  assignment: "My Assignment",
  tracking: "Gift Progress",
  settings: "Event Settings",
};
export default function EventPage() {
  const { id = "", tab = "overview" } = useParams(),
    { data: e, retry: refresh, loading } = useData(() => api.event(id), id),
    { busy, run, feedback } = useAction(),
    [simulate, set] = useState(false),
    [confirm, ask] = useState("");
  if (!e) return loading;
  const props = { e, refresh };
  return (
    <>
      <div className="between">
        <h2>{e.name}</h2>
        <CountdownTimer date={e.date} />
      </div>
      <nav className="tabs">
        {Object.entries(tabs)
          .filter(([k]) => k !== "restrictions" || e.owner)
          .map(([k, v]) => (
            <NavLink key={k} to={"/events/" + id + "/" + k}>
              {v}
            </NavLink>
          ))}
      </nav>
      {tab === "participants" || (tab === "restrictions" && e.owner) ? (
        <Manage {...props} restrictions={tab === "restrictions"} />
      ) : tab === "wishlist" ? (
        <WishlistPage {...props} />
      ) : tab === "assignment" ? (
        <AssignmentReveal {...props} />
      ) : tab === "tracking" ? (
        <GiftProgressTimeline {...props} />
      ) : (
        <>
          <section className="card">
            <small>
              {e.drawn
                ? "DRAW COMPLETE"
                : e.closed
                  ? "REGISTRATION CLOSED"
                  : "REGISTRATION OPEN"}
            </small>
            <h3>
              {budget(e)} · {e.date}
            </h3>
            <p>{e.description}</p>
            <p>{e.instructions}</p>
            <p>
              Hosted by {e.organizer} · Register by {e.deadline}
            </p>
            <strong>
              {e.count}/{e.limit} participants · {e.completed} wishlists ·{" "}
              {e.delivered} gifts delivered
            </strong>
            <progress max={e.count} value={e.delivered} />
          </section>
          {tab === "settings" && e.owner && (
            <form
              className="card"
              onSubmit={(ev) => {
                ev.preventDefault();
                const d = new FormData(ev.currentTarget);
                run(async () => {
                  await api.update(id, {
                    description: String(d.get("description")).trim(),
                    instructions: String(d.get("instructions")).trim(),
                  });
                  refresh();
                }, "Event settings saved");
              }}
            >
              <h3>Event settings</h3>
              <label>
                Description
                <input
                  name="description"
                  maxLength={800}
                  defaultValue={e.description}
                />
              </label>
              <label>
                Gift instructions
                <input
                  name="instructions"
                  maxLength={1000}
                  defaultValue={e.instructions}
                />
              </label>
              <button disabled={busy}>Save event settings</button>
            </form>
          )}
          {e.owner ? (
            <>
              {!e.closed && <Invite e={e} />}
              <section className="card">
                <h3>Organizer controls</h3>
                <NavLink to={"/events/" + id + "/participants"}>
                  Manage participants & dropout recovery →
                </NavLink>
                {!e.drawn && (
                  <>
                    {mock && (
                      <label>
                        <input
                          type="checkbox"
                          checked={simulate}
                          onChange={(ev) => set(ev.target.checked)}
                        />{" "}
                        Simulate impossible draw
                      </label>
                    )}
                    <div className="row">
                      {!e.closed && (
                        <button
                          className="outline"
                          disabled={busy}
                          onClick={() => ask("Close registration")}
                        >
                          Close registration
                        </button>
                      )}
                      <button
                        disabled={busy}
                        onClick={() => ask("Generate draw")}
                      >
                        Generate draw
                      </button>
                    </div>
                  </>
                )}
              </section>
            </>
          ) : e.withdrawing ? (
            <p>Withdrawal pending</p>
          ) : (
            <form
              className="card"
              onSubmit={(ev) => {
                ev.preventDefault();
                const reason = String(
                  new FormData(ev.currentTarget).get("reason"),
                );
                run(async () => {
                  await api.dropout(id, { reason });
                  refresh();
                }, "Withdrawal requested");
              }}
            >
              <label>
                Reason for withdrawal
                <input
                  required
                  name="reason"
                  pattern=".*\S.*"
                  maxLength={300}
                />
              </label>
              <button disabled={busy}>Request withdrawal</button>
            </form>
          )}
          {feedback}
          {confirm && (
            <ConfirmationModal
              title={confirm + "?"}
              close={() => ask("")}
              confirm={() =>
                run(async () => {
                  if (confirm === "Generate draw") await api.draw(id, simulate);
                  else await api.close(id);
                  refresh();
                }, "Exchange updated")
              }
            />
          )}
        </>
      )}
    </>
  );
}
