"use client";
import { useEffect, useState } from "react";

type Report = { id: number; location: string; problem: string; status: string; affected: number };

export default function Home() {
  const [reports, setReports] = useState<Report[]>([]);
  const [location, setLocation] = useState("");
  const [problem, setProblem] = useState("");
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    fetch("/api/reports")
      .then((res) => {
        if (!res.ok) throw new Error();
        return res.json();
      })
      .then(setReports)
      .catch(() => setError("Could not load reports. Refresh to try again."));
  }, []);

  async function addReport(e: React.FormEvent) {
    e.preventDefault();
    if (!location.trim() || !problem.trim()) return;
    const res = await fetch("/api/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ location, problem }),
    });
    if (!res.ok) return setError("Could not save. Please try again.");
    const saved = await res.json();
    setReports((old) => [saved, ...old]);
    setLocation("");
    setProblem("");
    setError("");
  }

  async function changeStatus(id: number, status: string) {
    const passcode = window.prompt("Staff passcode");
    if (!passcode) return;
    const res = await fetch("/api/reports", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status, passcode }),
    });
    if (!res.ok) {
      return setError(res.status === 401 ? "Wrong passcode." : "Could not update.");
    }
    const updated = await res.json();
    setReports((old) => old.map((r) => (r.id === id ? updated : r)));
    setError("");
  }

  async function meToo(id: number) {
    const res = await fetch("/api/reports", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    if (!res.ok) return setError("Could not add you. Please try again.");
    const updated = await res.json();
    setReports((old) => old.map((r) => (r.id === id ? updated : r)));
    setError("");
  }
  const box = "w-full rounded border border-gray-400 p-3";
  const shown = reports.filter((r) => filter === "all" || r.status === filter);

  return (
    <main className="mx-auto max-w-md space-y-6 p-6">
      <h1 className="text-2xl font-bold">Campus repair tracker</h1>
      <p>Student prototype, not an official AUI service.</p>

      <form onSubmit={addReport} className="space-y-3">
        <input className={box} aria-label="Location" placeholder="Where is it?"
          value={location} onChange={(e) => setLocation(e.target.value)} />
        <input className={box} aria-label="Problem" placeholder="What is broken?"
          value={problem} onChange={(e) => setProblem(e.target.value)} />
        <button className="w-full rounded bg-emerald-700 p-3 text-white">
          Report problem
        </button>
      </form>

      {error && <p role="alert" className="text-red-600">{error}</p>}
      {reports.length === 0 && <p>No reports yet.</p>}

      <ul className="space-y-3">
            <label className="block">
        Show:{" "}
        <select className="rounded border border-gray-400 p-1" value={filter}
          onChange={(e) => setFilter(e.target.value)}>
          <option value="all">All</option>
          <option value="new">New</option>
          <option value="in progress">In progress</option>
          <option value="fixed">Fixed</option>
        </select>
      </label>
        {shown.map((r) => (
          <li key={r.id} className="space-y-2 rounded border border-gray-400 p-3">
            <strong>{r.location}</strong>
            <p>{r.problem}</p>
                        <button type="button" className="rounded border border-emerald-700 px-3 py-1"
              onClick={() => meToo(r.id)}>
              Me too ({r.affected})
            </button>
            <label className="block">
              Status:{" "}
              <select className="rounded border border-gray-400 p-1" value={r.status}
                onChange={(e) => changeStatus(r.id, e.target.value)}>
                <option value="new">New</option>
                <option value="in progress">In progress</option>
                <option value="fixed">Fixed</option>
              </select>
            </label>
          </li>
        ))}
      </ul>
    </main>
  );
}