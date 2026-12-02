"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

async function me() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Non connecté");
  return { supabase, user };
}

export async function saveProgress(lessonId: string, done: boolean, answer?: string) {
  const { supabase, user } = await me();
  const row: Record<string, unknown> = { user_id: user.id, lesson_id: lessonId, done, updated_at: new Date().toISOString() };
  if (answer !== undefined) row.answer = answer.slice(0, 20000);
  const { error } = await supabase.from("progress").upsert(row);
  if (error) return { error: error.message };
  revalidatePath("/app", "layout");
  return { ok: true };
}

export async function savePrompt(title: string, channel: "voice" | "whatsapp", content: string) {
  const { supabase, user } = await me();
  const { data, error } = await supabase.from("prompts")
    .insert({ user_id: user.id, title: title.slice(0, 120) || "Sans titre", channel, content: content.slice(0, 60000) })
    .select("id, title, channel, content, created_at").single();
  return error ? { error: error.message } : { item: data };
}

export async function deletePrompt(id: string) {
  const { supabase } = await me();
  await supabase.from("prompts").delete().eq("id", id);
  return { ok: true };
}

export async function saveSite(input: { id?: string; title: string; slug: string; html: string; published: boolean }) {
  const { supabase, user } = await me();
  const slug = input.slug.toLowerCase().replace(/[^a-z0-9-]/g, "-").slice(0, 60);
  const row = { user_id: user.id, title: input.title.slice(0, 120) || "Sans titre", slug, html: input.html.slice(0, 400000), published: input.published, updated_at: new Date().toISOString() };
  const q = input.id ? supabase.from("sites").update(row).eq("id", input.id) : supabase.from("sites").insert(row);
  const { data, error } = await q.select("id, title, slug, published, updated_at").single();
  if (error) return { error: error.code === "23505" ? "Cette adresse est déjà prise : choisissez-en une autre." : error.message };
  return { item: data };
}

export async function loadSite(id: string) {
  const { supabase } = await me();
  const { data } = await supabase.from("sites").select("id, title, slug, html, published").eq("id", id).single();
  return data;
}

export async function deleteSite(id: string) {
  const { supabase } = await me();
  await supabase.from("sites").delete().eq("id", id);
  return { ok: true };
}
