import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { canUseItem } from "./rules";
export const getScienceAudit = createServerFn({ method: "GET" }).handler(async () => {
  const { publicScienceClient } = await import("./public.server");
  const db = publicScienceClient();
  const { data, error } = await db
    .from("scientific_sources")
    .select(
      "id,name,institution,topics,url,version,document_updated,checked_at,status,note,last_attempt",
    );
  if (error) throw new Error("Não foi possível carregar as fontes");
  return data ?? [];
});
export const conferSource = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().max(30) }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: allowed } = await context.supabase.rpc("is_science_reviewer");
    if (!allowed) throw new Error("Acesso restrito à responsável pela auditoria");
    const { checkSource } = await import("./documents.server");
    return checkSource(data.id, true);
  });
export const itemAvailable = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ id: z.uuid() }).parse(d))
  .handler(async ({ data }) => {
    const { publicScienceClient } = await import("./public.server");
    const { data: item } = await publicScienceClient()
      .from("scientific_items")
      .select("status,suspended")
      .eq("id", data.id)
      .maybeSingle();
    return Boolean(item && canUseItem(item.status, item.suspended));
  });
export const reportItem = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({ id: z.uuid(), reason: z.string().trim().min(10).max(2000) }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("scientific_reports")
      .insert({ user_id: context.userId, item_id: data.id, reason: data.reason });
    if (error) throw new Error("Não foi possível enviar o relato");
    return { ok: true };
  });
export const reviewQueue = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: allowed } = await context.supabase.rpc("is_science_reviewer");
    if (!allowed) throw new Error("Acesso restrito");
    const { data, error } = await context.supabase
      .from("scientific_reports")
      .select("id,item_id,reason,status,created_at")
      .eq("status", "pending")
      .order("created_at", { ascending: false });
    if (error) throw new Error("Fila indisponível");
    return data ?? [];
  });

export const pendingScienceItems = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: allowed } = await context.supabase.rpc("is_science_reviewer");
    if (!allowed) throw new Error("Acesso restrito");
    const { data, error } = await context.supabase
      .from("scientific_items")
      .select("id,topic,kind,status,audit_note,source_ids,created_at")
      .eq("suspended", true)
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) throw new Error("Fila indisponível");
    return data ?? [];
  });
