import Link from "next/link";
import { notFound } from "next/navigation";
import { Markdown } from "@/components/Markdown";
import { LessonActions } from "@/components/app/LessonActions";
import { PLAN_LABEL, PLAN_LEVEL, requireUser, type Plan } from "@/lib/session";
import { embedUrl } from "@/lib/text";

type Lesson = {
  id: string; module: string; title: string; kind: "video" | "theory" | "practice"; minutes: number;
  video_path: string | null; video_url: string | null; body: string; exercise: string;
};
const KIND = { video: "Vidéo", theory: "Théorie", practice: "Pratique" };

export default async function CoursePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ l?: string }> }) {
  const { id } = await params;
  const { l } = await searchParams;
  const { supabase, user, level } = await requireUser();
  const { data: course } = await supabase.from("courses").select("id, title, description, required_plan").eq("id", id).single<{ id: string; title: string; description: string; required_plan: Plan }>();
  if (!course) notFound();

  if (PLAN_LEVEL[course.required_plan] > level) {
    return (
      <div style={{ maxWidth: 640 }}>
        <span className="tag lock">Verrouillé</span>
        <h1 style={{ marginTop: 10 }}>{course.title}</h1>
        <p>{course.description}</p>
        <p>Ce cours fait partie de la formule <strong>{PLAN_LABEL[course.required_plan]}</strong>.</p>
        <form action="/api/stripe/checkout" method="post" className="row">
          <input type="hidden" name="plan" value={course.required_plan === "program" ? "program" : "community"} />
          <button className="pri" type="submit">Débloquer ce cours</button>
          <Link className="btn" href="/app">Retour aux cours</Link>
        </form>
      </div>
    );
  }

  const [{ data: lessons }, { data: progress }] = await Promise.all([
    supabase.from("lessons").select("id, module, title, kind, minutes, video_path, video_url, body, exercise").eq("course_id", id).order("position").returns<Lesson[]>(),
    supabase.from("progress").select("lesson_id, done, answer").eq("user_id", user.id),
  ]);
  const ls = lessons ?? [];
  const prog = new Map((progress ?? []).map((p) => [p.lesson_id, p]));
  const cur = ls.find((x) => x.id === l) ?? ls[0];
  const idx = cur ? ls.indexOf(cur) : -1;
  const next = idx >= 0 ? ls[idx + 1] : undefined;

  let videoSrc: string | null = null;
  if (cur?.video_path) {
    const { data } = await supabase.storage.from("videos").createSignedUrl(cur.video_path, 3 * 3600);
    videoSrc = data?.signedUrl ?? null;
  }
  const embed = embedUrl(cur?.video_url);

  let lastModule: string | null = null;
  return (
    <div className="grid2">
      <aside>
        <Link href="/app" className="mute">← Tous les cours</Link>
        <h2 style={{ marginTop: 8 }}>{course.title}</h2>
        {ls.map((x, i) => {
          const head = x.module !== lastModule ? <div className="mod">{x.module || "Module"}</div> : null;
          lastModule = x.module;
          const isDone = prog.get(x.id)?.done;
          return (
            <div key={x.id}>
              {head}
              <Link href={`/app/cours/${id}?l=${x.id}`} className={`les${x.id === cur?.id ? " on" : ""}${isDone ? " done" : ""}`} aria-current={x.id === cur?.id ? "true" : undefined}>
                <span className="k">{isDone ? "✓" : i + 1}</span><span className="t">{x.title}</span><span className="m">{KIND[x.kind]} · {x.minutes} min</span>
              </Link>
            </div>
          );
        })}
        {!ls.length && <p className="mute">Ce cours n'a pas encore de leçons.</p>}
      </aside>

      {cur ? (
        <article>
          {cur.kind === "video" && (
            <div className="player">
              {videoSrc ? <video controls preload="metadata" src={videoSrc} controlsList="nodownload" />
                : embed ? <iframe src={embed} title={cur.title} allow="autoplay; fullscreen; picture-in-picture" allowFullScreen />
                : cur.video_url && /^https:\/\//.test(cur.video_url) ? <a className="btn pri" href={cur.video_url} target="_blank" rel="noopener noreferrer">Regarder la vidéo</a>
                : <span>Vidéo bientôt disponible</span>}
            </div>
          )}
          <div style={{ marginTop: 18 }}>
            <span className="tag">{KIND[cur.kind]} · {cur.minutes} min</span>
            <h1 style={{ marginTop: 10 }}>{cur.title}</h1>
            <p className="mute">{cur.module}</p>
          </div>
          <Markdown source={cur.body} />
          {cur.exercise && (
            <div className="ex">
              <h3>Exercice pratique</h3>
              <Markdown source={cur.exercise} />
            </div>
          )}
          <LessonActions
            key={cur.id}
            lessonId={cur.id}
            hasExercise={!!cur.exercise}
            initialDone={!!prog.get(cur.id)?.done}
            initialAnswer={prog.get(cur.id)?.answer ?? ""}
            nextHref={next ? `/app/cours/${id}?l=${next.id}` : null}
            nextTitle={next?.title ?? null}
          />
        </article>
      ) : <div className="empty">Les leçons arrivent bientôt.</div>}
    </div>
  );
}
