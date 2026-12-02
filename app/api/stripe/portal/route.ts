import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { siteUrl, stripe } from "@/lib/stripe";

/** Ouvre le portail Stripe : factures, carte, résiliation. */
export async function POST() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.redirect(`${siteUrl()}/login`, 303);
  const { data: profile } = await supabase.from("profiles").select("stripe_customer_id").eq("id", user.id).single();
  if (!profile?.stripe_customer_id) return NextResponse.redirect(`${siteUrl()}/app/compte`, 303);
  const portal = await stripe.billingPortal.sessions.create({ customer: profile.stripe_customer_id, return_url: `${siteUrl()}/app/compte` });
  return NextResponse.redirect(portal.url, 303);
}
