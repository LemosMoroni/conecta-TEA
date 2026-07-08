import { createFileRoute, Link } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth-context";
import { Sprout, ShieldCheck, Heart } from "lucide-react";

export const Route = createFileRoute("/")({
  component: Landing,
});

function Landing() {
  const { user, loading } = useAuth();

  return (
    <main className="min-h-dvh bg-background">
      <div className="mx-auto flex min-h-dvh max-w-md flex-col px-6 py-10">
        <div className="flex items-center gap-2">
          <div className="flex size-10 items-center justify-center rounded-2xl bg-primary/15">
            <Sprout className="size-5 text-primary" aria-hidden />
          </div>
          <span className="text-sm font-semibold text-foreground">Espaço Calmo</span>
        </div>

        <div className="mt-16">
          <h1 className="text-4xl font-extrabold leading-tight text-foreground">
            Um lugar tranquilo
            <br />
            para respirar,
            <br />
            sentir e organizar.
          </h1>
          <p className="mt-5 text-base leading-relaxed text-muted-foreground">
            Feito com carinho para crianças e adolescentes com TEA — e para quem cuida delas.
          </p>
        </div>

        <ul className="mt-10 space-y-3">
          <Feature
            icon={<Heart className="size-5" />}
            title="IA acolhedora"
            desc="Conversa paciente, clara e adaptada à idade."
          />
          <Feature
            icon={<Sprout className="size-5" />}
            title="Rotina visual"
            desc="Compromissos e lembretes sem sobrecarga."
          />
          <Feature
            icon={<ShieldCheck className="size-5" />}
            title="Painel dos responsáveis"
            desc="Acompanhamento com privacidade e cuidado."
          />
        </ul>

        <div className="mt-auto space-y-3 pt-10">
          {loading ? (
            <div className="h-14 rounded-2xl bg-muted animate-pulse" />
          ) : user ? (
            <>
              <Link
                to="/crianca"
                className="flex h-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground font-bold text-lg"
              >
                Entrar no Espaço Calmo
              </Link>
              <Link
                to="/responsavel"
                className="flex h-14 items-center justify-center rounded-2xl bg-secondary text-secondary-foreground font-semibold"
              >
                Painel dos responsáveis
              </Link>
            </>
          ) : (
            <>
              <Link
                to="/auth"
                search={{ modo: "criar" }}
                className="flex h-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground font-bold text-lg"
              >
                Começar
              </Link>
              <Link
                to="/auth"
                search={{ modo: "entrar" }}
                className="flex h-14 items-center justify-center rounded-2xl bg-secondary text-secondary-foreground font-semibold"
              >
                Já tenho conta
              </Link>
            </>
          )}
        </div>
      </div>
    </main>
  );
}

function Feature({ icon, title, desc }: { icon: React.ReactNode; title: string; desc: string }) {
  return (
    <li className="flex items-start gap-3 rounded-2xl bg-card p-4 border border-border/60">
      <div
        className="mt-0.5 flex size-9 items-center justify-center rounded-xl bg-primary/12 text-primary"
        aria-hidden
      >
        {icon}
      </div>
      <div>
        <div className="font-semibold text-foreground">{title}</div>
        <div className="text-sm text-muted-foreground">{desc}</div>
      </div>
    </li>
  );
}
