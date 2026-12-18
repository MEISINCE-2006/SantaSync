import { useState } from "react";
import { motion } from "framer-motion";
import { api } from "./api";
import {
  budget,
  stages,
  today,
  type Assignment,
  type Exchange,
  type Wishlist,
  type Item,
  type Gift,
} from "./types";
import { EmptyState, useAction, useData } from "./ui";
export type Props = { e: Exchange; refresh: () => void };
function WishlistCard({
  item,
  e,
  children,
}: {
  item: Item;
  e: Exchange;
  children?: React.ReactNode;
}) {
  return (
    <article className="card">
      <small>
        {item.category} · {item.priority} priority
      </small>
      <h3>{item.name}</h3>
      <p>{item.description}</p>
      <strong>
        {e.currency} {item.price} {item.price > e.max && " · Over budget"}
      </strong>
      {/^https?:\/\//i.test(item.url) && (
        <a href={item.url} target="_blank" rel="noreferrer">
          View product ↗
        </a>
      )}
      {children}
    </article>
  );
}
export function WishlistPage({ e, refresh }: Props) {
  const { data, retry, loading } = useData(() => api.wishlist(e.id), e.id),
    [index, set] = useState<number>(),
    { run, busy, feedback } = useAction();
  if (!data) return loading;
  const item = index === undefined ? undefined : data.items[index];
  function save(w: Wishlist) {
    return run(async () => {
      await api.save(e.id, w);
      set(undefined);
      retry();
      refresh();
    }, "Wishlist saved");
  }
  return (
    <>
      <p>Private to you and your assigned Santa · {budget(e)}</p>
      <form
        className="card"
        onSubmit={(ev) => {
          ev.preventDefault();
          const d = new FormData(ev.currentTarget);
          save({
            ...data,
            interests: String(d.get("interests")),
            preferences: String(d.get("preferences")),
            avoid: String(d.get("avoid")),
          });
        }}
      >
        {(["interests", "preferences", "avoid"] as const).map((k, i) => (
          <label key={k}>
            {["Personal interests", "Gift preferences", "Items to avoid"][i]}
            <input name={k} maxLength={500} defaultValue={data[k]} />
          </label>
        ))}
        <button disabled={busy}>Save preferences</button>
      </form>
      <div className="between">
        <h3>Gift ideas</h3>
        <button onClick={() => set(data.items.length)}>Add item</button>
      </div>
      {index !== undefined && (
        <form
          className="card"
          key={index}
          onSubmit={(ev) => {
            ev.preventDefault();
            const d = Object.fromEntries(
                new FormData(ev.currentTarget),
              ) as Record<string, string>,
              items = [...data.items];
            items[index] = {
              name: d.name.trim(),
              category: d.category,
              description: d.description,
              priority: d.priority,
              price: Number(d.price),
              url: d.url,
            };
            save({ ...data, items });
          }}
        >
          <label>
            Gift name
            <input
              name="name"
              required
              pattern=".*\S.*"
              maxLength={100}
              defaultValue={item?.name}
            />
          </label>
          <label>
            Description
            <input
              name="description"
              maxLength={500}
              defaultValue={item?.description}
            />
          </label>
          <label>
            Category
            <input
              name="category"
              required
              maxLength={60}
              defaultValue={item?.category ?? "General"}
            />
          </label>
          <label>
            Estimated price
            <input
              name="price"
              type="number"
              required
              min="0"
              step=".01"
              defaultValue={item?.price}
            />
          </label>
          <label>
            Product URL
            <input
              name="url"
              type="url"
              pattern="https?://.+"
              defaultValue={item?.url}
            />
          </label>
          <label>
            Priority
            <select name="priority" defaultValue={item?.priority}>
              <option>High</option>
              <option>Medium</option>
              <option>Low</option>
            </select>
          </label>
          <div className="row">
            <button disabled={busy}>Save item</button>
            <button
              type="button"
              className="outline"
              onClick={() => set(undefined)}
            >
              Cancel
            </button>
          </div>
        </form>
      )}
      {feedback}
      <div className="gridCards">
        {data.items.map((v, i) => (
          <WishlistCard key={i} item={v} e={e}>
            <div className="row">
              <button className="small" onClick={() => set(i)}>
                Edit
              </button>
              <button
                className="small"
                disabled={busy}
                onClick={() =>
                  save({ ...data, items: data.items.filter((_, j) => i !== j) })
                }
              >
                Delete
              </button>
            </div>
          </WishlistCard>
        ))}
      </div>
      {!data.items.length && <EmptyState>Your wishlist is empty.</EmptyState>}
    </>
  );
}
export function AssignmentReveal({ e }: Props) {
  const [a, set] = useState<Assignment>(),
    { run, busy, feedback } = useAction();
  if (!e.drawn)
    return <EmptyState>Waiting for the organizer to draw names.</EmptyState>;
  return !a ? (
    <section className="card center">
      <motion.img
        src="/gift.svg"
        alt="Wrapped gift"
        animate={busy ? { rotate: [0, -8, 8, 0], scale: 1.12 } : {}}
        width="240"
      />
      <h3>Your Secret Santa assignment is ready.</h3>
      <button
        disabled={busy}
        onClick={() => run(async () => set(await api.assignment(e.id)))}
      >
        Reveal My Recipient
      </button>
      {feedback}
    </section>
  ) : (
    <motion.section
      initial={{ opacity: 0, scale: 0.92 }}
      animate={{ opacity: 1, scale: 1 }}
      className="card"
    >
      <small>YOUR RECIPIENT</small>
      <h2>
        {a.name} · {a.city}
      </h2>
      <p>
        {budget(e)} · By {e.date}
      </p>
      <p>
        Interests: {a.wishlist.interests} · Preferences:{" "}
        {a.wishlist.preferences} · Avoid: {a.wishlist.avoid}
      </p>
      <div className="gridCards">
        {a.wishlist.items.map((item, i) => (
          <WishlistCard key={i} item={item} e={e} />
        ))}
      </div>
      <button onClick={() => set(undefined)}>Hide recipient</button>
    </motion.section>
  );
}
export function GiftProgressTimeline({ e, refresh }: Props) {
  const { run, busy, feedback } = useAction(),
    [status, set] = useState(e.gift.status);
  return (
    <section className="card">
      <h3>
        {e.delivered} of {e.count} gifts delivered
      </h3>
      <progress value={e.delivered} max={e.count} />
      {e.drawn ? (
        <form
          onSubmit={(ev) => {
            ev.preventDefault();
            const d = new FormData(ev.currentTarget);
            run(async () => {
              await api.gift(e.id, {
                status,
                tracking: String(d.get("tracking")),
                shipment: String(d.get("shipment")),
              });
              refresh();
            }, "Gift status updated");
          }}
        >
          <ol className="row">
            {stages.map((s, i) => (
              <li key={s}>
                <button
                  type="button"
                  aria-pressed={s === status}
                  className={i > stages.indexOf(status) ? "outline" : ""}
                  onClick={() => set(s as Gift["status"])}
                >
                  {i + 1}. {s}
                </button>
              </li>
            ))}
          </ol>
          <label>
            Tracking number
            <input
              name="tracking"
              maxLength={80}
              defaultValue={e.gift.tracking}
            />
          </label>
          <label>
            Shipment date
            <input
              name="shipment"
              type="date"
              max={today()}
              defaultValue={e.gift.shipment}
            />
          </label>
          <button disabled={busy}>Update gift status</button>
          {feedback}
        </form>
      ) : (
        <p>Tracking opens after the draw.</p>
      )}
    </section>
  );
}
