import { useEffect, useState } from "react";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, BookMarked, Loader2, RefreshCw } from "lucide-react";
import { Hud } from "@/components/game/Hud";
import { Button } from "@/components/ui/button";
import { topicBySlug } from "@/lib/game/content";
import { ScientificSources } from "@/components/game/ScientificSources";
import { itemAvailable } from "@/lib/science/audit.functions";
import { generateReview, type ReviewPage } from "@/lib/tutor.functions";

export const Route = createFileRoute("/revisao/$assunto")({
  loader: ({ params }) => {
    const found = topicBySlug(params.assunto);
    if (!found) throw notFound();
    return { topic: found.topic, locationId: found.location.id, locationName: found.location.name };
  },
  head: ({ loaderData }) => {
    const title = loaderData ? `${loaderData.topic}: revisão dos mecanismos — Rota do Ciclo Clínico` : "Revisão — Rota do Ciclo Clínico";
    const desc = loaderData ? `Fisiologia, fisiopatologia e farmacologia de ${loaderData.topic}, com referências.` : "Página de revisão.";
    return {
      meta: [
        { title }, { name: "description", content: desc },
        { property: "og:title", content: title }, { property: "og:description", content: desc },
        { property: "og:type", content: "article" }, { name: "twitter:card", content: "summary_large_image" },
        ...(loaderData ? [] : [{ name: "robots", content: "noindex" }]),
      ],
    };
  },
  notFoundComponent: () => (
    <div className="p-8 text-center">Assunto não encontrado. <Link to="/revisao" className="underline">Ver assuntos</Link></div>
  ),
  errorComponent: () => <div className="p-8 text-center">Não foi possível abrir esta revisão.</div>,
  component: Revisao,
});

const CACHE = "rota-revisao-documental-v1:";

function Revisao() {
  const { topic, locationName } = Route.useLoaderData();
  const { assunto } = Route.useParams();
  const gen = useServerFn(generateReview);
  const available = useServerFn(itemAvailable);
  const [page, setPage] = useState<ReviewPage | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function load(force: boolean) {
    setError("");
    if (!force) {
      const cached = localStorage.getItem(CACHE + assunto);
      if (cached) { try { const saved = JSON.parse(cached) as ReviewPage; if (saved.validation && await available({ data: { id: saved.validation.id } })) { setPage(saved); return; } localStorage.removeItem(CACHE + assunto); } catch { localStorage.removeItem(CACHE + assunto); } }
    }
    setLoading(true);
    setPage(null);
    try {
      const res = await gen({ data: { topic } });
      if ("page" in res) { setPage(res.page); localStorage.setItem(CACHE + assunto, JSON.stringify(res.page)); }
      else setError(res.error);
    } catch {
      setError("O professor não conseguiu preparar a revisão. Tente novamente.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(false); }, [assunto]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="min-h-screen">
      <Hud />
      <main className="mx-auto max-w-3xl space-y-5 px-4 pb-16 pt-5">
        <Link to="/revisao" className="inline-flex items-center gap-1 text-sm text-foreground/75 hover:text-foreground"><ArrowLeft className="size-4" /> Assuntos</Link>
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-wide text-foreground/60">{locationName}</p>
            <h1 className="font-display text-3xl text-foreground">{topic}</h1>
          </div>
          {page && (
            <Button variant="secondary" size="sm" onClick={() => void load(true)}><RefreshCw className="size-4" /> Nova versão</Button>
          )}
        </div>

        {loading && (
          <div className="flex items-center gap-3 rounded-2xl bg-card p-6 text-card-foreground shadow-pixel">
            <Loader2 className="size-5 animate-spin" /> O professor está escrevendo sua página de revisão…
          </div>
        )}
        {error && (
          <div className="space-y-3 rounded-2xl bg-card p-6 text-card-foreground shadow-pixel">
            <p>{error}</p>
            <Link to="/auditoria" search={{ stage: "2", q: topic }} className="block text-sm underline">Ver pendências deste assunto</Link>
            <Button onClick={() => void load(true)}>Tentar novamente</Button>
          </div>
        )}
        {page && (
          <article className="space-y-4">
            <ScientificSources sources={page.sources} {...(page.validation ? { validation: page.validation } : {})} onReported={() => { setPage(null); setError("Revisão suspensa para nova conferência."); localStorage.removeItem(CACHE + assunto); }} />
            <p className="rounded-2xl bg-primary/10 p-4 text-foreground">{page.summary}</p>
            {page.sections.map((s) => (
              <section key={s.heading} className="rounded-2xl bg-card p-5 text-card-foreground shadow-pixel">
                <h2 className="font-display text-xl">{s.heading}</h2>
                <div className="mt-2 space-y-3 leading-relaxed">
                  {s.body.split("\n").filter(Boolean).map((p, i) => <p key={i}>{p}</p>)}
                </div>
              </section>
            ))}
            <section className="rounded-2xl bg-xp/30 p-5 text-foreground">
              <h2 className="font-display text-xl">Para memorizar</h2>
              <ul className="mt-2 list-disc space-y-1 pl-5">{page.memorize.map((m) => <li key={m}>{m}</li>)}</ul>
            </section>
            <section className="rounded-2xl bg-card p-5 text-card-foreground shadow-pixel">
              <h2 className="flex items-center gap-2 font-display text-xl"><BookMarked className="size-5" /> Referências</h2>
              <ul className="mt-2 space-y-1 text-sm">
                {page.sources.map((s) => <li key={s.name}>{s.name} <span className="text-card-foreground/60">({s.updated})</span></li>)}
              </ul>
              <p className="mt-3 text-xs text-card-foreground/60">Texto gerado pelo professor de IA a partir dessas fontes; confira sempre a versão vigente do protocolo.</p>
            </section>
          </article>
        )}
      </main>
    </div>
  );
}
