import { NextResponse } from "next/server";
import { analyze } from "@/lib/analyze";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const text = typeof body.text === "string" ? body.text.slice(0, 4000) : "";
    if (text.trim().length < 3) return NextResponse.json({ error: "Please paste a client request first." }, { status: 400 });
    const result = await analyze(text, { sampleId: typeof body.sampleId === "string" ? body.sampleId : undefined });
    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ error: "Something went wrong reading that. Please try again." }, { status: 500 });
  }
}
