import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { streamText, takeAiCredit } from "@/lib/anthropic";
import { AGENT_SYSTEM, agentRequest, type AgentInput } from "@/lib/tools/agent";

export const maxDuration = 300;

export async function POST(req: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non connecté" }, { status: 401 });
  if (!(await takeAiCredit(supabase, user.id, "agent"))) {
    return NextResponse.json({ error: "Limite quotidienne atteinte : réessayez demain." }, { status: 429 });
  }
  const input = (await req.json()) as AgentInput;
  const clip = (s: unknown) => String(s ?? "").slice(0, 4000);
  const v = Object.fromEntries(Object.entries(input).map(([k, val]) => [k, clip(val)])) as AgentInput;
  v.channel = input.channel === "whatsapp" ? "whatsapp" : "voice";
  return streamText(AGENT_SYSTEM, agentRequest(v), 16000);
}
