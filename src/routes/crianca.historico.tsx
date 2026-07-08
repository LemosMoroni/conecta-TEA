import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { ArrowLeft, Trash2, ChevronDown, ChevronRight } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/crianca/historico")({
  component: HistoricoPage,
});

type Row = {
  id: string;
  role: string;
  content: string;
  archived_at: string | null;
  created_at: string;
};
type Group = { key: string; label: string; messages: Row[] };

function formatDate(iso: string) {
  const d = new Date(iso);
  return d.toLocaleString("pt-BR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function HistoricoPage() {
  const { user } = useAuth();
  const [groups, setGroups] = useState<Group[]>([]);
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);

  async function load() {
    if (!user) return;
    setLoading(true);
    const { data } = await supabase
      .from("chat_messages")
      .select("id, role, content, archived_at, created_at")
      .eq("user_id", user.id)
      .not("archived_at", "is", null)
      .order("created_at", { ascending: true });

    const map = new Map<string, Row[]>();
    for (const r of (data ?? []) as Row[]) {
      const k = r.archived_at ?? "sem-data";
      if (!map.has(k)) map.set(k, []);
      map.get(k)!.push(r);
    }
    const g: Group[] = [...map.entries()]
      .sort((a, b) => (a[0] < b[0] ? 1 : -1))
      .map(([key, messages]) => ({ key, label: formatDate(key), messages }));
    setGroups(g);
    setLoading(false);
  }

  useEffect(() => {
    load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */
  }, [user]);

  async function removeGroup(key: string) {
    if (!user) return;
    if (!confirm("Excluir esta conversa do histórico? Esta ação não pode ser desfeita.")) return;
    const { error } = await supabase
      .from("chat_messages")
      .delete()
      .eq("user_id", user.id)
      .eq("archived_at", key);
    if (error) {
      toast.error("Não consegui excluir.");
      return;
    }
    toast.success("Conversa removida do histórico.");
    load();
  }

  return (
    <div className="flex min-h-dvh flex-col pb-24">
      <header className="flex items-center gap-3 px-6 pt-8 pb-4">
        <Link
          to="/crianca/chat"
          aria-label="Voltar"
          className="flex size-11 items-center justify-center rounded-2xl border border-border bg-card"
        >
          <ArrowLeft className="size-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-extrabold text-foreground">Histórico</h1>
          <p className="text-sm text-muted-foreground">Suas conversas guardadas.</p>
        </div>
      </header>

      <div className="space-y-3 px-4">
        {loading && <p className="px-2 text-sm text-muted-foreground">Carregando...</p>}
        {!loading && groups.length === 0 && (
          <div className="mt-6 rounded-3xl bg-primary/10 p-5 text-center">
            <div className="text-4xl">📭</div>
            <p className="mt-2 text-foreground">Nenhuma conversa guardada ainda.</p>
          </div>
        )}
        {groups.map((g) => {
          const isOpen = !!open[g.key];
          return (
            <div key={g.key} className="rounded-3xl border border-border bg-card">
              <div className="flex items-center gap-2 px-4 py-3">
                <button
                  onClick={() => setOpen((o) => ({ ...o, [g.key]: !o[g.key] }))}
                  className="flex flex-1 items-center gap-2 text-left"
                  aria-expanded={isOpen}
                >
                  {isOpen ? (
                    <ChevronDown className="size-5" />
                  ) : (
                    <ChevronRight className="size-5" />
                  )}
                  <div>
                    <p className="font-semibold text-foreground">{g.label}</p>
                    <p className="text-xs text-muted-foreground">{g.messages.length} mensagens</p>
                  </div>
                </button>
                <button
                  onClick={() => removeGroup(g.key)}
                  aria-label="Excluir conversa"
                  className="flex size-10 items-center justify-center rounded-2xl border border-border text-destructive"
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
              {isOpen && (
                <div className="space-y-2 border-t border-border px-3 py-3">
                  {g.messages.map((m) => (
                    <div
                      key={m.id}
                      className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
                    >
                      <div
                        className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-3 py-2 text-sm ${
                          m.role === "user"
                            ? "bg-primary text-primary-foreground"
                            : "bg-secondary text-secondary-foreground"
                        }`}
                      >
                        {m.content}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
