import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { api } from "./api";
import { mock } from "./auth";
import { budget, type Exchange } from "./types";
import { useAction } from "./ui";
export default function Join() {
  const [params] = useSearchParams(),
    [code, set] = useState(params.get("code") ?? ""),
    [preview, show] = useState<Exchange>(),
    { run, busy, feedback } = useAction(),
    nav = useNavigate();
  return (
    <main className="narrow card">
      <h2>Join an exchange</h2>
      {mock && <p>Demo invitation: SNOW</p>}
      <form
        onSubmit={(ev) => {
          ev.preventDefault();
          run(async () => {
            if (preview) nav("/events/" + (await api.join(code)).id);
            else show(await api.preview(code));
          });
        }}
      >
        <label>
          Invitation code
          <input
            required
            pattern="[A-Za-z0-9\-]{3,64}"
            value={code}
            disabled={busy}
            onChange={(ev) => {
              set(ev.target.value.trim().toUpperCase());
              show(undefined);
            }}
          />
        </label>
        {preview && (
          <section>
            <h3>{preview.name}</h3>
            <p>
              Hosted by {preview.organizer} · {preview.count} members
            </p>
            <p>
              {budget(preview)} · {preview.date}
            </p>
            {preview.instructions}
          </section>
        )}
        {feedback}
        <button disabled={busy}>
          {preview ? "Join exchange" : "Preview exchange"}
        </button>
      </form>
    </main>
  );
}
