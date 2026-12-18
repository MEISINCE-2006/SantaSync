import { useState } from "react";
import { api } from "./api";
import { mock } from "./auth";
import type { Member, Recovery, Pair } from "./types";
import type { Props } from "./Private";
import { ConfirmationModal, useAction, useData } from "./ui";
function ParticipantCard({
  m,
  children,
}: {
  m: Member;
  children: React.ReactNode;
}) {
  return (
    <article className="card">
      <div className="row">
        <span className="avatar">{m.name[0]}</span>
        <strong>{m.name}</strong>
      </div>
      <p>
        {m.city} · Joined {m.joined}
      </p>
      <p>Wishlist {m.ready ? "complete" : "pending"}</p>
      {m.withdrawal ? (
        <strong>Withdrawal requested: {m.withdrawal}</strong>
      ) : (
        "Active"
      )}
      {children}
    </article>
  );
}
const outcomes: Recovery["status"][] = [
  "Recovery successful",
  "No valid reassignment",
  "Purchased gift conflict",
  "Organizer intervention required",
];
function RecoveryResult({ result: r }: { result: Recovery }) {
  return (
    <section className="card" role="status">
      <h3>{r.status}</h3>
      <p>
        {r.remaining} active participants · {r.changed} changed · {r.preserved}{" "}
        preserved ({r.percentage}%)
      </p>
      <progress value={r.percentage} max="100" />
      {r.status !== outcomes[0] && (
        <p>
          Removal paused.{" "}
          {r.status === outcomes[2]
            ? "Confirm whether the purchased gift can be returned before retrying."
            : "Review membership and contact the exchange administrator before retrying."}
        </p>
      )}
    </section>
  );
}
export default function Manage({
  e,
  refresh,
  restrictions,
}: Props & { restrictions: boolean }) {
  const { data, retry, loading } = useData(() => api.members(e.id), e.id),
    { busy, run, feedback } = useAction();
  const [query, search] = useState(""),
    [filter, set] = useState("All"),
    [target, select] = useState<Member>(),
    [scenario, choose] = useState(outcomes[0]),
    [result, report] = useState<Recovery>();
  if (!data) return loading;
  const name = (id: string) => data.find((m) => m.id === id)?.name;
  function pair(p: Pair, remove = false) {
    run(async () => {
      if (!remove) {
        if (p.giver === p.blocked)
          throw Error("Select two different participants");
        if (
          e.restrictions.some(
            (r) =>
              (r.giver === p.giver && r.blocked === p.blocked) ||
              ((r.mutual || p.mutual) &&
                r.giver === p.blocked &&
                r.blocked === p.giver),
          )
        )
          throw Error("Restriction already exists");
      }
      await api.restriction(e.id, p, remove);
      refresh();
    }, "Restrictions updated");
  }
  if (restrictions)
    return (
      <section className="card">
        <h3>Restricted pairs</h3>
        {!e.drawn ? (
          <form
            onSubmit={(ev) => {
              ev.preventDefault();
              const d = new FormData(ev.currentTarget);
              pair({
                giver: String(d.get("giver")),
                blocked: String(d.get("blocked")),
                mutual: d.has("mutual"),
              });
            }}
          >
            {["Giver", "Blocked recipient"].map((label, i) => (
              <label key={label}>
                {label}
                <select required name={i ? "blocked" : "giver"} defaultValue="">
                  <option disabled value="">
                    Choose participant
                  </option>
                  {data.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </label>
            ))}
            <label>
              <input type="checkbox" name="mutual" /> Mutual restriction
            </label>
            <button disabled={busy}>Add restriction</button>
          </form>
        ) : (
          "Restrictions locked after draw."
        )}
        {feedback}
        {e.restrictions.map((p) => (
          <div className="between line" key={p.giver + ":" + p.blocked}>
            {name(p.giver)} {p.mutual ? "↔" : "→"} {name(p.blocked)}
            {!e.drawn && (
              <button
                className="small"
                disabled={busy}
                onClick={() => pair(p, true)}
              >
                Remove
              </button>
            )}
          </div>
        ))}
      </section>
    );
  return (
    <>
      {e.owner && (
        <section className="card">
          <h3>Smart dropout recovery</h3>
          <p>
            Review withdrawal requests below. After the draw, SantaSync asks the
            server to preserve as many assignments as possible without showing
            you any pairs.
          </p>
          {mock && e.drawn && (
            <label>
              Mock recovery outcome
              <select
                value={scenario}
                onChange={(ev) => choose(ev.target.value as Recovery["status"])}
              >
                {outcomes.map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            </label>
          )}
          {busy && (
            <strong role="status">
              Checking constraints and gift progress…
            </strong>
          )}
          {feedback}
          {result && <RecoveryResult result={result} />}
        </section>
      )}
      <div className="row">
        <input
          className="search"
          placeholder="Search participants"
          aria-label="Search participants"
          onChange={(ev) => search(ev.target.value)}
        />
        <select
          className="search"
          aria-label="Membership status"
          onChange={(ev) => set(ev.target.value)}
        >
          <option>All</option>
          <option>Active</option>
          <option>Withdrawal requested</option>
        </select>
      </div>
      <div className="gridCards">
        {data
          .filter(
            (m) =>
              m.name.toLowerCase().includes(query.toLowerCase()) &&
              (filter === "All" || !!m.withdrawal === (filter !== "Active")),
          )
          .map((m) => (
            <ParticipantCard key={m.id} m={m}>
              {e.owner && m.id !== "me" && (
                <button
                  className="outline"
                  disabled={busy}
                  onClick={() => select(m)}
                >
                  {m.withdrawal ? "Review withdrawal" : "Remove participant"}
                </button>
              )}
            </ParticipantCard>
          ))}
      </div>
      {target && (
        <ConfirmationModal
          title={
            "Remove " +
            target.name +
            (e.drawn ? " and run private recovery?" : "?")
          }
          close={() => select(undefined)}
          confirm={() =>
            run(async () => {
              report(undefined);
              report(
                await api.dropout(e.id, {
                  memberId: target.id,
                  ...(mock && e.drawn ? { scenario } : {}),
                }),
              );
              retry();
              refresh();
              window.scrollTo({ top: 0, behavior: "smooth" });
            })
          }
        />
      )}
    </>
  );
}
