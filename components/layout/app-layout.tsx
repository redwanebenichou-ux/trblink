import { useState } from "react";
import { Outlet } from "react-router-dom";
import { Menu } from "lucide-react";
import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import { Logo } from "@/components/shared/logo";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import type { Role } from "@/lib/database.types";

export function AppLayout({ role: roleProp }: { role?: Role }) {
  const { role } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const r = roleProp ?? (role ?? "student") as Role;

  return (
    <div className="flex min-h-screen bg-background">
      <div className="hidden md:block">
        <Sidebar role={r} />
      </div>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setMobileOpen(false)} />
          <div className="absolute inset-y-0 start-0 flex">
            <Sidebar role={r} onNavigate={() => setMobileOpen(false)} />
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center gap-3 px-3 pt-3 md:hidden">
          <Button variant="outline" size="icon" onClick={() => setMobileOpen(true)}>
            <Menu />
          </Button>
          <Logo size={30} withText={false} />
        </div>
        <Topbar />
        <main className="flex-1 p-4 md:p-6 lg:p-8">
          <div className="mx-auto max-w-6xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}