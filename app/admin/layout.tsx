import Link from "next/link";
import { Nav } from "@/components/app/Nav";
import { requireAdmin } from "@/lib/session";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireAdmin();
  return (
    <>
      <Nav name={profile?.full_name ?? ""} isAdmin />
      <main className="band"><div className="wrap">
        <div className="row" style={{ marginBottom: 18 }}>
          <Link className="btn" href="/admin">Cours</Link>
          <Link className="btn" href="/admin/eleves">Élèves</Link>
        </div>
        {children}
      </div></main>
    </>
  );
}
