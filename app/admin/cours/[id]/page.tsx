import { notFound } from "next/navigation";
import { CourseForm } from "@/components/admin/CourseForm";
import { LessonEditor, type LessonRow } from "@/components/admin/LessonEditor";
import { deleteCourse, deleteLesson } from "@/app/admin/actions";
import { requireAdmin } from "@/lib/session";

export default async function AdminCourse({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await requireAdmin();
  const [{ data: course }, { data: lessons }] = await Promise.all([
    supabase.from("courses").select("id, title, description, required_plan, position, published").eq("id", id).single(),
    supabase.from("lessons").select("id, course_id, module, title, kind, minutes, position, video_path, video_url, body, exercise").eq("course_id", id).order("position").returns<LessonRow[]>(),
  ]);
  if (!course) notFound();
  return (
    <div className="grid2">
      <div>
        <CourseForm course={course} />
        <form action={deleteCourse} className="panel" style={{ marginTop: 16 }}>
          <input type="hidden" name="id" value={course.id} />
          <p className="mute">Supprimer le cours efface aussi ses leçons, ses vidéos et la progression des élèves.</p>
          <button type="submit">Supprimer ce cours</button>
        </form>
      </div>
      <div>
        <LessonEditor courseId={course.id} lessons={lessons ?? []} />
        <div className="panel" style={{ marginTop: 16 }}>
          <h3>Supprimer une leçon</h3>
          <ul className="list">
            {(lessons ?? []).map((l) => (
              <li key={l.id}>
                <span>{l.position}. {l.title}</span>
                <form action={deleteLesson}><input type="hidden" name="id" value={l.id} /><button type="submit">Supprimer</button></form>
              </li>
            ))}
            {!lessons?.length && <li className="mute">Aucune leçon.</li>}
          </ul>
        </div>
      </div>
    </div>
  );
}
