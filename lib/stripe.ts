import Stripe from "stripe";

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY ?? "sk_test_missing");

export const PRICES = {
  community: { price: process.env.STRIPE_PRICE_COMMUNITY, mode: "subscription" as const },
  program: { price: process.env.STRIPE_PRICE_PROGRAM, mode: "payment" as const },
};
export type PaidPlan = keyof typeof PRICES;

export const siteUrl = () => (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
