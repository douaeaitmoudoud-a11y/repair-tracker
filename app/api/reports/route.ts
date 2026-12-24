import { neon } from "@neondatabase/serverless";
import { connection } from "next/server";

const sql = neon(process.env.DATABASE_URL!);

// Send back all reports, newest first
export async function GET() {
  await connection(); // read fresh data on every visit
  const reports = await sql`SELECT * FROM reports ORDER BY id DESC`;
  return Response.json(reports);
}

// Save a new report
export async function POST(request: Request) {
  const { location, problem } = await request.json();
  if (!location?.trim() || !problem?.trim()) {
    return Response.json({ error: "Fill in both boxes" }, { status: 400 });
  }
  const rows = await sql`
    INSERT INTO reports (location, problem)
    VALUES (${location}, ${problem})
    RETURNING *`;
  return Response.json(rows[0], { status: 201 });
}