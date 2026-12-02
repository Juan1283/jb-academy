"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { saveLesson } from "@/app/admin/actions";
import { createClient } from "@/lib/supabase/client";

export type LessonRow = {
  id: string; course_id: string; module: string; title: string; kind: string; minutes: number; position: number;
  video_path: string | null; video_url: string | null; body: string; exercise: string;
};

const empty = (courseId: string, position: number): Omit<LessonRow, "id"> & { id?: string } => ({
  course_id: courseId, module: "", title: "", kind: "video", minutes: 10, position, video_path: null, video_url: "", body: "", exercise: "",
});

export function LessonEditor({ courseId, lessons }: { courseId: string; lessons: LessonRow[] }) {
  const router = useRouter();
  const [l, setL] = useState(empty(courseId, lessons.length + 1));
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k: keyof LessonRow) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setL({ ...l, [k]: k === "minutes" || k === "position" ? Number(e.target.value) : e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      let video_path = l.video_path;
      if (file) {
        setStatus("Envoi de la vidéo…");
        const path = `${courseId}/${Date.now()}-${file.name.replace(/[^\w.-]+/g, "_")}`;
        const { error } = await createClient().storage.from("videos").upload(path, file, { contentType: file.type, upsert: false });
        if (error) throw new Error(`Vidéo non envoyée : ${error.message}`);
        video_path = path;
      }
      const r = await saveLesson({ ...l, video_path, video_url: l.video_url || null });
      if (r.error) throw new Error(r.error);
      setStatus("Leçon enregistrée.");
      setL(empty(courseId, lessons.length + (l.id ? 1 : 2)));
      setFile(null);
      router.refresh();
    } catch (err) {
      setStatus((err as Error).message);
    } finally { setBusy(false); }
  }

  return (
    <form className="panel" onSubmit={submit}>
      <div className="row" style={{ justifyContent: "space-between" }}>
        <h2 style={{ margin: 0 }}>{l.id ? "Modifier la leçon" : "Nouvelle leçon"}</h2>
        <select aria-label="Choisir une leçon à modifier" style={{ width: "auto" }} value={l.id ?? ""} onChange={(e) => {
          const found = lessons.find((x) => x.id === e.target.value);
          setL(found ? { ...found, video_url: found.video_url ?? "" } : empty(courseId, lessons.length + 1)); setFile(null); setStatus("");
        }}>
          <option value="">+ Nouvelle leçon</option>
          {lessons.map((x) => <option key={x.id} value={x.id}>{x.position}. {x.title}</option>)}
        </select>
      </div>
      <div className="f2">
        <div><label htmlFor="mod">Module</label><input id="mod" value={l.module} onChange={set("module")} placeholder="Module 1 — Les bases" /></div>
        <div><label htmlFor="ltitle">Titre</label><input id="ltitle" value={l.title} onChange={set("title")} required /></div>
        <div><label htmlFor="kind">Type</label>
          <select id="kind" value={l.kind} onChange={set("kind")}><option value="video">Vidéo</option><option value="theory">Théorie</option><option value="practice">Pratique</option></select></div>
        <div><label htmlFor="min">Durée (min)</label><input id="min" type="number" value={l.minutes} onChange={set("minutes")} /></div>
        <div><label htmlFor="pos">Ordre</label><input id="pos" type="number" value={l.position} onChange={set("position")} /></div>
      </div>
      <label htmlFor="file">Vidéo : fichier</label>
      <input id="file" type="file" accept="video/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
      {l.video_path && !file && <p className="mute">Vidéo actuelle : {l.video_path.split("/").pop()} <button type="button" onClick={() => setL({ ...l, video_path: null })}>Retirer</button></p>}
      <label htmlFor="url">ou lien (YouTube, Vimeo, Bunny…)</label>
      <input id="url" value={l.video_url ?? ""} onChange={set("video_url")} placeholder="https://" inputMode="url" />
      <label htmlFor="body">Contenu théorique (## titre, - liste, **gras**)</label>
      <textarea id="body" value={l.body} onChange={set("body")} style={{ minHeight: 180 }} />
      <label htmlFor="ex">Exercice pratique (laisser vide si aucun)</label>
      <textarea id="ex" value={l.exercise} onChange={set("exercise")} />
      <button className="dark" type="submit" disabled={busy} style={{ marginTop: 14 }}>Enregistrer la leçon</button>
      <p className="status" role="status">{status}</p>
    </form>
  );
}
