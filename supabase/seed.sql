-- Curso de ejemplo (opcional). Ejecútalo después de schema.sql.
with c as (
  insert into public.courses (title, description, required_plan, position, published)
  values ('Créer et vendre des agents IA', 'De zéro à votre premier agent vocal et WhatsApp vendu à une PME.', 'community', 1, true)
  returning id
)
insert into public.lessons (course_id, module, title, kind, minutes, position, body, exercise)
select c.id, x.module, x.title, x.kind, x.minutes, x.position, x.body, x.exercise from c, (values
  ('Module 1 — Les bases', 'Bienvenue : ce que vous allez construire', 'video', 8, 1,
   E'## Objectif\nÀ la fin du programme, vous aurez construit deux agents (vocal et WhatsApp) et préparé une offre pour les vendre.\n\n## Comment suivre le cours\n- Une vidéo par leçon, puis un résumé écrit\n- Un exercice pratique à la fin de chaque module', ''),
  ('Module 1 — Les bases', 'Qu''est-ce qu''un agent IA ?', 'theory', 12, 2,
   E'Un **agent IA** suit un objectif précis avec des instructions (le prompt système), des informations sur l''entreprise et parfois des outils.\n\n## Les trois briques\n- **Le prompt système** : rôle, ton, déroulé, limites\n- **La connaissance** : horaires, prix, FAQ\n- **Les actions** : prendre un rendez-vous, transférer à un humain', ''),
  ('Module 1 — Les bases', 'Exercice : votre premier prompt d''agent', 'practice', 25, 3,
   'Utilisez le **Générateur d''agents** pour créer le prompt d''un commerce de votre quartier.',
   E'Choisissez une entreprise réelle près de chez vous et générez son prompt d''agent vocal. Collez ici :\n- le nom de l''entreprise et l''objectif choisi\n- les deux modifications que vous avez faites au prompt et pourquoi')
) as x(module, title, kind, minutes, position, body, exercise);
