import { NextResponse } from "next/server";
import { runReminders } from "@/server/services/reminders";

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }

  const dry = new URL(req.url).searchParams.get("dry") === "1";
  const result = await runReminders({ dryRun: dry });
  return NextResponse.json(result);
}