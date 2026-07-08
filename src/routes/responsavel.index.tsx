import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { Settings, LogOut, Baby, CalendarDays, Smile, MapPin } from "lucide-react";

export const Route = createFileRoute("/responsavel/")({
  component: ParentHome,
});

function ParentHome() {
  const { user, signOut } = useAuth();

  const { data: profile } = useQuery({
    queryKey: ["profile", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase.from("profiles").select("*").eq("id", user!.id).maybeSingle();
      return data;
    },
  });

  const { data: stats } = useQuery({
    queryKey: ["stats", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const [ev, em, msg] = await Promise.all([
        supabase
          .from("events")
          .select("id", { count: "exact", head: true })
          .eq("user_id", user!.id)
          .gte("starts_at", new Date().toISOString()),
        supabase
          .from("emotions")
          .select("id", { count: "exact", head: true })
          .eq("user_id", user!.id),
        supabase
          .from("chat_messages")
          .select("id", { count: "exact", head: true })
          .eq("user_id", user!.id),
      ]);
      return { events: ev.count ?? 0, emotions: em.count ?? 0, messages: msg.count ?? 0 };
    },
  });

  return (
    <div className="px-6 pt-8">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-muted-foreground">Olá,</p>
          <h1 className="text-2xl font-extrabold text-foreground">
            {profile?.responsavel_nome || "responsável"}
          </h1>
        </div>
        <button
          onClick={signOut}
          aria-label="Sair"
          className="flex size-10 items-center justify-center rounded-2xl bg-secondary"
        >
          <LogOut className="size-4" />
        </button>
      </div>

      <Link to="/crianca" className="mt-6 flex items-center gap-3 rounded-3xl bg-primary/12 p-4">
        <div className="flex size-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
          <Baby className="size-6" />
        </div>
        <div className="flex-1">
          <div className="font-bold text-foreground">Entrar no modo criança</div>
          <div className="text-sm text-muted-foreground">Abrir o Espaço Calmo</div>
        </div>
      </Link>

      <div className="mt-6 grid grid-cols-3 gap-3">
        <Stat label="Compromissos" value={stats?.events ?? 0} />
        <Stat label="Emoções" value={stats?.emotions ?? 0} />
        <Stat label="Mensagens" value={stats?.messages ?? 0} />
      </div>

      <h2 className="mt-8 text-sm font-bold uppercase tracking-wide text-muted-foreground">
        Acompanhar
      </h2>
      <div className="mt-2 space-y-2">
        <Row
          to="/responsavel/rotina"
          icon={<CalendarDays className="size-5" />}
          title="Rotina e lembretes"
        />
        <Row
          to="/responsavel/emocoes"
          icon={<Smile className="size-5" />}
          title="Emoções registradas"
        />
        <Row
          to="/responsavel/localizacao"
          icon={<MapPin className="size-5" />}
          title="Localização"
        />
        <Row
          to="/responsavel/config"
          icon={<Settings className="size-5" />}
          title="Configurações e acessibilidade"
        />
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl bg-card border border-border/60 p-3 text-center">
      <div className="text-2xl font-extrabold text-foreground">{value}</div>
      <div className="text-xs text-muted-foreground">{label}</div>
    </div>
  );
}

function Row({ to, icon, title }: { to: string; icon: React.ReactNode; title: string }) {
  return (
    <Link
      to={to}
      className="flex items-center gap-3 rounded-2xl bg-card p-4 border border-border/60"
    >
      <div className="flex size-10 items-center justify-center rounded-xl bg-primary/12 text-primary">
        {icon}
      </div>
      <div className="flex-1 font-semibold text-foreground">{title}</div>
      <span className="text-muted-foreground">›</span>
    </Link>
  );
}
