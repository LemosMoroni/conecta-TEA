import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { toast } from "sonner";
import { Plus, Trash2 } from "lucide-react";

export const Route = createFileRoute("/responsavel/rotina")({
  component: RotinaResp,
});

function RotinaResp() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);

  const { data } = useQuery({
    queryKey: ["events-all", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase
        .from("events")
        .select("*")
        .eq("user_id", user!.id)
        .order("starts_at", { ascending: true });
      return data ?? [];
    },
  });

  const del = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("events").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Removido");
      qc.invalidateQueries({ queryKey: ["events-all"] });
      qc.invalidateQueries({ queryKey: ["events"] });
    },
  });

  return (
    <div className="px-6 pt-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-extrabold">Rotina</h1>
        <button
          onClick={() => setOpen(true)}
          className="flex items-center gap-1 rounded-2xl bg-primary px-4 py-2 text-sm font-bold text-primary-foreground"
        >
          <Plus className="size-4" /> Adicionar
        </button>
      </div>
      <p className="mt-1 text-sm text-muted-foreground">
        Compromissos sincronizados com o app da criança.
      </p>

      <ul className="mt-6 space-y-2">
        {(data ?? []).length === 0 && (
          <li className="rounded-2xl bg-secondary p-6 text-center text-muted-foreground">
            Nenhum compromisso cadastrado.
          </li>
        )}
        {(data ?? []).map((ev) => (
          <li
            key={ev.id}
            className="flex items-center gap-3 rounded-2xl bg-card p-4 border border-border/60"
          >
            <span className="text-2xl">{ev.emoji ?? "🕒"}</span>
            <div className="flex-1">
              <div className="font-semibold">{ev.title}</div>
              <div className="text-xs text-muted-foreground">
                {new Date(ev.starts_at).toLocaleString("pt-BR", {
                  weekday: "short",
                  day: "2-digit",
                  month: "short",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </div>
            </div>
            <button
              aria-label="Remover"
              onClick={() => del.mutate(ev.id)}
              className="text-muted-foreground"
            >
              <Trash2 className="size-4" />
            </button>
          </li>
        ))}
      </ul>

      {open && (
        <NewEventDialog
          onClose={() => setOpen(false)}
          onSaved={() => {
            qc.invalidateQueries({ queryKey: ["events-all"] });
            qc.invalidateQueries({ queryKey: ["events"] });
            qc.invalidateQueries({ queryKey: ["next-event"] });
          }}
        />
      )}
    </div>
  );
}

function NewEventDialog({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const { user } = useAuth();
  const [title, setTitle] = useState("");
  const [emoji, setEmoji] = useState("🕒");
  const [when, setWhen] = useState<string>(() => {
    const d = new Date();
    d.setMinutes(0);
    d.setHours(d.getHours() + 1);
    return d.toISOString().slice(0, 16);
  });
  const [category, setCategory] = useState("rotina");
  const [saving, setSaving] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    try {
      const { error } = await supabase.from("events").insert({
        user_id: user.id,
        title,
        emoji,
        starts_at: new Date(when).toISOString(),
        category,
      });
      if (error) throw error;
      toast.success("Adicionado à rotina");
      onSaved();
      onClose();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erro");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end bg-black/40" onClick={onClose}>
      <form
        onClick={(e) => e.stopPropagation()}
        onSubmit={save}
        className="mx-auto w-full max-w-md rounded-t-3xl bg-card p-6 space-y-4"
      >
        <h2 className="text-lg font-bold">Novo compromisso</h2>
        <div className="flex gap-2">
          {["🕒", "📚", "💊", "🧘", "🎨", "⚽", "🏥", "🚌"].map((e) => (
            <button
              type="button"
              key={e}
              onClick={() => setEmoji(e)}
              className={`size-10 rounded-xl text-xl ${emoji === e ? "bg-primary/20" : "bg-secondary"}`}
            >
              {e}
            </button>
          ))}
        </div>
        <input
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Título (ex.: Terapia)"
          className="w-full rounded-2xl border border-border bg-input p-3 outline-none"
        />
        <input
          type="datetime-local"
          value={when}
          onChange={(e) => setWhen(e.target.value)}
          className="w-full rounded-2xl border border-border bg-input p-3 outline-none"
        />
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="w-full rounded-2xl border border-border bg-input p-3 outline-none"
        >
          <option value="rotina">Rotina</option>
          <option value="escola">Escola</option>
          <option value="terapia">Terapia</option>
          <option value="saude">Saúde</option>
          <option value="lazer">Lazer</option>
        </select>
        <div className="flex gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 h-12 rounded-2xl bg-secondary font-semibold"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={saving}
            className="flex-1 h-12 rounded-2xl bg-primary font-bold text-primary-foreground disabled:opacity-60"
          >
            {saving ? "..." : "Salvar"}
          </button>
        </div>
      </form>
    </div>
  );
}
