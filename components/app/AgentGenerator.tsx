"use client";
import { useRef, useState } from "react";
import { deletePrompt, savePrompt } from "@/app/app/actions";
import { PLATFORMS, agentTemplate, type AgentInput } from "@/lib/tools/agent";
import { copyText, readStream } from "./stream";

type Saved = { id: string; title: string; channel: string; content: string; created_at: string };

const DEFAULTS: AgentInput = {
  channel: "voice", platform: PLATFORMS.voice[0], business: "Clinique dentaire Lumière", sector: "Cabinet dentaire à Lyon",
  name: "Camille", goal: "Prendre des rendez-vous", tone: "Chaleureux et professionnel", language: "français",
  info: "Ouvert du lundi au vendredi, 9h–19h, samedi 9h–13h. 12 rue Victor Hugo, Lyon 2e. Consultation : 30 €.",
  faq: "Acceptez-vous la carte Vitale ? Oui, tiers payant pour la part Sécurité sociale.",
  escalation: "Douleur forte, plainte, question médicale précise ou demande explicite",
  data: "Nom, téléphone, motif, créneau souhaité",
};

export function AgentGenerator({ initial }: { initial: Saved[] }) {
  const [v, setV] = useState<AgentInput>(DEFAULTS);
  const [out, setOut] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(initial);
  const abort = useRef<AbortController | null>(null);
  const set = (k: keyof AgentInput) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setV({ ...v, [k]: e.target.value });

  async function generate(e: React.FormEvent) {
    e.preventDefault();
    abort.current?.abort();
    abort.current = new AbortController();
    setBusy(true); setStatus("Rédaction en cours…"); setOut("");
    try {
      await readStream("/api/ai/agent", v, setOut, abort.current.signal);
      setStatus("Prompt généré. Relisez-le avant de le publier.");
    } catch (err) {
      setOut(agentTemplate(v));
      setStatus(`${(err as Error).message} Modèle instantané utilisé.`);
    } finally { setBusy(false); }
  }

  async function save() {
    if (!out) return;
    const r = await savePrompt(`${v.business} · ${v.channel === "voice" ? "Vocal" : "WhatsApp"}`, v.channel, out);
    if (r.item) { setSaved([r.item as Saved, ...saved]); setStatus("Prompt enregistré."); } else setStatus(r.error ?? "Échec");
  }

  return (
    <div className="grid2">
      <form className="panel" onSubmit={generate}>
        <h2>Générateur d'agents</h2>
        <p className="mute">Décrivez l'entreprise : vous obtenez le prompt système prêt à coller dans votre outil.</p>
        <label htmlFor="ch">Canal</label>
        <select id="ch" value={v.channel} onChange={(e) => { const ch = e.target.value as AgentInput["channel"]; setV({ ...v, channel: ch, platform: PLATFORMS[ch][0] }); }}>
          <option value="voice">Agent vocal</option><option value="whatsapp">Agent WhatsApp</option>
        </select>
        <label htmlFor="pf">Plateforme</label>
        <select id="pf" value={v.platform} onChange={set("platform")}>{PLATFORMS[v.channel].map((p) => <option key={p}>{p}</option>)}</select>
        <label htmlFor="biz">Nom de l'entreprise</label><input id="biz" value={v.business} onChange={set("business")} required />
        <label htmlFor="sec">Secteur et ville</label><input id="sec" value={v.sector} onChange={set("sector")} />
        <div className="f2">
          <div><label htmlFor="nm">Prénom de l'agent</label><input id="nm" value={v.name} onChange={set("name")} /></div>
          <div><label htmlFor="lg">Langue des conversations</label>
            <select id="lg" value={v.language} onChange={set("language")}><option>français</option><option>espagnol</option><option>anglais</option></select></div>
        </div>
        <label htmlFor="goal">Objectif principal</label>
        <select id="goal" value={v.goal} onChange={set("goal")}>
          {["Prendre des rendez-vous", "Qualifier des prospects", "Service client et questions fréquentes", "Vendre une offre ou un produit", "Relancer des clients"].map((g) => <option key={g}>{g}</option>)}
        </select>
        <label htmlFor="tone">Ton</label>
        <select id="tone" value={v.tone} onChange={set("tone")}>
          {["Chaleureux et professionnel", "Dynamique et enthousiaste", "Formel et rassurant", "Décontracté et proche"].map((g) => <option key={g}>{g}</option>)}
        </select>
        <label htmlFor="info">Informations clés (horaires, adresse, prix, services)</label><textarea id="info" value={v.info} onChange={set("info")} />
        <label htmlFor="faq">Questions fréquentes</label><textarea id="faq" value={v.faq} onChange={set("faq")} />
        <label htmlFor="esc">Quand passer la main à un humain</label><input id="esc" value={v.escalation} onChange={set("escalation")} />
        <label htmlFor="data">Données à collecter</label><input id="data" value={v.data} onChange={set("data")} />
        <div className="row" style={{ marginTop: 16 }}>
          <button className="pri" type="submit" disabled={busy}>Générer avec l'IA</button>
          <button type="button" onClick={() => { setOut(agentTemplate(v)); setStatus("Modèle instantané généré."); }}>Modèle instantané</button>
        </div>
      </form>
      <div>
        <div className="row" style={{ justifyContent: "space-between", marginBottom: 10 }}>
          <h3 style={{ margin: 0 }}>Prompt de l'agent</h3>
          <div className="row">
            <button type="button" onClick={async () => setStatus((await copyText(out)) ? "Copié." : "Copie refusée : sélectionnez le texte.")}>Copier</button>
            <button type="button" className="dark" onClick={save} disabled={!out || busy}>Enregistrer</button>
          </div>
        </div>
        <div className="out" tabIndex={0}>{out || "Remplissez le formulaire puis cliquez sur « Générer avec l'IA »."}</div>
        <p className="status" role="status">{status}</p>
        <div className="panel" style={{ marginTop: 16 }}>
          <h3>Mes prompts</h3>
          <ul className="list">
            {saved.map((s) => (
              <li key={s.id}>
                <span>{s.title} <span className="mute">· {new Date(s.created_at).toLocaleDateString("fr-FR")}</span></span>
                <span className="row">
                  <button onClick={() => setOut(s.content)}>Ouvrir</button>
                  <button onClick={async () => { await deletePrompt(s.id); setSaved(saved.filter((x) => x.id !== s.id)); }}>Supprimer</button>
                </span>
              </li>
            ))}
            {!saved.length && <li className="mute">Aucun prompt enregistré.</li>}
          </ul>
        </div>
      </div>
    </div>
  );
}
