"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { LogoMark } from "@/components/Logo";

const TABS = [
  ["/app", "Mes cours"],
  ["/app/agents", "Générateur d'agents"],
  ["/app/studio", "JB Studio"],
  ["/app/compte", "Mon compte"],
];

export function Nav({ name, isAdmin }: { name: string; isAdmin: boolean }) {
  const path = usePathname();
  const router = useRouter();
  const tabs = isAdmin ? [...TABS, ["/admin", "Gestion"]] : TABS;
  const active = (href: string) => (href === "/app" ? path === "/app" || path.startsWith("/app/cours") : path.startsWith(href));
  return (
    <header className="topbar">
      <div className="wrap">
        <div className="row">
          <Link className="logo" href="/app"><LogoMark />JB Academy</Link>
          <span className="who row">
            {name || "Élève"}{isAdmin ? " · administrateur" : ""}
            <button onClick={async () => { await createClient().auth.signOut(); router.push("/"); router.refresh(); }}>Déconnexion</button>
          </span>
        </div>
        <nav className="tabs" aria-label="Sections">
          {tabs.map(([href, label]) => (
            <Link key={href} href={href} className={active(href) ? "on" : ""} aria-current={active(href) ? "page" : undefined}>{label}</Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
