import { Nav } from "@/components/app/Nav";
import { requireUser } from "@/lib/session";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { profile, isAdmin } = await requireUser();
  return (
    <>
      <Nav name={profile?.full_name ?? ""} isAdmin={isAdmin} />
      <main className="band"><div className="wrap">{children}</div></main>
    </>
  );
}
