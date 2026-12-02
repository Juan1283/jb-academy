import { PLAN_LABEL, requireUser, type Plan } from "@/lib/session";

export default async function Account() {
  const { supabase, user, profile, isAdmin } = await requireUser();
  const { data: purchases } = await supabase.from("purchases").select("plan, status, created_at").eq("user_id", user.id).order("created_at", { ascending: false });
  const active = (purchases ?? []).filter((p) => ["active", "trialing", "paid"].includes(p.status));
  const has = (p: Plan) => active.some((x) => x.plan === p);
  return (
    <div style={{ maxWidth: 760 }}>
      <h1>Mon compte</h1>
      <p>{profile?.full_name} · {user.email}{isAdmin ? " · administrateur" : ""}</p>
      <div className="panel" style={{ marginTop: 16 }}>
        <h3>Mes formules</h3>
        {active.length ? (
          <ul className="list">{active.map((p, i) => <li key={i}><span>{PLAN_LABEL[p.plan as Plan]}</span><span className="tag">{p.status === "paid" ? "Payé" : "Actif"}</span></li>)}</ul>
        ) : <p className="mute">Vous n'avez pas encore de formule payante : les cours gratuits restent ouverts.</p>}
        <div className="row" style={{ marginTop: 14 }}>
          {!has("community") && !has("program") && (
            <form action="/api/stripe/checkout" method="post"><input type="hidden" name="plan" value="community" /><button className="dark">S'abonner à la communauté — 39 €/mois</button></form>
          )}
          {!has("program") && (
            <form action="/api/stripe/checkout" method="post"><input type="hidden" name="plan" value="program" /><button className="pri">Rejoindre le programme — 997 €</button></form>
          )}
          {(purchases ?? []).length > 0 && (
            <form action="/api/stripe/portal" method="post"><button>Factures et abonnement</button></form>
          )}
        </div>
      </div>
    </div>
  );
}
