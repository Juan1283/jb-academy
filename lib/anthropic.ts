import Anthropic from "@anthropic-ai/sdk";
import type { SupabaseClient } from "@supabase/supabase-js";

export const anthropic = new Anthropic();
export const MODEL = "claude-opus-5-5";

/** Vérifie et enregistre une utilisation d'IA. Renvoie false si la limite du jour est atteinte. */
export async function takeAiCredit(supabase: SupabaseClient, userId: string, tool: string) {
  const limit = Number(process.env.AI_DAILY_LIMIT ?? 40);
  const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  const { count } = await supabase
    .from("ai_usage")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .gte("created_at", since);
  if ((count ?? 0) >= limit) return false;
  await supabase.from("ai_usage").insert({ user_id: userId, tool });
  return true;
}

/**
 * Lance une génération en streaming et renvoie une Response texte que le navigateur lit au fil de l'eau.
 * Le repli côté serveur (fallbacks) relance la demande sur un autre modèle si elle est refusée.
 */
export function streamText(system: string, prompt: string, maxTokens = 32000) {
  const stream = anthropic.beta.messages.stream({
    model: MODEL,
    max_tokens: maxTokens,
    thinking: { type: "adaptive" },
    output_config: { effort: "medium" },
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system,
    messages: [{ role: "user", content: prompt }],
  });
  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        for await (const event of stream) {
          if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
            controller.enqueue(encoder.encode(event.delta.text));
          }
        }
        const final = await stream.finalMessage();
        if (final.stop_reason === "refusal") {
          controller.enqueue(encoder.encode("\n\n[La demande a été refusée par le modèle. Reformulez-la.]"));
        } else if (final.stop_reason === "max_tokens") {
          controller.enqueue(encoder.encode("\n\n[Réponse coupée : relancez la génération.]"));
        }
      } catch (err) {
        console.error("Claude API error", err);
        controller.enqueue(encoder.encode("\n\n[Erreur de l'IA : réessayez dans un instant.]"));
      } finally {
        controller.close();
      }
    },
    cancel() {
      stream.abort();
    },
  });
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
}
