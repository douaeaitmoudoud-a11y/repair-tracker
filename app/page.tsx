"use client";
import { useEffect, useState } from "react";

type Report = { id: number; location: string; problem: string; status: string; affected: number; category: string };

const colors: Record<string, string> = {
  "new": "bg-red-100 text-red-900",
  "in progress": "bg-amber-100 text-amber-900",
  "fixed": "bg-emerald-100 text-emerald-900",
};

export default function Home() {
  const [reports, setReports] = useState<Report[]>([]);
  const [location, setLocation] = useState("");
  const [problem, setProblem] = useState("");
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");
  const [sending, setSending] = useState(false);
    const [inbox, setInbox] = useState("all");
    const [room, setRoom] = useState("");

  // Read the room name from the link, e.g. ?room=Library
  useEffect(() => {
    const value = new URLSearchParams(window.location.search).get("room");
    if (value) {
      setRoom(value);
      setLocation(value);
    }
  }, []);

  useEffect(() => {
    fetch("/api/reports")
      .then((res) => {
        if (!res.ok) throw new Error();
        return res.json();
      })
      .then(setReports)
      .catch(() => setError("Could not load reports. Refresh to try again."));
  }, []);

  // One helper for sending changes to the server
  async function send(method: string, data: object) {
    const res = await fetch("/api/reports", {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      setError(res.status === 401 ? "Wrong passcode." : "Something went wrong. Try again.");
      return null;
    }
    setError("");
    return res.json();
  }

  const replace = (updated: Report) =>
    setReports((old) => old.map((r) => (r.id === updated.id ? updated : r)));

  async function addReport(e: React.FormEvent) {
    e.preventDefault();
    if (!location.trim() || !problem.trim()) return;
    setSending(true);
    const saved = await send("POST", { location, problem });
    setSending(false);
    if (!saved) return;
    setReports((old) => [saved, ...old]);
    setLocation(room);
    setProblem("");
  }

  async function meToo(id: number) {
    const updated = await send("PUT", { id });
    if (updated) replace(updated);
  }

  async function changeStatus(id: number, status: string) {
    const passcode = window.prompt("Staff passcode");
    if (!passcode) return;
    const updated = await send("PATCH", { id, status, passcode });
    if (updated) replace(updated);
  }

    const shown = reports.filter(
    (r) =>
      (filter === "all" || r.status === filter) &&
          (inbox === "all" || r.category === inbox) &&
      (!room || r.location.toLowerCase() === room.toLowerCase())
  );
  const box = "w-full rounded-lg border border-gray-300 bg-white p-3";

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      <main className="mx-auto max-w-xl space-y-6 p-4 sm:p-8">
        <header>
          <h1 className="text-3xl font-bold text-emerald-800">Campus repair tracker</h1>
          <p className="text-sm text-gray-600">Student prototype, not an official AUI service.</p>
        </header>
        {room && (
          <p>
            Showing reports for <strong>{room}</strong>.{" "}
            <a href="/" className="underline">See all rooms</a>
          </p>
        )}
        <form onSubmit={addReport} className="space-y-3 rounded-xl bg-white p-4 shadow">
          <input className={box} aria-label="Location" placeholder="Where is it?"
            value={location} onChange={(e) => setLocation(e.target.value)} />
          <input className={box} aria-label="Problem" placeholder="What is broken?"
            value={problem} onChange={(e) => setProblem(e.target.value)} />
          <button disabled={sending}
            className="w-full rounded-lg bg-emerald-700 p-3 font-semibold text-white disabled:opacity-50">
            {sending ? "Sending..." : "Report problem"}
          </button>
        </form>

        {error && <p role="alert" className="text-red-700">{error}</p>}

        <div className="flex gap-2 overflow-x-auto">
          {["all", "new", "in progress", "fixed"].map((f) => (
            <button key={f} onClick={() => setFilter(f)} aria-pressed={filter === f}
              className={`whitespace-nowrap rounded-full border px-4 py-1 capitalize ${
                filter === f ? "bg-emerald-700 text-white" : "bg-white"}`}>
              {f}
            </button>
          ))}
        </div>
        <label className="block">
          Department inbox:{" "}
          <select className="rounded border bg-white p-1" value={inbox}
            onChange={(e) => setInbox(e.target.value)}>
            <option value="all">All departments</option>
            {["Electrical", "Plumbing", "IT", "Furniture", "Other"].map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </label>
        {shown.length === 0 && <p>No reports to show.</p>}

        <ul className="space-y-3">
          {shown.map((r) => (
            <li key={r.id} className="space-y-3 rounded-xl bg-white p-4 shadow">
              <div>
                <strong>{r.location}</strong>
                <p>{r.problem}</p>
                <p className="text-sm text-gray-600">Assigned to: {r.category} inbox</p>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button onClick={() => meToo(r.id)}
                  className="rounded-lg border border-emerald-700 px-3 py-1">
                  Me too ({r.affected})
                </button>
                <select aria-label="Status" value={r.status}
                  onChange={(e) => changeStatus(r.id, e.target.value)}
                  className={`rounded-full px-3 py-1 ${colors[r.status]}`}>
                  <option value="new">New</option>
                  <option value="in progress">In progress</option>
                  <option value="fixed">Fixed</option>
                </select>
              </div>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}