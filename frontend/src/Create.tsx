import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link } from "react-router-dom";
import { today, type Exchange } from "./types";
import { api } from "./api";
import { Invite, useAction } from "./ui";
const schema = z
  .object({
    name: z.string().trim().min(1).max(80),
    description: z.string().trim().max(800),
    date: z.string().min(1),
    deadline: z.string().min(1),
    cover: z.string(),
    min: z.number().nonnegative(),
    max: z.number().positive(),
    currency: z.string(),
    limit: z.number().int().min(3).max(1000),
    instructions: z.string().trim().max(1000),
  })
  .refine((v) => v.date >= v.deadline && v.deadline >= today(), {
    path: ["deadline"],
    message: "Choose a deadline from today through exchange day",
  })
  .refine((v) => v.max >= v.min, {
    path: ["max"],
    message: "Maximum must cover minimum",
  });
const labels = {
  name: "Event name",
  description: "Description",
  date: "Gift exchange date",
  deadline: "Registration deadline",
  cover: "Cover",
  min: "Minimum budget",
  max: "Maximum budget",
  currency: "Currency",
  limit: "Maximum participants",
  instructions: "Gift instructions",
};
export default function Create() {
  const [step, set] = useState(0),
    [event, created] = useState<Exchange>(),
    { run, busy, feedback } = useAction();
  const {
    register,
    trigger,
    getValues,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      min: 500,
      max: 1500,
      currency: "INR",
      limit: 20,
      cover: "Pine",
      instructions: "",
    },
  });
  const keys = Object.keys(labels) as (keyof typeof labels)[];
  if (event)
    return (
      <main className="narrow">
        <h2>Exchange created!</h2>
        <Invite e={event} />
        <Link className="btn" to={"/events/" + event.id}>
          Open exchange
        </Link>
      </main>
    );
  return (
    <main className="narrow card">
      <small>STEP {step + 1} / 3</small>
      <h2>{["Event details", "Gift rules", "Review exchange"][step]}</h2>
      <form
        onSubmit={(ev) => {
          ev.preventDefault();
          if (step === 2)
            return handleSubmit((v) =>
              run(async () => created(await api.create(v))),
            )(ev);
          trigger(step ? keys : keys.slice(0, 5)).then((ok) => {
            if (ok) set(step + 1);
          });
        }}
      >
        {keys.map((k, i) => {
          const numeric = ["min", "max", "limit"].includes(k),
            options =
              k === "cover"
                ? ["Pine", "Berry", "None"]
                : k === "currency"
                  ? ["INR", "USD", "GBP", "EUR"]
                  : null;
          if (step === 2)
            return (
              <div key={k} className="between">
                <strong>{labels[k]}</strong>
                {getValues(k) === "" ? "—" : getValues(k)}
              </div>
            );
          return (
            <label key={k} hidden={step !== Number(i >= 5)}>
              {labels[k]}
              {options ? (
                <select {...register(k)}>
                  {options.map((o) => (
                    <option key={o}>{o}</option>
                  ))}
                </select>
              ) : (
                <input
                  type={
                    numeric ? "number" : i === 2 || i === 3 ? "date" : "text"
                  }
                  {...register(k, { valueAsNumber: numeric })}
                />
              )}
              {errors[k] && <span role="alert">{errors[k].message}</span>}
            </label>
          );
        })}
        {step === 0 && (
          <div aria-label="Cover choices" className="row">
            <div className="cover flex-1">Pine</div>
            <div className="cover Berry flex-1">Berry</div>
          </div>
        )}
        {feedback}
        <div className="row">
          {step > 0 && (
            <button
              type="button"
              className="outline"
              onClick={() => set(step - 1)}
            >
              Back
            </button>
          )}
          <button disabled={busy}>
            {step === 2 ? "Create event" : "Continue"}
          </button>
        </div>
      </form>
    </main>
  );
}
