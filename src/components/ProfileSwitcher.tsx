import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { UserCog, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { toast } from "sonner";

type Mode = "crianca" | "responsavel";

export function ProfileSwitcher({ current }: { current: Mode }) {
  const { user } = useAuth();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const [pin, setPin] = useState("");
  const [savedPin, setSavedPin] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open || !user) return;
    supabase
      .from("profiles")
      .select("child_pin")
      .eq("id", user.id)
      .maybeSingle()
      .then(({ data }) => setSavedPin(data?.child_pin ?? null));
  }, [open, user]);

  function switchToChild() {
    setOpen(false);
    nav({ to: "/crianca" });
  }

  async function switchToParent(e: React.FormEvent) {
    e.preventDefault();
    if (!savedPin) {
      toast.info("Defina um PIN em Configurações primeiro.");
      setOpen(false);
      nav({ to: "/responsavel/config" });
      return;
    }
    setLoading(true);
    await new Promise((r) => setTimeout(r, 200));
    setLoading(false);
    if (pin.trim() === savedPin.trim()) {
      setPin("");
      setOpen(false);
      nav({ to: "/responsavel" });
    } else {
      toast.error("PIN incorreto.");
      setPin("");
    }
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        aria-label="Trocar perfil"
        className="fixed right-4 top-4 z-40 flex size-11 items-center justify-center rounded-2xl border border-border bg-card/95 text-foreground shadow-sm backdrop-blur"
      >
        <UserCog className="size-5" />
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-card p-5 shadow-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-foreground">Trocar perfil</h2>
              <button
                onClick={() => setOpen(false)}
                aria-label="Fechar"
                className="flex size-9 items-center justify-center rounded-xl text-muted-foreground"
              >
                <X className="size-5" />
              </button>
            </div>

            {current === "responsavel" ? (
              <div className="space-y-3">
                <p className="text-sm text-muted-foreground">Você está no perfil do responsável.</p>
                <button
                  onClick={switchToChild}
                  className="w-full rounded-2xl bg-primary py-3 font-semibold text-primary-foreground"
                >
                  Ir para o perfil da criança 🧒
                </button>
              </div>
            ) : (
              <form onSubmit={switchToParent} className="space-y-3">
                <p className="text-sm text-muted-foreground">
                  Para entrar no perfil do responsável, digite o PIN.
                </p>
                <input
                  type="password"
                  inputMode="numeric"
                  autoFocus
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  placeholder="PIN"
                  className="w-full rounded-2xl border border-border bg-background px-4 py-3 text-center text-2xl tracking-[0.5em] outline-none focus:ring-2 focus:ring-primary"
                />
                <button
                  type="submit"
                  disabled={loading || !pin.trim()}
                  className="w-full rounded-2xl bg-primary py-3 font-semibold text-primary-foreground disabled:opacity-40"
                >
                  Entrar como responsável 👨‍👩‍👧
                </button>
                {!savedPin && (
                  <p className="text-center text-xs text-muted-foreground">
                    Nenhum PIN definido ainda. Defina em Configurações.
                  </p>
                )}
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
