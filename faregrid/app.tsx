import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { cities, fleet, type Trip, type quote } from "./api/dispatch";
import {
  Route,
  ArrowRight,
  Plus,
  Trash2,
  Download,
  CarFront,
  Clock,
  RotateCcw,
} from "lucide-react";
type Row = ReturnType<typeof quote>;
const examples: Trip[] = [
  { from: "Mumbai", to: "Pune", pax: 3, vehicle: 0, start: "07:30" },
  { from: "Thane", to: "Nashik", pax: 5, vehicle: 1, start: "09:00" },
  { from: "Badlapur", to: "Lonavala", pax: 7, vehicle: 2, start: "10:30" },
  { from: "Pune", to: "Mumbai", pax: 2, vehicle: 0, start: "14:00" },
  { from: "Nashik", to: "Thane", pax: 4, vehicle: 1, start: "16:00" },
];
const money = (n: number) => "₹" + n.toLocaleString("en-IN");
const time = (n: number) =>
  [Math.floor(n / 60), n % 60].map((x) => String(x).padStart(2, "0")).join(":");
async function calculate(trips: Trip[]): Promise<Row[]> {
  const r = await fetch("/api/dispatch", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ trips }),
  });
  const data = await r.json();
  if (!r.ok) throw Error(data.error);
  return data.rows;
}
function App() {
  const [rows, set] = useState<Row[]>([]),
    [draft, change] = useState<Trip>({
      ...examples[2],
      from: "Lonavala",
      to: "Thane",
      start: "13:00",
    }),
    [error, warn] = useState(""),
    [busy, wait] = useState(false),
    [preview, show] = useState("");
  async function save(trips: Trip[]) {
    wait(true);
    warn("");
    try {
      const results = await calculate(trips);
      set(results);
      localStorage.setItem("dispatch", JSON.stringify(results));
    } catch (e) {
      warn((e as Error).message);
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    save(JSON.parse(localStorage.getItem("dispatch") ?? "null") ?? examples);
  }, []);
  useEffect(() => {
    let active = true;
    show("Calculating…");
    const timer = setTimeout(
      () =>
        calculate([draft])
          .then(([r]) => {
            if (active)
              show(
                money(r.fare) +
                  " · " +
                  r.distance +
                  " km · until " +
                  time(r.end),
              );
          })
          .catch((e) => {
            if (active) show(e.message);
          }),
      250,
    );
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [draft]);
  function select(key: "from" | "to") {
    return (
      <label>
        {key === "from" ? "Pickup" : "Destination"}
        <select
          value={draft[key]}
          onChange={(e) => change({ ...draft, [key]: e.target.value })}
        >
          {cities.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </label>
    );
  }
  const csv = [
    "Pickup,Destination,Start,Available,Driver,Passengers,KM,INR",
    ...rows.map((r) =>
      [
        r.from,
        r.to,
        r.start,
        time(r.end),
        fleet[r.vehicle].name,
        r.pax,
        r.distance,
        r.fare,
      ].join(","),
    ),
  ].join("\n");
  return (
    <>
      <header>
        <nav>
          <b>
            <Route />
            FareGrid
          </b>
          <span>Maharashtra / Day planner</span>
        </nav>
      </header>
      <main>
        <div className="top">
          <h1>Dispatch board</h1>
          <a
            download="trips.csv"
            href={"data:text/csv;charset=utf-8," + encodeURIComponent(csv)}
          >
            <Download size={16} /> Export CSV
          </a>
        </div>
        <section>
          <article>
            <small>ESTIMATED FARES</small>
            <strong>{money(rows.reduce((s, r) => s + r.fare, 0))}</strong>
          </article>
          <article>
            <small>TRIPS</small>
            <strong>{rows.length}</strong>
          </article>
          <article>
            <small>DISTANCE</small>
            <strong>{rows.reduce((s, r) => s + r.distance, 0)} km</strong>
          </article>
        </section>
        <div className="layout">
          <div>
            <aside>
              <h2>
                <Clock />
                Fleet schedule
              </h2>
              <div className="track">
                {["00", "06", "12", "18", "24"].map((x) => (
                  <small key={x}>{x}</small>
                ))}
              </div>
              {fleet.map((v, i) => (
                <div className="line" key={i}>
                  <span>{v.name.split(" ")[0]}</span>
                  <div>
                    {rows
                      .filter((r) => r.vehicle === i)
                      .map((r) => (
                        <i
                          key={r.start}
                          title={
                            r.from +
                            " → " +
                            r.to +
                            " • " +
                            r.start +
                            " – " +
                            time(r.end)
                          }
                          style={{
                            left: r.begin / 14.4 + "%",
                            width: (r.end - r.begin) / 14.4 + "%",
                          }}
                        />
                      ))}
                  </div>
                </div>
              ))}
            </aside>
            <div className="top">
              <h2>Trip manifest</h2>
              <button
                disabled={busy}
                onClick={() => {
                  if (confirm("Replace this plan with the five sample trips?"))
                    save(examples);
                }}
              >
                <RotateCcw size={15} /> Reset sample
              </button>
            </div>
            {!rows.length && !busy && (
              <p>No trips scheduled. Add a trip to start.</p>
            )}
            {rows.map((r, i) => (
              <div className="row" key={i}>
                <b>{r.start}</b>
                <div>
                  <b>
                    {r.from} <ArrowRight size={14} /> {r.to}
                  </b>
                  <small>
                    {fleet[r.vehicle].name} · {r.pax} pax · {r.distance} km ·
                    until {time(r.end)}
                  </small>
                </div>
                <b>{money(r.fare)}</b>
                <button
                  disabled={busy}
                  aria-label={"Remove trip " + r.start}
                  onClick={() => save(rows.filter((_, j) => i !== j))}
                >
                  <Trash2 size={17} />
                </button>
              </div>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              save([...rows, draft]);
            }}
          >
            <h2>
              <CarFront />
              New trip
            </h2>
            {select("from")}
            {select("to")}
            <label>
              Driver & vehicle
              <select
                value={draft.vehicle}
                onChange={(e) => change({ ...draft, vehicle: +e.target.value })}
              >
                {fleet.map((v, i) => (
                  <option key={i} value={i}>
                    {v.name} · {v.seats} seats
                  </option>
                ))}
              </select>
            </label>
            <div className="pair">
              <label>
                Pickup time
                <input
                  required
                  type="time"
                  value={draft.start}
                  onChange={(e) => change({ ...draft, start: e.target.value })}
                />
              </label>
              <label>
                Passengers
                <input
                  required
                  type="number"
                  min={1}
                  max={9}
                  value={draft.pax || ""}
                  onChange={(e) => change({ ...draft, pax: +e.target.value })}
                />
              </label>
            </div>
            <p aria-live="polite">{preview}</p>
            <button disabled={busy} className="add">
              <Plus size={18} /> Add trip
            </button>
            {error && <p role="alert">{error}</p>}
            <small>
              ₹300 base + ₹{fleet[draft.vehicle].rate}/km. Includes a 20 min
              turnaround. Approximate routes, excluding tolls and repositioning.
            </small>
          </form>
        </div>
        <footer>
          Single-day simulation · Saved in this browser ·{" "}
          <a href="https://github.com/AtharvShinde2004/Myprojects/tree/main/faregrid">
            Source code ↗
          </a>
        </footer>
      </main>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
