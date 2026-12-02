import Link from "next/link";
import { CourseForm } from "@/components/admin/CourseForm";
import { PLAN_LABEL, requireAdmin, type Plan } from "@/lib/session";

export default async function AdminHome() {
  const { supabase } = await requireAdmin();
  const { data: courses } = await supabase.from("courses").select("id, title, required_plan, published, position, lessons(count)").order("position");
  return (
    <div className="grid2">
      <CourseForm />
      <div className="panel">
        <h2>Cours</h2>
        <ul className="list">
          {(courses ?? []).map((c) => (
            <li key={c.id}>
              <span><strong>{c.title}</strong> <span className="mute">· {PLAN_LABEL[c.required_plan as Plan]} · {(c.lessons as unknown as { count: number }[])[0]?.count ?? 0} leçons · {c.published ? "publié" : "brouillon"}</span></span>
              <Link className="btn" href={`/admin/cours/${c.id}`}>Gérer</Link>
            </li>
          ))}
          {!courses?.length && <li className="mute">Aucun cours : créez le premier avec le formulaire.</li>}
        </ul>
      </div>
    </div>
  );
}
