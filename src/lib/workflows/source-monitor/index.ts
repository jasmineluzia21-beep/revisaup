import { createWorkflow } from "@lovable.dev/workflows-sdk";
export const sourceMonitor = createWorkflow({
  id: "source-monitor",
  version: "v1",
  description:
    "Acompanha documentos oficiais e suspende conteúdos quando uma fonte muda ou não pode ser consultada.",
}).handler(async (ctx) => {
  const sources = await ctx.step(
    "list-sources",
    async () => {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data, error } = await supabaseAdmin
        .from("scientific_sources")
        .select("id")
        .order("id");
      if (error) throw error;
      return data ?? [];
    },
    {
      meta: {
        title: "Listar fontes oficiais",
        description:
          "Lista todas as fontes cadastradas para acompanhar os documentos oficiais, inclusive as que aguardam conferência.",
      },
    },
  );
  const results = await Promise.all(
    sources.map((source) =>
      ctx.step(
        `check-${source.id}`,
        async () => {
          const { checkSource } = await import("@/lib/science/documents.server");
          return checkSource(source.id, false);
        },
        {
          timeout: 120000,
          meta: {
            title: "Conferir documento original",
            description:
              "Consulta o documento original e registra a data. Mudanças ou falhas suspendem todas as questões dependentes. Uma fonte alterada permanece pendente até nova validação; nenhum conteúdo recebe aprovação humana.",
            group: { id: "official-sources", label: "Documentos oficiais" },
          },
        },
      ),
    ),
  );
  return { checked: results.length };
});
