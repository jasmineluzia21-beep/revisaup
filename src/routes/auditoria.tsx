import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import {
  queryOptions,
  useSuspenseQuery,
  useMutation,
  useQueryClient,
  useQuery,
} from "@tanstack/react-query";
import { ArrowLeft, ShieldCheck, Loader2, ExternalLink, RefreshCw } from "lucide-react";
import { Hud } from "@/components/game/Hud";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useGame } from "@/lib/game/store";
import { AUDIT_TOPICS, STATUS_LABELS, type ScienceStatus } from "@/lib/science/rules";
import {
  getScienceAudit,
  conferSource,
  reviewQueue,
  pendingScienceItems,
} from "@/lib/science/audit.functions";
const auditOptions = queryOptions({
  queryKey: ["science-audit"],
  queryFn: () => getScienceAudit(),
});
export const Route = createFileRoute("/auditoria")({
  validateSearch: (s) => ({
    stage: typeof s["stage"] === "string" ? s["stage"] : "1",
    q: typeof s["q"] === "string" ? s["q"] : "",
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(auditOptions),
  head: () => ({
    meta: [
      { title: "Auditoria científica — Rota do Ciclo Clínico" },
      {
        name: "description",
        content:
          "Inventário de fontes, validação por prioridade e acompanhamento das referências médicas.",
      },
      { property: "og:title", content: "Auditoria científica — Rota do Ciclo Clínico" },
      {
        property: "og:description",
        content: "Referências rastreáveis e pendências de validação por assunto.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  errorComponent: () => (
    <main className="p-8">
      Não foi possível carregar a auditoria.{" "}
      <Link to="/revisao" className="underline">
        Voltar à revisão
      </Link>
    </main>
  ),
  notFoundComponent: () => <main className="p-8">Auditoria não encontrada.</main>,
  component: Audit,
});
function Audit() {
  const { data: sources } = useSuspenseQuery(auditOptions);
  const { user } = useGame();
  const [reviewer, setReviewer] = useState(false);
  const { stage, q } = Route.useSearch();
  const navigate = Route.useNavigate();
  const client = useQueryClient();
  const check = useServerFn(conferSource);
  const queue = useServerFn(reviewQueue);
  const [legacy, setLegacy] = useState<{ topic: string; refs: string[] }[]>([]);
  useEffect(() => {
    let active = true;
    setReviewer(false);
    if (user)
      void supabase.rpc("is_science_reviewer").then(({ data }) => {
        if (active) setReviewer(data === true);
      });
    return () => {
      active = false;
    };
  }, [user]);
  useEffect(() => {
    const found: { topic: string; refs: string[] }[] = [];
    for (const t of AUDIT_TOPICS) {
      try {
        const raw = localStorage.getItem("rota-revisao:" + t.slug);
        if (raw) {
          const page = JSON.parse(raw) as { sources?: { name: string; updated: string }[] };
          found.push({
            topic: t.topic,
            refs: (page.sources ?? []).map((s) => `${s.name} (${s.updated})`),
          });
        }
      } catch {
        /* legacy cache unavailable */
      }
    }
    setLegacy(found);
  }, []);
  const mutation = useMutation({
    mutationFn: (id: string) => check({ data: { id } }),
    onSuccess: () => client.invalidateQueries({ queryKey: ["science-audit"] }),
  });
  const pendingFn = useServerFn(pendingScienceItems);
  const pending = useQuery({
    queryKey: ["science-pending", user?.id],
    queryFn: () => pendingFn(),
    enabled: reviewer,
  });
  const reports = useQuery({
    queryKey: ["science-queue", user?.id],
    queryFn: () => queue(),
    enabled: reviewer,
  });
  const activeStage = ["1", "2", "3"].includes(stage) ? stage : "1";
  const topics = AUDIT_TOPICS.filter(
    (t) =>
      (activeStage !== "2" || t.priority) &&
      t.topic.toLocaleLowerCase("pt-BR").includes(q.toLocaleLowerCase("pt-BR")),
  );
  const missing = AUDIT_TOPICS.filter(
    (t) => !sources.some((s) => s.topics.includes(t.topic)),
  ).length;
  return (
    <div className="min-h-screen">
      <Hud />
      <main className="mx-auto max-w-5xl space-y-6 px-4 pb-16 pt-5">
        <Link to="/revisao" className="inline-flex items-center gap-1 text-sm">
          <ArrowLeft className="size-4" /> Revisão
        </Link>
        <div>
          <p className="flex items-center gap-2 text-sm font-bold text-primary">
            <ShieldCheck className="size-4" /> Confiabilidade científica
          </p>
          <h1 className="mt-1 font-display text-3xl">Auditoria dos assuntos</h1>
        </div>
        <dl className="grid grid-cols-2 gap-4 border-y border-border py-4 sm:grid-cols-4">
          {[
            [AUDIT_TOPICS.length, "Assuntos cadastrados"],
            [missing, "Sem fonte vinculada"],
            [sources.filter((s) => s.status === "source_checked").length, "Documentos consultados"],
            [sources.filter((s) => s.status === "needs_update").length, "Fontes pendentes"],
          ].map(([n, label]) => (
            <div key={label}>
              <dt className="text-sm text-muted-foreground">{label}</dt>
              <dd className="font-display text-2xl">{n}</dd>
            </div>
          ))}
        </dl>
        <nav className="flex flex-wrap gap-2" aria-label="Etapas da auditoria">
          {[
            ["1", "1 · Auditoria inicial"],
            ["2", "2 · Prioridades"],
            ["3", "3 · Manutenção"],
          ].map(([v, label]) => (
            <Button
              key={v}
              variant={activeStage === v ? "default" : "outline"}
              onClick={() => void navigate({ search: (prev) => ({ ...prev, stage: v ?? "1" }) })}
            >
              {label}
            </Button>
          ))}
        </nav>
        {activeStage !== "3" ? (
          <>
            <div className="space-y-2">
              <h2 className="font-display text-xl">
                {activeStage === "1" ? "Inventário inicial" : "Validação prioritária"}
              </h2>
              <p className="text-sm text-muted-foreground">
                {activeStage === "1"
                  ? "Não existia um acervo central de questões: elas eram geradas a cada pedido. Referências sem link, seção ou conferência permanecem como rascunho."
                  : "DM2, HAS, DPOC, asma, insuficiência cardíaca, doença renal crônica, pneumonia, sepse e saúde da mulher vêm primeiro. Os demais módulos permanecem na fila."}
              </p>
              <p className="text-sm text-muted-foreground">
                Um documento consultado não valida automaticamente todas as questões do assunto.
                Cada nova questão passa por comparação documental; nenhuma foi aprovada por
                especialista.
              </p>
            </div>
            <label className="block text-sm font-bold" htmlFor="audit-search">
              Buscar assunto
            </label>
            <input
              id="audit-search"
              value={q}
              onChange={(e) =>
                void navigate({ search: (prev) => ({ ...prev, q: e.target.value }) })
              }
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-foreground"
            />
            <ul className="divide-y divide-border">
              {topics.map((t) => {
                const refs = sources.filter((s) => s.topics.includes(t.topic));
                return (
                  <li key={t.slug} className="py-4">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="font-bold">{t.topic}</h3>
                      <span className="text-xs text-muted-foreground">
                        {t.modules.join(" · ")} · {t.priority ? "Prioridade" : "Próximos módulos"}
                      </span>
                    </div>
                    {!refs.length ? (
                      <p className="mt-2 text-sm text-destructive">
                        Rascunho · Sem referência individual vinculada. Geração suspensa até
                        fundamentação suficiente.
                      </p>
                    ) : (
                      refs.map((s) => (
                        <div key={s.id} className="mt-2 space-y-1 text-sm">
                          <p>
                            <strong>
                              {STATUS_LABELS[s.status as ScienceStatus] ?? "Rascunho"}
                            </strong>{" "}
                            · {s.name}
                          </p>
                          <p className="text-muted-foreground">{s.institution}</p>
                          <p className="text-muted-foreground">
                            {s.version} · Documento: {s.document_updated} · Conferência:{" "}
                            {s.checked_at
                              ? new Date(s.checked_at).toLocaleDateString("pt-BR")
                              : "Não realizada"}
                          </p>
                          <p className="text-muted-foreground">{s.note}</p>
                          <a
                            href={s.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-primary underline"
                          >
                            Fonte original <ExternalLink className="size-3" />
                          </a>
                          {reviewer && (
                            <Button
                              variant="outline"
                              size="sm"
                              className="ml-3"
                              disabled={mutation.isPending}
                              onClick={() => mutation.mutate(s.id)}
                            >
                              {mutation.isPending && mutation.variables === s.id ? (
                                <Loader2 className="animate-spin" />
                              ) : (
                                <RefreshCw />
                              )}{" "}
                              Conferir documento
                            </Button>
                          )}
                        </div>
                      ))
                    )}
                  </li>
                );
              })}
            </ul>
            {!topics.length && <p>Nenhum assunto encontrado.</p>}
            {legacy.length > 0 && (
              <section className="space-y-2 border-t border-border pt-4">
                <h2 className="font-display text-xl">Revisões antigas deste navegador</h2>
                {legacy.map((l) => (
                  <p key={l.topic} className="text-sm">
                    <strong>{l.topic} · Rascunho</strong> —{" "}
                    {l.refs.length ? l.refs.join("; ") : "Sem referências"}. Sem conferência
                    documental registrada; ano antigo sozinho não prova desatualização.
                  </p>
                ))}
              </section>
            )}
          </>
        ) : (
          <>
            <section className="space-y-3">
              <h2 className="font-display text-xl">Acompanhamento das fontes</h2>
              <p>Verificação a cada hora, após a publicação do app.</p>
              <p className="text-sm text-muted-foreground">
                Mudanças no documento ou falhas de acesso suspendem as questões vinculadas.
                Gabaritos e explicações ficam pendentes de comparação e nova validação; não são
                corrigidos automaticamente.
              </p>
              <p className="text-sm text-muted-foreground">
                Acompanhamento limitado às URLs cadastradas. Novas diretrizes publicadas em outros
                endereços exigem nova busca documental. As demais fontes ainda precisam ser
                cadastradas.
              </p>
            </section>
            <ul className="divide-y divide-border">
              {sources.map((s) => (
                <li key={s.id} className="space-y-1 py-4">
                  <h3 className="font-bold">{s.name}</h3>
                  <p className="text-sm">
                    {STATUS_LABELS[s.status as ScienceStatus]} · Última tentativa:{" "}
                    {s.last_attempt
                      ? new Date(s.last_attempt).toLocaleString("pt-BR")
                      : "Ainda não executada"}
                  </p>
                  <p className="text-sm text-muted-foreground">{s.note}</p>
                </li>
              ))}
            </ul>
            {reviewer && (
              <section className="border-t border-border pt-4">
                <h2 className="font-display text-xl">Conteúdos suspensos</h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  Inclui rascunhos reprovados na comparação documental e questões afetadas por
                  mudanças nas fontes. Gabarito e explicações precisam de nova conferência antes de
                  voltar ao jogo.
                </p>
                {pending.isError ? (
                  <p>Não foi possível carregar os conteúdos.</p>
                ) : pending.data?.length ? (
                  <ul className="mt-3 divide-y divide-border">
                    {pending.data.map((item) => (
                      <li key={item.id} className="space-y-1 py-3 text-sm">
                        <strong>
                          {item.topic} · {STATUS_LABELS[item.status as ScienceStatus]}
                        </strong>
                        <p>{item.audit_note}</p>
                        <p className="text-muted-foreground">
                          Fontes: {item.source_ids.join(", ")} ·{" "}
                          {new Date(item.created_at).toLocaleString("pt-BR")}
                        </p>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2 text-sm">Nenhum conteúdo suspenso registrado.</p>
                )}
              </section>
            )}
            <section className="border-t border-border pt-4">
              <h2 className="font-display text-xl">Fila de possíveis erros</h2>
              {!reviewer ? (
                <p className="mt-2 text-sm text-muted-foreground">
                  Relatos restritos à responsável pela auditoria. Questões reportadas são suspensas
                  preventivamente.
                </p>
              ) : reports.isError ? (
                <p>Não foi possível carregar os relatos.</p>
              ) : reports.data?.length ? (
                <ul className="mt-3 divide-y divide-border">
                  {reports.data.map((r) => (
                    <li key={r.id} className="py-3 text-sm">
                      <p className="font-bold">
                        {r.status === "pending" ? "Aguardando auditoria" : r.status}
                      </p>
                      <p>{r.reason}</p>
                      <p className="text-muted-foreground">
                        Questão {r.item_id} · {new Date(r.created_at).toLocaleString("pt-BR")}
                      </p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-sm">Nenhum relato pendente.</p>
              )}
            </section>
          </>
        )}
        {mutation.isError && (
          <p role="alert" className="text-destructive">
            Não foi possível conferir o documento. Tente novamente.
          </p>
        )}
      </main>
    </div>
  );
}
