import type Stripe from "stripe";
import { createServiceClient } from "@/lib/supabase/server";
import { stripe } from "@/lib/stripe";

/** Reçoit les événements Stripe et ouvre ou ferme les accès. */
export async function POST(req: Request) {
  const body = await req.text();
  const sig = req.headers.get("stripe-signature") ?? "";
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, sig, process.env.STRIPE_WEBHOOK_SECRET!);
  } catch {
    return new Response("Signature invalide", { status: 400 });
  }
  const db = createServiceClient();
  const now = new Date().toISOString();

  switch (event.type) {
    case "checkout.session.completed": {
      const s = event.data.object;
      const userId = s.client_reference_id ?? s.metadata?.user_id;
      const plan = s.metadata?.plan;
      if (!userId || (plan !== "community" && plan !== "program")) break;
      if (s.mode === "subscription" && s.subscription) {
        const subId = typeof s.subscription === "string" ? s.subscription : s.subscription.id;
        await db.from("purchases").upsert(
          { user_id: userId, plan, status: "active", stripe_session_id: s.id, stripe_subscription_id: subId, updated_at: now },
          { onConflict: "stripe_subscription_id" },
        );
      } else if (s.payment_status === "paid") {
        await db.from("purchases").upsert(
          { user_id: userId, plan, status: "paid", stripe_session_id: s.id, updated_at: now },
          { onConflict: "stripe_session_id" },
        );
      }
      break;
    }
    case "customer.subscription.updated":
    case "customer.subscription.deleted": {
      const sub = event.data.object;
      await db.from("purchases").update({ status: sub.status, updated_at: now }).eq("stripe_subscription_id", sub.id);
      break;
    }
    case "charge.refunded": {
      // Remboursement complet d'un paiement unique : on retire l'accès.
      const ch = event.data.object;
      if (!ch.refunded || !ch.payment_intent) break;
      const pi = typeof ch.payment_intent === "string" ? ch.payment_intent : ch.payment_intent.id;
      const sessions = await stripe.checkout.sessions.list({ payment_intent: pi, limit: 1 });
      const sid = sessions.data[0]?.id;
      if (sid) await db.from("purchases").update({ status: "refunded", updated_at: now }).eq("stripe_session_id", sid);
      break;
    }
  }
  return new Response("ok");
}
