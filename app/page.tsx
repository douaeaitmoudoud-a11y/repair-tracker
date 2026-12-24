
"use client";

import { useEffect, useState } from "react";

type Report = {
  id: number;
  location: string;
  problem: string;
  status: string;
};

export default function Home() {
  const [reports, setReports] = useState<Report[]>([]);
  const [location, setLocation] = useState("");
  const [problem, setProblem] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  // Load reports from the database when the page opens
  useEffect(() => {
    async function loadReports() {
      try {
        const response = await fetch("/api/reports");

        if (!response.ok) {
          throw new Error("Could not load reports");
        }

        const data = await response.json();
        setReports(data);
      } catch {
        setError("Could not load reports. Please refresh.");
      }
    }

    loadReports();
  }, []);

  // Send a new report to the database
  async function addReport(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!location.trim() || !problem.trim()) {
      setError("Please fill in both fields.");
      return;
    }

    setSaving(true);
    setError("");

    try {
      const response = await fetch("/api/reports", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          location,
          problem,
        }),
      });

      if (!response.ok) {
        throw new Error("Could not save report");
      }

      const savedReport = await response.json();

      setReports((previous) => [savedReport, ...previous]);

      setLocation("");
      setProblem("");
    } catch {
      setError("Could not save your report. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  const box = "w-full rounded border border-gray-400 p-3";

  return (
    <main className="mx-auto max-w-md space-y-6 p-6">
      <h1 className="text-2xl font-bold">
        Campus repair tracker
      </h1>

      <form onSubmit={addReport} className="space-y-3">
        <input
          className={box}
          aria-label="Location"
          placeholder="Where is it?"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
        />

        <input
          className={box}
          aria-label="Problem"
          placeholder="What is broken?"
          value={problem}
          onChange={(e) => setProblem(e.target.value)}
        />

        <button
          type="submit"
          disabled={saving}
          className="w-full rounded bg-emerald-700 p-3 text-white disabled:opacity-50"
        >
          {saving ? "Saving..." : "Report problem"}
        </button>
      </form>

      {error && (
        <p className="text-red-600" role="alert">
          {error}
        </p>
      )}

      {reports.length === 0 && (
        <p>No reports yet. Add the first one.</p>
      )}

      <ul className="space-y-3">
        {reports.map((report) => (
          <li
            key={report.id}
            className="rounded border border-gray-400 p-3"
          >
            <strong>{report.location}</strong>
            <p>{report.problem}</p>
            <p className="text-sm text-gray-500">
              Status: {report.status}
            </p>
          </li>
        ))}
      </ul>
    </main>
  );
}
