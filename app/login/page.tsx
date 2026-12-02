"use client";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { LogoMark } from "@/components/Logo";

function LoginForm() {
  const params = useSearchParams();
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">(params.get("mode") === "signup" ? "signup" : "login");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const raw = params.get("next") ?? "";
  const next = raw.startsWith("/") && !raw.startsWith("//") ? raw : "/app";

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email")), password = String(f.get("password"));
    const supabase = createClient();
    setBusy(true); setMsg("");
    if (mode === "signup") {
      const { error } = await supabase.auth.signUp({
        email, password,
        options: {
          data: { full_name: String(f.get("name") ?? "") },
          emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`,
        },
      });
      setMsg(error ? error.message : "Vérifiez votre boîte mail pour confirmer votre compte.");
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setMsg("E-mail ou mot de passe incorrect.");
      else { router.push(next); router.refresh(); }
    }
    setBusy(false);
  }

  return (
    <main className="band" style={{ maxWidth: 460, margin: "0 auto" }}>
      <a className="logo" href="/" style={{ color: "var(--ink)", marginBottom: 24 }}><LogoMark />JB Academy</a>
      <form className="panel" onSubmit={submit}>
        <h1 style={{ fontSize: 28 }}>{mode === "signup" ? "Créer mon compte" : "Se connecter"}</h1>
        {mode === "signup" && (<><label htmlFor="name">Prénom et nom</label><input id="name" name="name" required autoComplete="name" /></>)}
        <label htmlFor="email">E-mail</label>
        <input id="email" name="email" type="email" required autoComplete="email" />
        <label htmlFor="password">Mot de passe</label>
        <input id="password" name="password" type="password" required minLength={8} autoComplete={mode === "signup" ? "new-password" : "current-password"} />
        <div className="row" style={{ marginTop: 16 }}>
          <button className="dark" disabled={busy} type="submit">{mode === "signup" ? "Créer mon compte" : "Se connecter"}</button>
          <button type="button" onClick={() => { setMode(mode === "signup" ? "login" : "signup"); setMsg(""); }}>
            {mode === "signup" ? "J'ai déjà un compte" : "Créer un compte"}
          </button>
        </div>
        <p className="status" role="status">{msg}</p>
      </form>
    </main>
  );
}

export default function LoginPage() {
  return <Suspense><LoginForm /></Suspense>;
}
