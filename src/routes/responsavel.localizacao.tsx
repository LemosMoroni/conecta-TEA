import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { toast } from "sonner";
import { MapPin, Plus, Trash2, Play, Square } from "lucide-react";

export const Route = createFileRoute("/responsavel/localizacao")({
  component: LocalPage,
});

function LocalPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [watching, setWatching] = useState<number | null>(null);
  const [current, setCurrent] = useState<{ lat: number; lng: number } | null>(null);

  const { data: profile } = useQuery({
    queryKey: ["profile", user?.id],
    enabled: !!user,
    queryFn: async () =>
      (await supabase.from("profiles").select("location_sharing").eq("id", user!.id).maybeSingle())
        .data,
  });

  const { data: locations } = useQuery({
    queryKey: ["locations", user?.id],
    enabled: !!user,
    queryFn: async () =>
      (await supabase.from("locations").select("*").eq("user_id", user!.id).order("created_at"))
        .data ?? [],
  });

  const { data: lastPing } = useQuery({
    queryKey: ["last-ping", user?.id],
    enabled: !!user,
    queryFn: async () =>
      (
        await supabase
          .from("location_pings")
          .select("*")
          .eq("user_id", user!.id)
          .order("created_at", { ascending: false })
          .limit(1)
      ).data?.[0] ?? null,
    refetchInterval: 10000,
  });

  const toggleSharing = useMutation({
    mutationFn: async (on: boolean) => {
      const { error } = await supabase
        .from("profiles")
        .update({ location_sharing: on })
        .eq("id", user!.id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["profile"] }),
  });

  const addPlace = useMutation({
    mutationFn: async (v: { name: string; lat: number; lng: number }) => {
      const { error } = await supabase.from("locations").insert({ user_id: user!.id, ...v });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Local salvo");
      qc.invalidateQueries({ queryKey: ["locations"] });
    },
  });

  const del = useMutation({
    mutationFn: async (id: string) => {
      await supabase.from("locations").delete().eq("id", id);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["locations"] }),
  });

  function startWatch() {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      toast.error("Geolocalização não disponível");
      return;
    }
    const id = navigator.geolocation.watchPosition(
      async (pos) => {
        const p = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setCurrent(p);
        if (user) {
          await supabase.from("location_pings").insert({
            user_id: user.id,
            lat: p.lat,
            lng: p.lng,
            accuracy_m: pos.coords.accuracy,
          });
          // check geofences
          for (const loc of locations ?? []) {
            const d = haversine(p.lat, p.lng, Number(loc.lat), Number(loc.lng));
            if (d <= (loc.radius_m ?? 100)) {
              // arrived
            }
          }
        }
      },
      (err) => toast.error(`Localização: ${err.message}`),
      { enableHighAccuracy: true, maximumAge: 5000 },
    );
    setWatching(id as unknown as number);
    toast.success("Compartilhando localização");
  }

  function stopWatch() {
    if (watching != null) navigator.geolocation.clearWatch(watching);
    setWatching(null);
    toast.info("Compartilhamento parado");
  }

  useEffect(
    () => () => {
      if (watching != null) navigator.geolocation.clearWatch(watching);
    },
    [watching],
  );

  function addCurrentAsPlace() {
    if (!current) return toast.error("Ative o compartilhamento primeiro");
    const name = prompt("Nome do local (ex.: Casa, Escola):");
    if (!name) return;
    addPlace.mutate({ name, lat: current.lat, lng: current.lng });
  }

  return (
    <div className="px-6 pt-8">
      <h1 className="text-2xl font-extrabold">Localização</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Controle de compartilhamento e locais seguros.
      </p>

      <div className="mt-6 rounded-3xl bg-card border border-border/60 p-4">
        <div className="flex items-center justify-between">
          <div>
            <div className="font-bold">Compartilhamento em tempo real</div>
            <div className="text-xs text-muted-foreground">
              Precisa autorização no navegador da criança.
            </div>
          </div>
          <button
            onClick={async () => {
              const on = !profile?.location_sharing;
              await toggleSharing.mutateAsync(on);
            }}
            className={`h-8 w-14 rounded-full transition ${profile?.location_sharing ? "bg-primary" : "bg-muted"}`}
            aria-label="Alternar compartilhamento"
          >
            <span
              className={`block size-6 rounded-full bg-white transition ${profile?.location_sharing ? "translate-x-7" : "translate-x-1"}`}
            />
          </button>
        </div>

        {profile?.location_sharing && (
          <div className="mt-4 flex gap-2">
            {watching == null ? (
              <button
                onClick={startWatch}
                className="flex-1 flex items-center justify-center gap-2 h-12 rounded-2xl bg-primary text-primary-foreground font-semibold"
              >
                <Play className="size-4" /> Iniciar
              </button>
            ) : (
              <button
                onClick={stopWatch}
                className="flex-1 flex items-center justify-center gap-2 h-12 rounded-2xl bg-destructive text-destructive-foreground font-semibold"
              >
                <Square className="size-4" /> Parar
              </button>
            )}
          </div>
        )}

        {lastPing && (
          <div className="mt-4 rounded-2xl bg-secondary p-3 text-sm">
            <div className="font-semibold">Última posição</div>
            <div className="text-muted-foreground">
              {Number(lastPing.lat).toFixed(5)}, {Number(lastPing.lng).toFixed(5)}
            </div>
            <div className="text-xs text-muted-foreground">
              {new Date(lastPing.created_at).toLocaleString("pt-BR")}
            </div>
          </div>
        )}
      </div>

      <div className="mt-6">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold uppercase tracking-wide text-muted-foreground">
            Locais seguros
          </h2>
          <button
            onClick={addCurrentAsPlace}
            className="flex items-center gap-1 text-sm font-semibold text-primary"
          >
            <Plus className="size-4" /> Salvar atual
          </button>
        </div>
        <ul className="mt-2 space-y-2">
          {(locations ?? []).length === 0 && (
            <li className="rounded-2xl bg-secondary p-4 text-sm text-muted-foreground">
              Adicione locais como Casa e Escola para receber avisos automáticos.
            </li>
          )}
          {(locations ?? []).map((l) => (
            <li
              key={l.id}
              className="flex items-center gap-3 rounded-2xl bg-card p-3 border border-border/60"
            >
              <MapPin className="size-5 text-primary" />
              <div className="flex-1">
                <div className="font-semibold">{l.name}</div>
                <div className="text-xs text-muted-foreground">
                  {Number(l.lat).toFixed(4)}, {Number(l.lng).toFixed(4)} · raio {l.radius_m}m
                </div>
              </div>
              <button aria-label="Remover" onClick={() => del.mutate(l.id)}>
                <Trash2 className="size-4 text-muted-foreground" />
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function haversine(lat1: number, lng1: number, lat2: number, lng2: number) {
  const R = 6371e3;
  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δφ = ((lat2 - lat1) * Math.PI) / 180;
  const Δλ = ((lng2 - lng1) * Math.PI) / 180;
  const a = Math.sin(Δφ / 2) ** 2 + Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
