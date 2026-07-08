import { createFileRoute, Outlet, useNavigate } from "@tanstack/react-router";
import { ParentBottomNav } from "@/components/BottomNav";
import { ProfileSwitcher } from "@/components/ProfileSwitcher";
import { useAuth } from "@/lib/auth-context";
import { useEffect } from "react";

export const Route = createFileRoute("/responsavel")({
  component: ParentLayout,
});

function ParentLayout() {
  const { user, loading } = useAuth();
  const nav = useNavigate();
  useEffect(() => {
    if (!loading && !user) nav({ to: "/auth", search: { modo: "entrar" } });
  }, [loading, user, nav]);
  return (
    <div className="min-h-dvh bg-background pb-24">
      <div className="mx-auto max-w-md">
        <Outlet />
      </div>
      <ProfileSwitcher current="responsavel" />
      <ParentBottomNav />
    </div>
  );
}
