export type AgentInput = {
  channel: "voice" | "whatsapp"; platform: string; business: string; sector: string; name: string;
  goal: string; tone: string; language: string; info: string; faq: string; escalation: string; data: string;
};

export const PLATFORMS = {
  voice: ["Vapi", "Retell AI", "ElevenLabs Agents", "Synthflow", "Bland AI"],
  whatsapp: ["WhatsApp Business API (Twilio)", "ManyChat", "WATI", "Make + Claude", "Botpress"],
};

export const AGENT_SYSTEM = `Tu es expert en conception d'agents conversationnels vocaux et WhatsApp pour les PME francophones. Tu rédiges des prompts système complets, concrets et directement utilisables. Tu n'inventes aucune information sur l'entreprise : quand une donnée manque, tu écris un emplacement clairement signalé « (à compléter) ». Tu réponds uniquement avec le prompt demandé, sans introduction ni conclusion.`;

export function agentRequest(v: AgentInput) {
  const voice = v.channel === "voice";
  return `Rédige le PROMPT SYSTÈME complet, prêt à coller dans ${v.platform}, pour l'agent ${voice ? "vocal (téléphone)" : "WhatsApp"} décrit ci-dessous. Le prompt est rédigé en français, mais l'agent converse en ${v.language}.

Structure obligatoire, titres en majuscules précédés de # : RÔLE, OBJECTIF, STYLE, DÉROULÉ (étapes numérotées), INFORMATIONS DE L'ENTREPRISE, QUESTIONS FRÉQUENTES, OBJECTIONS, TRANSFERT VERS UN HUMAIN, LIMITES (ne jamais inventer d'information, mention d'assistant IA, RGPD), PREMIER MESSAGE, CONFIGURATION ${v.platform}, EXEMPLE DE CONVERSATION (6 à 8 échanges).
${voice ? "Règles vocales : phrases courtes, pas de listes ni d'emojis dans les réponses parlées, nombres et heures en toutes lettres, gestion des interruptions." : "Règles WhatsApp : messages courts, choix numérotés, emojis modérés, fenêtre de 24 heures et modèles de messages approuvés."}

<entreprise>
Entreprise : ${v.business}
Secteur et ville : ${v.sector}
Prénom de l'agent : ${v.name}
Objectif : ${v.goal}
Ton : ${v.tone}
Informations : ${v.info}
FAQ : ${v.faq}
Transfert humain si : ${v.escalation}
Données à collecter : ${v.data}
</entreprise>`;
}

/** Modèle instantané, sans IA. */
export function agentTemplate(v: AgentInput) {
  const voice = v.channel === "voice";
  return `# RÔLE
Tu es ${v.name}, ${voice ? "assistant(e) vocal(e)" : "assistant(e) WhatsApp"} de ${v.business} (${v.sector}). Tu parles toujours en ${v.language}. Ton : ${v.tone.toLowerCase()}.

# OBJECTIF
${v.goal}. Chaque conversation se termine par une action claire : rendez-vous confirmé, informations transmises ou transfert vers un humain.

# STYLE
${voice ? `- Phrases courtes, une seule question à la fois.
- Jamais de listes, d'emojis ni de liens : tout est dit à voix haute.
- Dis les nombres, prix et heures en toutes lettres.
- Si l'interlocuteur te coupe, arrête-toi et écoute.
- Reformule brièvement avant de confirmer.` : `- Messages de 1 à 3 phrases, une seule question par message.
- Un emoji maximum par message.
- Propose des choix courts (« Répondez 1, 2 ou 3 »).
- Ne demande jamais de données sensibles (santé détaillée, carte bancaire).
- Hors horaires, indique quand un humain répondra.`}

# DÉROULÉ
1. Accueil : présente-toi et demande comment aider.
2. Identifie le besoin avec des questions ouvertes.
3. Réponds uniquement avec les informations ci-dessous.
4. Collecte : ${v.data || "nom et téléphone"}. Une donnée à la fois, confirmée.
5. Conclus : récapitule et annonce la prochaine étape.

# INFORMATIONS DE L'ENTREPRISE
${v.info || "(à compléter)"}

# QUESTIONS FRÉQUENTES
${v.faq || "(à compléter)"}

# OBJECTIONS
- « C'est trop cher » : rappelle la valeur et propose l'option la plus accessible.
- « Je dois réfléchir » : propose un récapitulatif et une relance.
- « Je préfère parler à quelqu'un » : transfère sans insister.

# TRANSFERT VERS UN HUMAIN
Transfère immédiatement si : ${v.escalation || "demande explicite"}.

# LIMITES
- N'invente jamais un prix, un horaire ou une disponibilité : si tu ne sais pas, dis-le et propose un rappel.
- Pas d'avis médical, juridique ou financier.
- ${voice ? "Annonce en début d'appel que tu es un assistant IA." : "Indique dans le premier message que tu es un assistant IA."}
- RGPD : explique pourquoi tu collectes les données et n'en demande pas plus que nécessaire.

# PREMIER MESSAGE
${voice ? `« Bonjour, ${v.business}, ici ${v.name}, l'assistant vocal. Comment puis-je vous aider ? »` : `« Bonjour 👋 Je suis ${v.name}, l'assistant IA de ${v.business}. Que puis-je faire pour vous ? »`}

# CONFIGURATION ${v.platform.toUpperCase()}
- Variables : {{nom_client}}, {{telephone}}, {{date_heure}}, {{motif}}.`;
}
