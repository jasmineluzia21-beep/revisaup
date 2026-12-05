import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, BookOpen, Target, ShieldCheck } from "lucide-react";
import { Hud } from "@/components/game/Hud";
import { LOCATIONS, topicSlug } from "@/lib/game/content";

export const Route = createFileRoute("/revisao/")({
  head: () => ({
    meta: [
      { title: "Revisão por assunto — Rota do Ciclo Clínico" },
      { name: "description", content: "Páginas de revisão com mecanismos fisiológicos e fisiopatológicos e referências." },
      { property: "og:title", content: "Revisão por assunto — Rota do Ciclo Clínico" },
      { property: "og:description", content: "Revise os mecanismos de cada assunto, com fontes." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: RevisaoIndex,
});

function RevisaoIndex() {
  return (
    <div className="min-h-screen">
      <Hud />
      <main className="mx-auto max-w-5xl space-y-6 px-4 pb-16 pt-5">
        <Link to="/" className="inline-flex items-center gap-1 text-sm text-foreground/75 hover:text-foreground"><ArrowLeft className="size-4" /> Mapa</Link>
        <div>
          <h1 className="font-display text-3xl text-foreground">Revisão por assunto</h1>
          <p className="mt-1 text-foreground/75">Escolha um assunto para ler os mecanismos explicados em detalhe, com referências.</p>
        </div>
        <Link to="/revisao/erros" className="flex items-center gap-3 rounded-2xl bg-accent p-4 text-accent-foreground shadow-pixel hover:opacity-90">
          <Target className="size-6 shrink-0" />
          <span className="min-w-0"><strong className="block font-display">Meus pontos fracos</strong><span className="text-sm">Treine só os assuntos que você mais erra</span></span>
        </Link>
        <Link to="/auditoria" search={{ stage: "1", q: "" }} className="flex items-center gap-3 border-y border-border py-4 text-foreground"><ShieldCheck className="size-6 shrink-0" /><span><strong className="block font-display">Auditoria científica</strong><span className="text-sm text-muted-foreground">Fontes, prioridades e pendências</span></span></Link>
        {LOCATIONS.map((loc) => (
          <section key={loc.id} className="rounded-2xl bg-card p-4 text-card-foreground shadow-pixel">
            <h2 className="font-display text-lg">{loc.name}</h2>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {loc.topics.map((t) => (
                <li key={t}>
                  <Link to="/revisao/$assunto" params={{ assunto: topicSlug(t) }}
                    className="flex items-center gap-2 rounded-lg bg-secondary px-3 py-2 text-sm hover:bg-secondary/70">
                    <BookOpen className="size-4 shrink-0" /><span className="min-w-0">{t}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </main>
    </div>
  );
}
