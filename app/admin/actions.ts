"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/session";

const str = (f: FormData, k: string, max = 20000) => String(f.get(k) ?? "").slice(0, max);
const num = (f: FormData, k: string) => Number(f.get(k) ?? 0) || 0;

export async function saveCourse(f: FormData) {
  const { supabase } = await requireAdmin();
  const id = str(f, "id", 64);
  const plan = str(f, "required_plan", 20);
  const row = {
    title: str(f, "title", 200), description: str(f, "description", 2000),
    required_plan: ["free", "community", "program"].includes(plan) ? plan : "community",
    position: num(f, "position") || 1, published: f.get("published") === "on",
  };
  const { data, error } = id
    ? await supabase.from("courses").update(row).eq("id", id).select("id").single()
    : await supabase.from("courses").insert(row).select("id").single();
  if (error) throw new Error(error.message);
  revalidatePath("/admin"); revalidatePath("/app");
  redirect(`/admin/cours/${data.id}`);
}

export async function deleteCourse(f: FormData) {
  const { supabase } = await requireAdmin();
  const id = str(f, "id", 64);
  const { data: vids } = await supabase.from("lessons").select("video_path").eq("course_id", id).not("video_path", "is", null);
  const paths = (vids ?? []).map((v) => v.video_path as string);
  if (paths.length) await supabase.storage.from("videos").remove(paths);
  await supabase.from("courses").delete().eq("id", id);
  revalidatePath("/admin");
  redirect("/admin");
}

export async function saveLesson(input: {
  id?: string; course_id: string; module: string; title: string; kind: string; minutes: number; position: number;
  video_path: string | null; video_url: string | null; body: string; exercise: string;
}) {
  const { supabase } = await requireAdmin();
  const row = {
    course_id: input.course_id, module: input.module.slice(0, 200), title: input.title.slice(0, 200),
    kind: ["video", "theory", "practice"].includes(input.kind) ? input.kind : "video",
    minutes: Math.max(0, Math.round(input.minutes || 0)), position: Math.round(input.position || 1),
    video_path: input.video_path || null,
    video_url: input.video_url && /^https:\/\//.test(input.video_url) ? input.video_url.slice(0, 1000) : null,
    body: input.body.slice(0, 60000), exercise: input.exercise.slice(0, 20000),
  };
  if (input.id) {
    const { data: old } = await supabase.from("lessons").select("video_path").eq("id", input.id).single();
    if (old?.video_path && old.video_path !== row.video_path) await supabase.storage.from("videos").remove([old.video_path]);
  }
  const { error } = input.id
    ? await supabase.from("lessons").update(row).eq("id", input.id)
    : await supabase.from("lessons").insert(row);
  if (error) return { error: error.message };
  revalidatePath(`/admin/cours/${input.course_id}`);
  return { ok: true };
}

export async function deleteLesson(f: FormData) {
  const { supabase } = await requireAdmin();
  const id = str(f, "id", 64);
  const { data } = await supabase.from("lessons").select("course_id, video_path").eq("id", id).single();
  if (data?.video_path) await supabase.storage.from("videos").remove([data.video_path]);
  await supabase.from("lessons").delete().eq("id", id);
  revalidatePath(`/admin/cours/${data?.course_id}`);
}
