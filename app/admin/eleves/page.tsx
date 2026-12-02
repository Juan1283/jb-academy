import { PLAN_LABEL, requireAdmin, type Plan } from "@/lib/session";

export default async function Students() {
  const { supabase } = await requireAdmin();
  const [{ data: profiles }, { data: purchases }, { data: progress }, { data: lessons }] = await Promise.all([
    supabase.from("profiles").select("id, full_name, email, role, created_at").order("created_at", { ascending: false }),
    supabase.from("purchases").select("user_id, plan, status"),
    supabase.from("progress").select("user_id, lesson_id, done, answer, updated_at"),
    supabase.from("lessons").select("id, title"),
  ]);
  const title = new Map((lessons ?? []).map((l) => [l.id, l.title]));
  const students = (profiles ?? []).filter((p) => p.role !== "admin");

  return (
    <>
      <h1>Élèves ({students.length})</h1>
      {!students.length ? <div className="empty">Aucun élève inscrit pour l'instant.</div> : (
        <div className="scroll">
          <table>
            <thead><tr><th>Élève</th><th>Formules</th><th>Leçons terminées</th><th>Réponses aux exercices</th></tr></thead>
            <tbody>
              {students.map((s) => {
                const plans = (purchases ?? []).filter((p) => p.user_id === s.id && ["active", "trialing", "paid"].includes(p.status));
                const prog = (progress ?? []).filter((p) => p.user_id === s.id);
                const answers = prog.filter((p) => p.answer);
                return (
                  <tr key={s.id}>
                    <td><strong>{s.full_name || "Sans nom"}</strong><br /><span className="mute">{s.email} · depuis le {new Date(s.created_at).toLocaleDateString("fr-FR")}</span></td>
                    <td>{plans.length ? plans.map((p) => PLAN_LABEL[p.plan as Plan]).join(", ") : <span className="mute">Gratuit</span>}</td>
                    <td>{prog.filter((p) => p.done).length} / {lessons?.length ?? 0}</td>
                    <td>
                      {answers.map((a) => (
                        <details key={a.lesson_id}><summary>{title.get(a.lesson_id) ?? "Leçon"}</summary><p style={{ whiteSpace: "pre-wrap" }}>{a.answer}</p></details>
                      ))}
                      {!answers.length && <span className="mute">Aucune</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
