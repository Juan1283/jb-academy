import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type Plan = "free" | "community" | "program";
export const PLAN_LEVEL: Record<Plan, number> = { free: 0, community: 1, program: 2 };
export const PLAN_LABEL: Record<Plan, string> = {
  free: "Gratuit",
  community: "Communauté — 39 €/mois",
  program: "Programme 6 semaines — 997 €",
};

export type Profile = { id: string; full_name: string; role: "student" | "admin" };

/** Utilisateur connecté + profil + niveau d'accès. Redirige vers /login sinon. */
export async function requireUser() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const [{ data: profile }, { data: purchases }] = await Promise.all([
    supabase.from("profiles").select("id, full_name, role").eq("id", user.id).single<Profile>(),
    supabase.from("purchases").select("plan, status").eq("user_id", user.id),
  ]);
  const active = (purchases ?? []).filter((p) => ["active", "trialing", "paid"].includes(p.status));
  const level = Math.max(0, ...active.map((p) => PLAN_LEVEL[p.plan as Plan] ?? 0));
  const isAdmin = profile?.role === "admin";
  return { supabase, user, profile, level: isAdmin ? 99 : level, isAdmin };
}

export async function requireAdmin() {
  const ctx = await requireUser();
  if (!ctx.isAdmin) redirect("/app");
  return ctx;
}
