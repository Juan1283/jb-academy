"use client";
import Link from "next/link";
import { useState, useTransition } from "react";
import { saveProgress } from "@/app/app/actions";

export function LessonActions(props: {
  lessonId: string; hasExercise: boolean; initialDone: boolean; initialAnswer: string; nextHref: string | null; nextTitle: string | null;
}) {
  const [done, setDone] = useState(props.initialDone);
  const [answer, setAnswer] = useState(props.initialAnswer);
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();

  const save = (d: boolean, a?: string) => start(async () => {
    const r = await saveProgress(props.lessonId, d, a);
    if (r.error) setMsg("Échec de l'enregistrement : réessayez.");
    else { setDone(d); setMsg(a !== undefined ? "Réponse envoyée à votre formateur." : ""); }
  });

  return (
    <div style={{ marginTop: 18 }}>
      {props.hasExercise && (
        <>
          <label htmlFor="answer">Votre réponse</label>
          <textarea id="answer" value={answer} onChange={(e) => setAnswer(e.target.value)} style={{ minHeight: 140 }} />
          <button className="dark" style={{ marginTop: 10 }} disabled={pending || !answer.trim()} onClick={() => save(true, answer)}>Envoyer ma réponse</button>
        </>
      )}
      <div className="row" style={{ marginTop: 18 }}>
        <button className={done ? "" : "pri"} disabled={pending} onClick={() => save(!done)}>
          {done ? "Terminée ✓ (annuler)" : "Marquer comme terminée"}
        </button>
        {props.nextHref && <Link className="btn" href={props.nextHref}>Leçon suivante : {props.nextTitle}</Link>}
      </div>
      <p className="status" role="status">{msg}</p>
    </div>
  );
}
