import { Link, useLocation } from "@tanstack/react-router";
import { Home, MessageCircle, CalendarDays, Smile } from "lucide-react";

const items = [
  { to: "/crianca", label: "Início", icon: Home },
  { to: "/crianca/chat", label: "Conversar", icon: MessageCircle },
  { to: "/crianca/rotina", label: "Rotina", icon: CalendarDays },
  { to: "/crianca/emocoes", label: "Emoções", icon: Smile },
] as const;

export function ChildBottomNav() {
  const { pathname } = useLocation();
  return (
    <nav
      aria-label="Navegação principal"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 backdrop-blur"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <ul className="mx-auto flex max-w-md items-stretch justify-around px-2 py-2">
        {items.map((it) => {
          const active = pathname === it.to;
          const Icon = it.icon;
          return (
            <li key={it.to} className="flex-1">
              <Link
                to={it.to}
                className={`flex flex-col items-center gap-1 rounded-2xl px-2 py-2.5 text-xs font-semibold min-h-14 justify-center ${
                  active ? "bg-primary/15 text-primary" : "text-muted-foreground"
                }`}
              >
                <Icon className="size-6" aria-hidden />
                <span>{it.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

const parentItems = [
  { to: "/responsavel", label: "Painel", icon: Home },
  { to: "/responsavel/rotina", label: "Rotina", icon: CalendarDays },
  { to: "/responsavel/emocoes", label: "Emoções", icon: Smile },
  { to: "/responsavel/localizacao", label: "Local", icon: MessageCircle },
] as const;

export function ParentBottomNav() {
  const { pathname } = useLocation();
  return (
    <nav
      aria-label="Navegação principal"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 backdrop-blur"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <ul className="mx-auto flex max-w-md items-stretch justify-around px-2 py-2">
        {parentItems.map((it) => {
          const active = pathname === it.to;
          const Icon = it.icon;
          return (
            <li key={it.to} className="flex-1">
              <Link
                to={it.to}
                className={`flex flex-col items-center gap-1 rounded-2xl px-2 py-2.5 text-xs font-semibold min-h-14 justify-center ${
                  active ? "bg-primary/15 text-primary" : "text-muted-foreground"
                }`}
              >
                <Icon className="size-6" aria-hidden />
                <span>{it.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
