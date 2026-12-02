import Link from "next/link";
import { PLAN_LABEL, PLAN_LEVEL, requireUser, type Plan } from "@/lib/session";

type Course = { id: string; title: string; description: string; required_plan: Plan };

export default async function Courses({ searchParams }: { searchParams: Promise<{ paid?: string }> }) {
  const { supabase, user, level } = await requireUser();
  const { paid } = await searchParams;
  const [{ data: courses }, { data: lessons }, { data: progress }] = await Promise.all([
    supabase.from("courses").select("id, title, description, required_plan").eq("published", true).order("position").returns<Course[]>(),
    supabase.from("lessons").select("id, course_id"),
    supabase.from("progress").select("lesson_id").eq("user_id", user.id).eq("done", true),
  ]);
  const done = new Set((progress ?? []).map((p) => p.lesson_id));

  return (
    <>
      <h1>Mes cours</h1>
      {paid && <p className="panel" role="status">Merci ! Votre paiement est confirmé : l'accès s'ouvre dans quelques secondes. Rechargez la page si un cours reste verrouillé.</p>}
      {!courses?.length ? (
        <div className="empty">Aucun cours publié pour l'instant.</div>
      ) : (
        <div className="cards" style={{ marginTop: 16 }}>
          {courses.map((c) => {
            const open = PLAN_LEVEL[c.required_plan] <= level;
            const ls = (lessons ?? []).filter((l) => l.course_id === c.id);
            const pct = ls.length ? Math.round((ls.filter((l) => done.has(l.id)).length / ls.length) * 100) : 0;
            return (
              <Link key={c.id} href={`/app/cours/${c.id}`} className="course">
                <span className={open ? "tag" : "tag lock"}>{open ? (c.required_plan === "free" ? "Gratuit" : "Inclus") : `Verrouillé · ${PLAN_LABEL[c.required_plan]}`}</span>
                <b style={{ marginTop: 10 }}>{c.title}</b>
                <span className="mute">{c.description}</span>
                {open && (<><span className="meter"><i style={{ width: `${pct}%` }} /></span><span className="mute">{ls.length} leçons · {pct} % terminé</span></>)}
              </Link>
            );
          })}
        </div>
      )}
    </>
  );
}
