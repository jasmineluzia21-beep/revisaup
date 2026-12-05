import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { useGame } from "@/lib/game/store";

export const Route = createFileRoute("/auth")({
  head: () => ({ meta: [{ title: "Entrar — Rota do Ciclo Clínico" }, { name: "description", content: "Entre para salvar seu progresso em qualquer navegador." }, { property: "og:title", content: "Entrar — Rota do Ciclo Clínico" }, { property: "og:description", content: "Salve XP, missões e pontos fracos na sua conta." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: AuthPage,
});

function AuthPage() {
  const { user } = useGame();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"entrar" | "criar">("entrar");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "criar") {
        const { error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin } });
        if (error) throw error;
        toast.success("Conta criada! Confira seu e-mail para confirmar e depois entre.");
        setMode("entrar");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        toast.success("Progresso sincronizado!");
        navigate({ to: "/" });
      }
    } catch (err) {
      toast.error(err instanceof Error && /Invalid login/i.test(err.message) ? "E-mail ou senha incorretos." : "Não foi possível continuar. Tente novamente.");
    } finally {
      setBusy(false);
    }
  }

  async function google() {
    const res = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin });
    if (res && "error" in res && res.error) toast.error("Não foi possível entrar com o Google.");
  }

  async function signOut() {
    await supabase.auth.signOut();
    toast("Você saiu. O progresso continua salvo na sua conta.");
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-10">
      <Link to="/" className="mb-6 text-sm text-foreground/70 hover:underline">← Voltar ao mapa</Link>
      <div className="rounded-2xl bg-card p-6 text-card-foreground shadow-pixel">
        <h1 className="font-display text-2xl">{user ? "Sua conta" : "Salve seu progresso"}</h1>
        {user ? (
          <>
            <p className="mt-2 text-sm opacity-80">Conectado como <strong>{user.email}</strong>. XP, missões e pontos fracos são salvos automaticamente.</p>
            <button onClick={signOut} className="mt-5 w-full rounded-xl bg-secondary px-4 py-2.5 font-bold text-foreground">Sair</button>
          </>
        ) : (
          <>
            <p className="mt-2 text-sm opacity-80">Entre para continuar seu XP, missões e pontos fracos em qualquer navegador ou celular.</p>
            <button onClick={google} className="mt-5 w-full rounded-xl border-2 border-secondary bg-background px-4 py-2.5 font-bold text-foreground">Entrar com Google</button>
            <div className="my-4 text-center text-xs opacity-60">ou com e-mail</div>
            <form onSubmit={submit} className="space-y-3">
              <label className="block text-sm font-bold">E-mail
                <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 w-full rounded-lg border border-secondary bg-background px-3 py-2 font-normal text-foreground" />
              </label>
              <label className="block text-sm font-bold">Senha
                <input type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1 w-full rounded-lg border border-secondary bg-background px-3 py-2 font-normal text-foreground" />
              </label>
              <button disabled={busy} className="w-full rounded-xl bg-primary px-4 py-2.5 font-bold text-primary-foreground disabled:opacity-60">
                {mode === "entrar" ? "Entrar" : "Criar conta"}
              </button>
            </form>
            <button onClick={() => setMode(mode === "entrar" ? "criar" : "entrar")} className="mt-4 w-full text-center text-sm underline opacity-80">
              {mode === "entrar" ? "Não tem conta? Criar conta" : "Já tem conta? Entrar"}
            </button>
          </>
        )}
      </div>
    </main>
  );
}
