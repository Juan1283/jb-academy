import { NextResponse } from "next/server";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { PRICES, siteUrl, stripe, type PaidPlan } from "@/lib/stripe";

export async function POST(req: Request) {
  const form = await req.formData();
  const plan = String(form.get("plan")) as PaidPlan;
  if (!(plan in PRICES)) return NextResponse.json({ error: "Formule inconnue" }, { status: 400 });
  const { price, mode } = PRICES[plan];
  if (!price) return NextResponse.json({ error: "Prix Stripe non configuré" }, { status: 500 });

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.redirect(`${siteUrl()}/login?mode=signup&next=${encodeURIComponent("/app/compte")}`, 303);

  // Un client Stripe par élève, mémorisé dans son profil.
  const admin = createServiceClient();
  const { data: profile } = await admin.from("profiles").select("stripe_customer_id, full_name").eq("id", user.id).single();
  let customer = profile?.stripe_customer_id as string | null;
  if (!customer) {
    const c = await stripe.customers.create({ email: user.email, name: profile?.full_name || undefined, metadata: { user_id: user.id } });
    customer = c.id;
    await admin.from("profiles").update({ stripe_customer_id: customer }).eq("id", user.id);
  }

  const session = await stripe.checkout.sessions.create({
    mode,
    customer,
    client_reference_id: user.id,
    line_items: [{ price, quantity: 1 }],
    metadata: { plan, user_id: user.id },
    ...(mode === "subscription" ? { subscription_data: { metadata: { plan, user_id: user.id } } } : {}),
    allow_promotion_codes: true,
    success_url: `${siteUrl()}/app?paid=1`,
    cancel_url: `${siteUrl()}/app/compte`,
  });
  return NextResponse.redirect(session.url!, 303);
}
