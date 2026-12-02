import { Studio } from "@/components/app/Studio";
import { requireUser } from "@/lib/session";
import { siteUrl } from "@/lib/stripe";

export default async function StudioPage() {
  const { supabase, user } = await requireUser();
  const { data } = await supabase.from("sites").select("id, title, slug, published, updated_at").eq("user_id", user.id).order("updated_at", { ascending: false }).limit(50);
  return <Studio initial={data ?? []} baseUrl={siteUrl()} />;
}
