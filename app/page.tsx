import Link from "next/link";
import { LogoMark } from "@/components/Logo";

const MODULES = [
  ["Semaine 1", "Les bases des agents IA et des bons outils"],
  ["Semaine 2", "Votre premier agent vocal, de A à Z"],
  ["Semaine 3", "Agent WhatsApp : connexion, scénarios, transfert humain"],
  ["Semaine 4", "Landing page et offre avec JB Studio"],
  ["Semaine 5", "Trouver et convaincre vos premiers clients PME"],
  ["Semaine 6", "Livrer, facturer, faire évoluer"],
];

export default function Home() {
  return (
    <>
      <header className="hero band">
        <div className="wrap">
          <div className="row" style={{ justifyContent: "space-between" }}>
            <span className="logo"><LogoMark />JB Academy</span>
            <Link className="btn" href="/login">Se connecter</Link>
          </div>
          <div style={{ maxWidth: 760, marginTop: "clamp(32px,6vw,80px)" }}>
            <h1>Créez et vendez des agents IA vocaux et WhatsApp</h1>
            <p style={{ fontSize: 19 }}>
              Des cours en vidéo, des exercices concrets et les outils pour livrer vos premiers projets :
              générateur d'agents et créateur de landing pages inclus.
            </p>
            <div className="row" style={{ marginTop: 18 }}>
              <a className="btn pri" href="#tarifs">Voir les formules</a>
              <Link className="btn" href="/login?mode=signup">Créer mon compte gratuit</Link>
            </div>
          </div>
        </div>
      </header>

      <section className="band">
        <div className="wrap">
          <h2>Ce que vous trouvez dans votre espace</h2>
          <div className="cards" style={{ marginTop: 16 }}>
            <div className="panel"><h3>Cours en vidéo</h3><p>Leçons courtes, théorie écrite et exercices corrigés, à votre rythme.</p></div>
            <div className="panel"><h3>Générateur d'agents</h3><p>Le prompt complet d'un agent vocal ou WhatsApp en une minute, prêt pour Vapi, Retell, ManyChat ou Twilio.</p></div>
            <div className="panel"><h3>JB Studio</h3><p>Décrivez votre offre et obtenez une landing page publiée en ligne, que vous affinez en une phrase.</p></div>
          </div>
        </div>
      </section>

      <section className="band" style={{ background: "var(--panel)" }}>
        <div className="wrap">
          <h2>Le programme en 6 semaines</h2>
          <ol className="list" style={{ marginTop: 10 }}>
            {MODULES.map(([w, t]) => (
              <li key={w}><span><strong>{w}</strong> · {t}</span></li>
            ))}
          </ol>
        </div>
      </section>

      <section className="band" id="tarifs">
        <div className="wrap">
          <h2>Formules</h2>
          <div className="cards" style={{ marginTop: 16 }}>
            <form className="price" action="/api/stripe/checkout" method="post">
              <input type="hidden" name="plan" value="community" />
              <h3>Communauté</h3>
              <p className="big">39 €<span className="mute"> / mois</span></p>
              <p>Tous les cours de la communauté, les outils IA et les nouveautés chaque mois. Sans engagement.</p>
              <button className="dark" type="submit">S'abonner</button>
            </form>
            <form className="price hl" action="/api/stripe/checkout" method="post">
              <input type="hidden" name="plan" value="program" />
              <h3>Programme 6 semaines</h3>
              <p className="big">997 €</p>
              <p>Le programme complet en petit groupe, avec séances en direct. Inclut l'accès à la communauté.</p>
              <button className="pri" type="submit">Je réserve ma place</button>
            </form>
          </div>
        </div>
      </section>

      <footer className="band mute" style={{ borderTop: "1px solid var(--rule)" }}>
        <div className="wrap">© {new Date().getFullYear()} JB Academy</div>
      </footer>
    </>
  );
}
