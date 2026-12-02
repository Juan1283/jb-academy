import { saveCourse } from "@/app/admin/actions";

type Course = { id: string; title: string; description: string; required_plan: string; position: number; published: boolean };

export function CourseForm({ course }: { course?: Course }) {
  return (
    <form className="panel" action={saveCourse}>
      <h2>{course ? "Modifier le cours" : "Nouveau cours"}</h2>
      {course && <input type="hidden" name="id" value={course.id} />}
      <label htmlFor="title">Titre</label><input id="title" name="title" required defaultValue={course?.title} />
      <label htmlFor="description">Description</label><textarea id="description" name="description" defaultValue={course?.description} style={{ minHeight: 70 }} />
      <label htmlFor="required_plan">Formule requise</label>
      <select id="required_plan" name="required_plan" defaultValue={course?.required_plan ?? "community"}>
        <option value="free">Gratuit (tout compte)</option>
        <option value="community">Communauté — 39 €/mois</option>
        <option value="program">Programme 6 semaines — 997 €</option>
      </select>
      <label htmlFor="position">Ordre d'affichage</label><input id="position" name="position" type="number" defaultValue={course?.position ?? 1} />
      <label style={{ display: "flex", gap: 8, alignItems: "center", fontWeight: 500 }}>
        <input type="checkbox" name="published" defaultChecked={course?.published} style={{ width: 20, minHeight: 20 }} /> Publié (visible par les élèves)
      </label>
      <button className="dark" type="submit" style={{ marginTop: 14 }}>Enregistrer</button>
    </form>
  );
}
