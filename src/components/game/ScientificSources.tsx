import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation } from "@tanstack/react-query";
import { BookMarked, Flag } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { useGame } from "@/lib/game/store";
import type { Source, Validation } from "@/lib/game/types";
import { reportItem } from "@/lib/science/audit.functions";
import { STATUS_LABELS } from "@/lib/science/rules";
export function ScientificSources({
  sources,
  validation,
  onReported,
}: {
  sources: Source[];
  validation?: Validation;
  onReported?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [report, setReport] = useState(false);
  const [reason, setReason] = useState("");
  const { user } = useGame();
  const send = useServerFn(reportItem);
  const mutation = useMutation({
    mutationFn: async () => {
      if (!validation) throw new Error("Conteúdo anterior sem registro documental.");
      return send({ data: { id: validation.id, reason } });
    },
    onSuccess: () => onReported?.(),
  });
  return (
    <div className="mt-4 space-y-2 text-sm">
      <p className="font-bold text-muted-foreground">
        {STATUS_LABELS[validation?.status ?? "draft"]}{" "}
        {validation?.checkedAt && `· ${new Date(validation.checkedAt).toLocaleDateString("pt-BR")}`}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
          <BookMarked /> VER FONTES
        </Button>
        <Button variant="ghost" size="sm" onClick={() => setReport(true)}>
          <Flag /> REPORTAR POSSÍVEL ERRO
        </Button>
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[85dvh] w-[calc(100%-2rem)] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Fontes e fundamentação</DialogTitle>
            <DialogDescription>
              Conferência documental por IA não é aprovação por especialista.
            </DialogDescription>
          </DialogHeader>
          {!sources.length && <p>Sem referências rastreáveis. Conteúdo não validado.</p>}
          {sources.map((s, i) => (
            <section
              key={`${s.name}-${i}`}
              className="space-y-2 border-b border-border pb-4 text-sm"
            >
              <h3 className="font-bold">{s.name}</h3>
              <p>
                {s.institution ?? "Instituição não registrada"} · {s.updated}
              </p>
              <p>Atualização do documento: {s.documentUpdated ?? "Não confirmada"}</p>
              <p>
                Conferência:{" "}
                {s.checkedAt ? new Date(s.checkedAt).toLocaleDateString("pt-BR") : "Não realizada"}
              </p>
              <p>{s.section ?? "Página ou seção não registrada"}</p>
              {s.supports && (
                <p>
                  <strong>Sustenta:</strong> {s.supports}
                </p>
              )}
              {s.quote && (
                <blockquote className="border-l-2 border-primary pl-3 text-muted-foreground">
                  {s.quote}
                </blockquote>
              )}
              {s.url && /^https:\/\//.test(s.url) && (
                <a
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="break-all text-primary underline"
                >
                  Documento original
                </a>
              )}
            </section>
          ))}
        </DialogContent>
      </Dialog>
      <Dialog open={report} onOpenChange={setReport}>
        <DialogContent className="w-[calc(100%-2rem)]">
          <DialogHeader>
            <DialogTitle>Reportar possível erro</DialogTitle>
            <DialogDescription>
              A questão ficará suspensa preventivamente até nova conferência.
            </DialogDescription>
          </DialogHeader>
          {!user ? (
            <p>
              <Link to="/auth" className="text-primary underline">
                Entre na sua conta
              </Link>{" "}
              para encaminhar o relato.
            </p>
          ) : mutation.isSuccess ? (
            <p role="status">Relato enviado à fila de auditoria. Questão suspensa.</p>
          ) : (
            <>
              <label className="text-sm font-bold" htmlFor="science-reason">
                Qual informação parece incorreta?
              </label>
              <textarea
                id="science-reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                maxLength={2000}
                className="min-h-28 rounded-md border border-input bg-background p-3 text-foreground"
              />
              {mutation.isError && <p role="alert">Não foi possível enviar. Tente novamente.</p>}
              <Button
                disabled={reason.trim().length < 10 || mutation.isPending || !validation}
                onClick={() => mutation.mutate()}
              >
                {mutation.isPending ? "Enviando…" : "Enviar relato"}
              </Button>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
