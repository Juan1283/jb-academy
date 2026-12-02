"use client";
import { useState } from "react";
import { deleteSite, loadSite, saveSite } from "@/app/app/actions";
import { extractHtml, lovableBrief, studioTemplate, type StudioInput } from "@/lib/tools/studio";
import { slugify } from "@/lib/text";
import { copyText, readStream } from "./stream";

type Site = { id: string; title: string; slug: string; published: boolean; updated_at: string };
const SECTIONS = [["benefices", "Bénéfices"], ["programme", "Programme"], ["prix", "Prix"], ["faq", "FAQ"], ["avis", "Avis clients (à remplir)"]];

export function Studio({ initial, baseUrl }: { initial: Site[]; baseUrl: string }) {
  const [v, setV] = useState<StudioInput>({
    brand: "Programme Agents IA — 6 semaines",
    offer: "Apprenez à créer et vendre des agents vocaux et WhatsApp pour les PME, en 6 semaines, en petit groupe, avec des séances en direct chaque semaine. Prix : 997 €.",
    audience: "Indépendants et freelances francophones qui veulent vendre des services IA",
    cta: "https://wa.me/33600000000", style: "net", color: "#00463c", sections: ["benefices", "programme", "prix", "faq"],
  });
  const [html, setHtml] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [instruction, setInstruction] = useState("");
  const [sites, setSites] = useState(initial);
  const [cur, setCur] = useState<{ id?: string; slug: string; published: boolean }>({ slug: "", published: false });
  const set = (k: keyof StudioInput) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setV({ ...v, [k]: e.target.value });

  async function ask(body: unknown) {
    setBusy(true); setStatus("Création de la page… (environ une minute)");
    try {
      const text = await readStream("/api/ai/studio", body, (t) => setStatus(`Création de la page… ${Math.round(t.length / 1024)} Ko reçus`));
      const h = extractHtml(text);
      if (!h) throw new Error("La réponse ne contenait pas de page.");
      setHtml(h); setStatus("Page générée. Affinez-la avec une phrase, puis enregistrez-la.");
    } catch (err) {
      if (!html) setHtml(studioTemplate(v));
      setStatus(`${(err as Error).message} ${html ? "La page précédente est conservée." : "Modèle instantané utilisé."}`);
    } finally { setBusy(false); }
  }

  async function save(published: boolean) {
    if (!html) return;
    const slug = cur.slug || slugify(v.brand);
    const r = await saveSite({ id: cur.id, title: v.brand, slug, html, published });
    if (r.error || !r.item) { setStatus(r.error ?? "Échec"); return; }
    const item = r.item as Site;
    setCur({ id: item.id, slug: item.slug, published: item.published });
    setSites([item, ...sites.filter((s) => s.id !== item.id)]);
    setStatus(published ? `Page en ligne : ${baseUrl}/p/${item.slug}` : "Brouillon enregistré.");
  }

  return (
    <div className="grid2">
      <form className="panel" onSubmit={(e) => { e.preventDefault(); ask({ mode: "create", input: v }); }}>
        <h2>JB Studio</h2>
        <p className="mute">Décrivez l'offre, générez, affinez en une phrase, puis publiez.</p>
        <label htmlFor="brand">Marque ou produit</label><input id="brand" value={v.brand} onChange={set("brand")} required />
        <label htmlFor="offer">Offre et promesse</label><textarea id="offer" value={v.offer} onChange={set("offer")} />
        <label htmlFor="aud">Public visé</label><input id="aud" value={v.audience} onChange={set("audience")} />
        <label htmlFor="cta">Lien du bouton d'action (https://)</label><input id="cta" value={v.cta} onChange={set("cta")} inputMode="url" />
        <div className="f2">
          <div><label htmlFor="sty">Style</label>
            <select id="sty" value={v.style} onChange={set("style")}><option value="net">Net</option><option value="audacieux">Audacieux</option><option value="elegant">Élégant</option><option value="tech">Tech</option></select></div>
          <div><label htmlFor="col">Couleur principale</label><input id="col" type="color" value={v.color} onChange={set("color")} style={{ padding: 4 }} /></div>
        </div>
        <fieldset style={{ border: 0, padding: 0, margin: "12px 0 0" }}>
          <legend style={{ fontWeight: 600, fontSize: 14 }}>Sections</legend>
          {SECTIONS.map(([k, label]) => (
            <label key={k} style={{ fontWeight: 500, display: "flex", gap: 8, alignItems: "center", margin: "6px 0" }}>
              <input type="checkbox" style={{ width: 20, minHeight: 20 }} checked={v.sections.includes(k)}
                onChange={(e) => setV({ ...v, sections: e.target.checked ? [...v.sections, k] : v.sections.filter((x) => x !== k) })} />{label}
            </label>
          ))}
        </fieldset>
        <div className="row" style={{ marginTop: 16 }}>
          <button className="pri" type="submit" disabled={busy}>Générer avec l'IA</button>
          <button type="button" onClick={() => { setHtml(studioTemplate(v)); setStatus("Modèle instantané généré."); }}>Modèle instantané</button>
        </div>
      </form>

      <div>
        <div className="row" style={{ justifyContent: "space-between", marginBottom: 10 }}>
          <div className="row">
            <button type="button" className={mobile ? "" : "dark"} onClick={() => setMobile(false)}>Ordinateur</button>
            <button type="button" className={mobile ? "dark" : ""} onClick={() => setMobile(true)}>Mobile</button>
          </div>
          <button type="button" onClick={async () => setStatus(html && (await copyText(html)) ? "HTML copié." : "Rien à copier.")}>Copier le HTML</button>
        </div>
        <div className="frame" style={{ maxWidth: mobile ? 390 : "100%" }}>
          {/* sandbox vide : aucun script de la page générée ne s'exécute */}
          <iframe sandbox="" srcDoc={html || "<p style='font:16px sans-serif;padding:24px;color:#555'>L'aperçu apparaîtra ici.</p>"} title="Aperçu de la landing page" />
        </div>
        <form className="row" style={{ marginTop: 12 }} onSubmit={(e) => { e.preventDefault(); if (html && instruction.trim()) ask({ mode: "edit", html, instruction }); }}>
          <input value={instruction} onChange={(e) => setInstruction(e.target.value)} placeholder="Ex. : ajoute une garantie 14 jours et rends le titre plus percutant" style={{ flex: "1 1 260px" }} />
          <button type="submit" disabled={busy || !html}>Modifier avec l'IA</button>
        </form>
        <p className="status" role="status">{status}</p>

        <div className="panel" style={{ marginTop: 16 }}>
          <h3>Publier</h3>
          <label htmlFor="slug">Adresse de la page</label>
          <div className="row"><span className="mute">{baseUrl}/p/</span><input id="slug" style={{ flex: "1 1 160px" }} value={cur.slug} placeholder={slugify(v.brand)} onChange={(e) => setCur({ ...cur, slug: slugify(e.target.value) })} /></div>
          <div className="row" style={{ marginTop: 12 }}>
            <button className="dark" disabled={!html} onClick={() => save(true)}>Publier en ligne</button>
            <button disabled={!html} onClick={() => save(false)}>Enregistrer en brouillon</button>
            {cur.published && cur.slug && <a className="btn" href={`/p/${cur.slug}`} target="_blank" rel="noopener">Voir la page</a>}
          </div>
          <p className="mute" style={{ marginTop: 12 }}>Vous préférez Lovable ou Base44 ? Copiez le brief et collez-le là-bas.</p>
          <div className="row">
            <button onClick={async () => setStatus((await copyText(lovableBrief(v, html))) ? "Brief copié." : "Copie refusée.")}>Copier le brief</button>
            <a className="btn" href="https://lovable.dev" target="_blank" rel="noopener noreferrer">Ouvrir Lovable</a>
            <a className="btn" href="https://base44.com" target="_blank" rel="noopener noreferrer">Ouvrir Base44</a>
          </div>
        </div>

        <div className="panel" style={{ marginTop: 16 }}>
          <h3>Mes pages</h3>
          <ul className="list">
            {sites.map((s) => (
              <li key={s.id}>
                <span>{s.title} <span className="mute">· /p/{s.slug} · {s.published ? "en ligne" : "brouillon"}</span></span>
                <span className="row">
                  <button onClick={async () => { const d = await loadSite(s.id); if (d) { setHtml(d.html); setCur({ id: d.id, slug: d.slug, published: d.published }); setV({ ...v, brand: d.title }); } }}>Ouvrir</button>
                  <button onClick={async () => { await deleteSite(s.id); setSites(sites.filter((x) => x.id !== s.id)); if (cur.id === s.id) setCur({ slug: "", published: false }); }}>Supprimer</button>
                </span>
              </li>
            ))}
            {!sites.length && <li className="mute">Aucune page enregistrée.</li>}
          </ul>
        </div>
      </div>
    </div>
  );
}
