import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Play, Pause, RotateCcw } from "lucide-react";

export const Route = createFileRoute("/crianca/respirar")({
  component: BreathePage,
});

type Phase = "inhale" | "hold" | "exhale";
const CYCLE: { phase: Phase; label: string; seconds: number }[] = [
  { phase: "inhale", label: "Inspire", seconds: 4 },
  { phase: "hold", label: "Segure", seconds: 4 },
  { phase: "exhale", label: "Solte", seconds: 6 },
];

function BreathePage() {
  const [running, setRunning] = useState(false);
  const [stepIdx, setStepIdx] = useState(0);
  const [remaining, setRemaining] = useState(CYCLE[0].seconds);
  const [cycles, setCycles] = useState(0);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!running) return;
    timerRef.current = window.setInterval(() => {
      setRemaining((r) => {
        if (r > 1) return r - 1;
        setStepIdx((i) => {
          const next = (i + 1) % CYCLE.length;
          if (next === 0) setCycles((c) => c + 1);
          setRemaining(CYCLE[next].seconds);
          return next;
        });
        return CYCLE[(stepIdx + 1) % CYCLE.length].seconds;
      });
    }, 1000);
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, [running, stepIdx]);

  function reset() {
    setRunning(false);
    setStepIdx(0);
    setRemaining(CYCLE[0].seconds);
    setCycles(0);
  }

  const step = CYCLE[stepIdx];
  const scale = step.phase === "inhale" ? 1 : step.phase === "hold" ? 1 : 0.55;
  const duration = step.seconds;

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex items-center gap-3 px-6 pt-8 pb-4">
        <Link
          to="/crianca"
          aria-label="Voltar"
          className="flex size-10 items-center justify-center rounded-2xl bg-secondary text-secondary-foreground"
        >
          <ArrowLeft className="size-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-extrabold text-foreground">Respirar 🌱</h1>
          <p className="text-sm text-muted-foreground">Vamos respirar juntos, com calma.</p>
        </div>
      </header>

      <div className="flex flex-1 flex-col items-center justify-center px-6">
        <div
          className="relative flex size-64 items-center justify-center rounded-full bg-primary/15"
          style={{
            transform: `scale(${running ? scale : 0.85})`,
            transition: `transform ${duration}s ease-in-out`,
          }}
          aria-live="polite"
        >
          <div className="text-center">
            <div className="text-2xl font-extrabold text-foreground">{step.label}</div>
            <div className="mt-2 text-5xl font-black text-primary tabular-nums">{remaining}</div>
          </div>
        </div>

        <p className="mt-8 text-center text-muted-foreground">
          Ciclos completos: <span className="font-bold text-foreground">{cycles}</span>
        </p>

        <div className="mt-6 flex w-full max-w-xs gap-3">
          <button
            onClick={() => setRunning((r) => !r)}
            className="flex flex-1 items-center justify-center gap-2 h-14 rounded-2xl bg-primary text-primary-foreground font-bold"
          >
            {running ? (
              <>
                <Pause className="size-5" /> Pausar
              </>
            ) : (
              <>
                <Play className="size-5" /> Começar
              </>
            )}
          </button>
          <button
            onClick={reset}
            aria-label="Reiniciar"
            className="flex size-14 items-center justify-center rounded-2xl bg-secondary text-secondary-foreground"
          >
            <RotateCcw className="size-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
