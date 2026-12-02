import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { streamText, takeAiCredit } from "@/lib/anthropic";
import { STUDIO_SYSTEM, studioCreate, studioEdit, type StudioInput } from "@/lib/tools/studio";

export const maxDuration = 300;

export async function POST(req: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non connecté" }, { status: 401 });
  if (!(await takeAiCredit(supabase, user.id, "studio"))) {
    return NextResponse.json({ error: "Limite quotidienne atteinte : réessayez demain." }, { status: 429 });
  }
  const body = (await req.json()) as { mode: "create" | "edit"; input?: StudioInput; html?: string; instruction?: string };
  const prompt = body.mode === "edit"
    ? studioEdit(String(body.html ?? "").slice(0, 200000), String(body.instruction ?? "").slice(0, 1000))
    : studioCreate({
        brand: String(body.input?.brand ?? "").slice(0, 200),
        offer: String(body.input?.offer ?? "").slice(0, 3000),
        audience: String(body.input?.audience ?? "").slice(0, 500),
        cta: String(body.input?.cta ?? "").slice(0, 500),
        style: String(body.input?.style ?? "net").slice(0, 40),
        color: String(body.input?.color ?? "#00463c").slice(0, 20),
        sections: (body.input?.sections ?? []).map((s) => String(s).slice(0, 40)).slice(0, 10),
      });
  return streamText(STUDIO_SYSTEM, prompt, 64000);
}
