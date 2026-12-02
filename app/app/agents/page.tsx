import { AgentGenerator } from "@/components/app/AgentGenerator";
import { requireUser } from "@/lib/session";

export default async function AgentsPage() {
  const { supabase, user } = await requireUser();
  const { data } = await supabase.from("prompts").select("id, title, channel, content, created_at").eq("user_id", user.id).order("created_at", { ascending: false }).limit(50);
  return <AgentGenerator initial={data ?? []} />;
}
