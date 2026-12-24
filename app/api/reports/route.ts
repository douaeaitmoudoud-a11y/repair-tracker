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

// Change a report's status (staff only)
export async function PATCH(request: Request) {
  const { id, status, passcode } = await request.json();

  if (!process.env.ADMIN_PASSCODE || passcode !== process.env.ADMIN_PASSCODE) {
    return Response.json({ error: "Wrong passcode" }, { status: 401 });
  }
  if (!["new", "in progress", "fixed"].includes(status)) {
    return Response.json({ error: "Unknown status" }, { status: 400 });
  }

  const rows = await sql`
    UPDATE reports SET status = ${status}
    WHERE id = ${id}
    RETURNING *`;
  return Response.json(rows[0]);
}

// "Me too": add one to a report's count
export async function PUT(request: Request) {
  const { id } = await request.json();
  const rows = await sql`
    UPDATE reports SET affected = affected + 1
    WHERE id = ${id}
    RETURNING *`;
  return Response.json(rows[0]);
}