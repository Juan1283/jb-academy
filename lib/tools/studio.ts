export type StudioInput = {
  brand: string; offer: string; audience: string; cta: string; style: string; color: string; sections: string[];
};

export const STUDIO_SYSTEM = `Tu es designer web et copywriter expert en pages de vente francophones. Tu livres un seul fichier HTML complet qui commence par <!DOCTYPE html>, avec le CSS dans une balise <style>, sans aucun JavaScript, sans image externe (formes CSS, dégradés ou SVG inline uniquement) ; les polices Google Fonts sont autorisées. La page est responsive et soignée. Tu n'inventes ni témoignages, ni chiffres, ni logos de clients : si une section d'avis est demandée, tu laisses des emplacements « Ajoutez ici l'avis d'un vrai client ». Tu réponds uniquement avec le code HTML.`;

export function studioCreate(v: StudioInput) {
  return `Crée une landing page en français, persuasive et soignée.
<brief>
Marque ou produit : ${v.brand}
Offre et promesse : ${v.offer}
Public : ${v.audience}
Lien de tous les boutons d'action : ${/^https:\/\//.test(v.cta) ? v.cta : "#contact"}
Style visuel : ${v.style} ; couleur principale ${v.color}
Sections, dans cet ordre : en-tête avec titre fort et bouton, ${v.sections.join(", ")}, appel à l'action final, pied de page.
</brief>`;
}

export function studioEdit(html: string, instruction: string) {
  return `Voici une landing page HTML. Applique cette modification et garde tout le reste identique : « ${instruction} ».

<page>
${html}
</page>`;
}

export function extractHtml(text: string) {
  const fenced = text.match(/```html\s*([\s\S]*?)(```|$)/i);
  const h = fenced ? fenced[1] : text;
  const i = h.search(/<!DOCTYPE html|<html/i);
  return i >= 0 ? h.slice(i).trim() : "";
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const STYLES: Record<string, { font: string; head: string; bg: string; ink: string; r: string }> = {
  net: { font: "Inter", head: "Inter Tight", bg: "#ffffff", ink: "#12201c", r: "14px" },
  audacieux: { font: "Inter", head: "Archivo Black", bg: "#fff8ec", ink: "#141414", r: "4px" },
  elegant: { font: "Lora", head: "Playfair Display", bg: "#fbfaf7", ink: "#1d1b18", r: "2px" },
  tech: { font: "Inter", head: "Space Grotesk", bg: "#0b1220", ink: "#e6edf7", r: "12px" },
};

/** Modèle instantané, sans IA. */
export function studioTemplate(v: StudioInput) {
  const s = STYLES[v.style] ?? STYLES.net;
  const c = /^#[0-9a-f]{6}$/i.test(v.color) ? v.color : "#00463c";
  const cta = /^https:\/\/[^\s"'<>]+$/.test(v.cta) ? v.cta : "#contact";
  const sents = v.offer.split(/(?<=[.!?])\s+/).filter(Boolean);
  const price = (v.offer.match(/\d[\d\s.,]*\s?€(\s?\/\s?mois)?/) ?? ["Sur demande"])[0];
  const sec: Record<string, string> = {
    benefices: `<section><h2>Ce que vous obtenez</h2><div class="cards">${(sents.length ? sents : ["Un accompagnement concret"]).slice(0, 3).map((t, i) => `<div class="card"><b>${["Concret", "Accompagné", "Rentable"][i]}</b><p>${esc(t)}</p></div>`).join("")}</div></section>`,
    programme: `<section><h2>Le programme</h2><ol class="steps">${["Les fondations et les bons outils", "Construire votre premier projet", "Le présenter et le vendre", "Passer à l'échelle"].map((t) => `<li>${t}</li>`).join("")}</ol></section>`,
    prix: `<section class="price"><h2>Tarif</h2><p class="big">${esc(price)}</p><a class="cta" href="${esc(cta)}">Je réserve ma place</a></section>`,
    faq: `<section><h2>Questions fréquentes</h2><details><summary>À qui s'adresse cette offre ?</summary><p>${esc(v.audience)}</p></details><details><summary>Comment se passe l'accompagnement ?</summary><p>Contactez-nous : nous répondons sous 24 h.</p></details></section>`,
    avis: `<section><h2>Ils en parlent</h2><div class="cards"><div class="card"><p>Ajoutez ici l'avis d'un vrai client.</p></div><div class="card"><p>Ajoutez ici l'avis d'un vrai client.</p></div></div></section>`,
  };
  const fonts = [s.font, s.head].map((f) => "family=" + f.replace(/ /g, "+") + ":wght@400;700").join("&");
  return `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(v.brand)}</title><link href="https://fonts.googleapis.com/css2?${fonts}&display=swap" rel="stylesheet"><style>
*{box-sizing:border-box}body{margin:0;font:17px/1.6 '${s.font}',system-ui,sans-serif;background:${s.bg};color:${s.ink}}h1,h2{font-family:'${s.head}',serif;line-height:1.1;margin:0 0 16px}h1{font-size:clamp(34px,6vw,60px)}h2{font-size:clamp(26px,4vw,38px)}
header{background:${c};color:#fff;padding:80px 6vw 90px}header p{font-size:20px;max-width:640px;opacity:.92}.cta{display:inline-block;background:#fff;color:${c};padding:16px 28px;border-radius:${s.r};font-weight:700;text-decoration:none;margin-top:18px}
section{padding:64px 6vw;max-width:1100px;margin:0 auto}.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:18px}.card{border:1px solid ${c}33;border-radius:${s.r};padding:22px}.card b{color:${c};font-size:19px}
.steps{counter-reset:s;list-style:none;padding:0}.steps li{counter-increment:s;padding:16px 0 16px 64px;position:relative;border-bottom:1px solid ${c}22;font-size:19px}.steps li::before{content:counter(s);position:absolute;left:0;top:10px;width:44px;height:44px;border-radius:50%;background:${c};color:#fff;display:grid;place-items:center;font-weight:700}
.price{text-align:center}.price .big{font:700 clamp(40px,7vw,72px) '${s.head}',serif;color:${c};margin:0}.price .cta{background:${c};color:#fff}details{border-bottom:1px solid ${c}22;padding:14px 0}summary{font-weight:700;cursor:pointer}footer{background:${c};color:#fff;text-align:center;padding:48px 6vw}
</style></head><body><header><h1>${esc(v.brand)}</h1><p>${esc(sents[0] ?? v.offer)}</p><p style="font-size:16px">Pour : ${esc(v.audience)}</p><a class="cta" href="${esc(cta)}">Je passe à l'action</a></header>
${v.sections.map((k) => sec[k] ?? "").join("\n")}
<footer id="contact"><h2>Prêt à commencer ?</h2><a class="cta" href="${esc(cta)}">Contactez-nous</a><p style="opacity:.8;font-size:14px;margin-top:28px">© ${new Date().getFullYear()} ${esc(v.brand)}</p></footer></body></html>`;
}

export function lovableBrief(v: StudioInput, html: string) {
  return `Crée une landing page en français pour « ${v.brand} ».
Offre : ${v.offer}
Public : ${v.audience}
Bouton principal vers : ${v.cta}
Style ${v.style}, couleur principale ${v.color}.
Sections : en-tête, ${v.sections.join(", ")}, appel à l'action final, pied de page.
Ajoute un formulaire de contact (nom, e-mail, message) qui enregistre les demandes.${html ? `\n\nPars de ce HTML comme base de design :\n${html}` : ""}`;
}
