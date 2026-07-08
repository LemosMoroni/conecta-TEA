import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { useAuth } from "@/lib/auth-context";
import { toast } from "sonner";
import { ArrowLeft } from "lucide-react";

async function handleGoogle() {
  try {
    const res = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: window.location.origin,
    });
    if (res.error) throw res.error;
  } catch (err) {
    toast.error(err instanceof Error ? err.message : "Falha ao entrar com Google.");
  }
}

const Search = z.object({
  modo: z.enum(["entrar", "criar"]).default("entrar"),
});

export const Route = createFileRoute("/auth")({
  validateSearch: (s) => Search.parse(s),
  component: AuthPage,
});

function AuthPage() {
  const { modo } = Route.useSearch();
  const nav = useNavigate();
  const { user } = useAuth();
  const [isSignUp, setIsSignUp] = useState(modo === "criar");
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [nome, setNome] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) nav({ to: "/responsavel" });
  }, [user, nav]);
  useEffect(() => {
    setIsSignUp(modo === "criar");
  }, [modo]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      if (isSignUp) {
        const { error } = await supabase.auth.signUp({
          email,
          password: pass,
          options: {
            data: { nome },
            emailRedirectTo: typeof window !== "undefined" ? window.location.origin : undefined,
          },
        });
        if (error) throw error;
        toast.success("Conta criada! Bem-vindo(a).");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password: pass });
        if (error) throw error;
        toast.success("Que bom te ver de novo.");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Não deu certo. Tente novamente.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-dvh bg-background">
      <div className="mx-auto flex min-h-dvh max-w-md flex-col px-6 py-8">
        <Link to="/" className="inline-flex items-center gap-2 text-sm text-muted-foreground">
          <ArrowLeft className="size-4" /> Voltar
        </Link>

        <h1 className="mt-10 text-3xl font-extrabold text-foreground">
          {isSignUp ? "Criar conta" : "Entrar"}
        </h1>
        <p className="mt-2 text-muted-foreground">
          {isSignUp
            ? "Uma conta para responsáveis. A criança acessa em seguida."
            : "Bem-vindo(a) de volta."}
        </p>

        <form onSubmit={onSubmit} className="mt-8 space-y-4">
          {isSignUp && (
            <Field label="Seu nome">
              <input
                required
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                className="input"
                placeholder="Ex.: Ana"
                autoComplete="name"
              />
            </Field>
          )}
          <Field label="E-mail">
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input"
              placeholder="voce@email.com"
            />
          </Field>
          <Field label="Senha">
            <input
              type="password"
              required
              minLength={6}
              autoComplete={isSignUp ? "new-password" : "current-password"}
              value={pass}
              onChange={(e) => setPass(e.target.value)}
              className="input"
              placeholder="Mínimo 6 caracteres"
            />
          </Field>

          <button
            type="submit"
            disabled={loading}
            className="flex h-14 w-full items-center justify-center rounded-2xl bg-primary text-primary-foreground font-bold text-lg disabled:opacity-60"
          >
            {loading ? "Aguarde..." : isSignUp ? "Criar conta" : "Entrar"}
          </button>
        </form>

        <div className="mt-6 flex items-center gap-3">
          <div className="h-px flex-1 bg-border" />
          <span className="text-xs text-muted-foreground">ou</span>
          <div className="h-px flex-1 bg-border" />
        </div>

        <button
          type="button"
          onClick={handleGoogle}
          className="mt-4 flex h-14 w-full items-center justify-center gap-3 rounded-2xl border border-border bg-card font-semibold text-foreground"
        >
          <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
            <path
              fill="#FFC107"
              d="M43.6 20.5H42V20H24v8h11.3C33.7 32.9 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3 0 5.8 1.1 7.9 3l5.7-5.7C33.9 6.1 29.2 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.2-.1-2.3-.4-3.5z"
            />
            <path
              fill="#FF3D00"
              d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3 0 5.8 1.1 7.9 3l5.7-5.7C33.9 6.1 29.2 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"
            />
            <path
              fill="#4CAF50"
              d="M24 44c5.1 0 9.8-2 13.3-5.2l-6.1-5.2C29.2 35.1 26.7 36 24 36c-5.3 0-9.7-3.1-11.3-7.9l-6.5 5C9.6 39.6 16.2 44 24 44z"
            />
            <path
              fill="#1976D2"
              d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.1-4.1 5.6l6.1 5.2C41.8 35.6 44 30.2 44 24c0-1.2-.1-2.3-.4-3.5z"
            />
          </svg>
          Continuar com Google
        </button>

        <button
          type="button"
          onClick={() => setIsSignUp((v) => !v)}
          className="mt-6 text-center text-sm text-muted-foreground underline underline-offset-4"
        >
          {isSignUp ? "Já tenho conta — entrar" : "Ainda não tenho conta — criar"}
        </button>
      </div>

      <style>{`
        .input {
          width: 100%;
          height: 3.25rem;
          border-radius: 1rem;
          background: var(--color-input);
          padding: 0 1rem;
          font-size: 1rem;
          color: var(--color-foreground);
          border: 1px solid var(--color-border);
          outline: none;
        }
        .input:focus { border-color: var(--color-primary); box-shadow: 0 0 0 3px oklch(from var(--color-primary) l c h / 0.2); }
      `}</style>
    </main>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold text-foreground">{label}</span>
      {children}
    </label>
  );
}
