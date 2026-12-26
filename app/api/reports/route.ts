import { neon } from "@neondatabase/serverless";
import { connection } from "next/server";

const sql = neon(process.env.DATABASE_URL!);
const categories = ["Electrical", "Plumbing", "IT", "Furniture", "Other"];

// Ask the AI which category a problem belongs to
async function findCategory(problem: string) {
  try {
    const res = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": process.env.GEMINI_API_KEY!,
        },
        body: JSON.stringify({
          contents: [{ parts: [{ text:
            `Classify this campus repair report. It may have spelling mistakes or be in English, French or Arabic. Reply with one word only from: ${categories.join(", ")}.\nReport: ${problem}`,
          }] }],
        }),
        signal: AbortSignal.timeout(20000)
      }
    );
    if (!res.ok) {
      console.log("AI error", res.status);
      return "Other";
    }
    const data = await res.json();
    const parts: { text?: string; thought?: boolean }[] =
    data.candidates?.[0]?.content?.parts ?? [];
    const answer = parts.filter((p) => !p.thought).map((p) => p.text ?? "").join("");
    console.log("AI said:", answer);
    const clean = answer.replace(/[^a-z]/gi, "").toLowerCase();
    return categories.find((c) => c.toLowerCase() === clean) ?? "Other";
    } catch (error) {
    console.log("AI did not answer:", String(error));
    return "Other"; // the report is still saved
  }
}
// Email an alert for a new report
async function sendAlert(category: string, location: string, problem: string) {
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: "Repair Tracker <onboarding@resend.dev>",
        to: [process.env.ALERT_EMAIL],
        subject: `[${category}] New repair report`,
        text: `Department: ${category}\nLocation: ${location}\nProblem: ${problem}`,
      }),
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) console.log("Email error", res.status, await res.text());
  } catch (error) {
    console.log("Email not sent:", String(error));
  }
}
export async function GET() {
  await connection();
  const reports = await sql`SELECT * FROM reports ORDER BY id DESC`;
  return Response.json(reports);
}

export async function POST(request: Request) {
  const { location, problem } = await request.json();
  if (!location?.trim() || !problem?.trim()) {
    return Response.json({ error: "Fill in both boxes" }, { status: 400 });
  }
  if (location.length > 100 || problem.length > 300) {
    return Response.json({ error: "Too long" }, { status: 400 });
  }
  const category = await findCategory(problem);
  const rows = await sql`
    INSERT INTO reports (location, problem, category)
    VALUES (${location}, ${problem}, ${category})
    RETURNING *`;
  await sendAlert(category, location, problem);
  return Response.json(rows[0], { status: 201 });
}

export async function PUT(request: Request) {
  const { id } = await request.json();
  const rows = await sql`
    UPDATE reports SET affected = affected + 1
    WHERE id = ${id}
    RETURNING *`;
  return Response.json(rows[0]);
}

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