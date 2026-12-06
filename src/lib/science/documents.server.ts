import { extractText, getDocumentProxy } from "unpdf";
import { sourceChanged } from "./rules";
const ALLOWED = new Set(["www.gov.br"]);
export async function readOriginal(url: string) {
  let target = new URL(url);
  let response: Response | undefined;
  for (let i = 0; i < 5; i++) {
    if (target.protocol !== "https:" || !ALLOWED.has(target.hostname))
      throw new Error("Origem não autorizada");
    response = await fetch(target, { redirect: "manual", signal: AbortSignal.timeout(45000) });
    if (response.status >= 300 && response.status < 400) {
      const loc = response.headers.get("location");
      if (!loc) throw new Error("Redirecionamento inválido");
      target = new URL(loc, target);
      continue;
    }
    break;
  }
  if (!response?.ok) throw new Error("Documento inacessível");
  if (Number(response.headers.get("content-length") ?? 0) > 8000000)
    throw new Error("Documento acima do limite");
  const bytes = new Uint8Array(await response.arrayBuffer());
  if (bytes.length > 8000000) throw new Error("Documento acima do limite");
  const hash = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)))
    .map((x) => x.toString(16).padStart(2, "0"))
    .join("");
  if (new TextDecoder().decode(bytes.subarray(0, 5)) !== "%PDF-")
    throw new Error("A fonte não retornou o documento PDF original");
  const pdf = await getDocumentProxy(bytes, { maxImageSize: 1 });
  if (pdf.numPages > 150) throw new Error("Documento muito extenso");
  const { text } = await extractText(pdf, { mergePages: false });
  const document = text.map((p, i) => `PÁGINA ${i + 1}\n${p}`).join("\n");
  if (document.length < 1500) throw new Error("Texto documental insuficiente");
  return { hash, document };
}
export async function checkSource(id: string, initial: boolean) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: source, error } = await supabaseAdmin
    .from("scientific_sources")
    .select("*")
    .eq("id", id)
    .single();
  if (error || !source) throw new Error("Fonte não encontrada");
  const now = new Date().toISOString();
  try {
    const original = await readOriginal(source.url);
    const changed = sourceChanged(source.fingerprint, original.hash);
    const status = changed || source.status === "needs_update" ? "needs_update" : "source_checked";
    const { error: writeError } = await supabaseAdmin
      .from("scientific_sources")
      .update({
        fingerprint: original.hash,
        document: original.document,
        status,
        checked_at: now,
        last_attempt: now,
        note: changed
          ? "Documento alterado. A versão anterior foi suspensa; comparação e nova validação pendentes."
          : status === "needs_update"
            ? "Documento acessível; recomendações ainda aguardam nova validação."
            : "Documento original consultado. Versão observada na URL oficial; não equivale a revisão humana nem garante ausência de novas publicações.",
      })
      .eq("id", id);
    if (writeError) throw writeError;
    return { id, status, changed };
  } catch {
    const { error: writeError } = await supabaseAdmin
      .from("scientific_sources")
      .update({
        status: "needs_update",
        last_attempt: now,
        note: "Não foi possível consultar o documento original. Vigência não confirmada; conteúdos dependentes suspensos.",
      })
      .eq("id", id);
    if (writeError) throw writeError;
    return { id, status: "needs_update", changed: false };
  }
}
