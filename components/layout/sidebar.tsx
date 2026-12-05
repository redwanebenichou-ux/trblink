import { Link, NavLink } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  LayoutDashboard,
  Briefcase,
  Workflow,
  GraduationCap,
  FileText,
  Heart,
  UserRound,
  Award,
  Bell,
  Settings,
  Users,
  ClipboardCheck,
  Wallet,
  PlusCircle,
  Building2,
  Presentation,
  Landmark,
  Library,
  Tags,
  Layers,
  CreditCard,
  type LucideIcon,
} from "lucide-react";
import { NAV } from "@/lib/constants";
import type { Role } from "@/lib/database.types";
import { Logo } from "@/components/shared/logo";
import { cn } from "@/lib/utils";

const ICONS: Record<string, LucideIcon> = {
  LayoutDashboard,
  Briefcase,
  Workflow,
  GraduationCap,
  FileText,
  Heart,
  UserRound,
  Award,
  Bell,
  Settings,
  Users,
  ClipboardCheck,
  Wallet,
  PlusCircle,
  Building2,
  Presentation,
  Landmark,
  Library,
  Tags,
  Layers,
  CreditCard,
};

export function Sidebar({ role, onNavigate }: { role: Role; onNavigate?: () => void }) {
  const { t } = useTranslation();
  const items = NAV[role];

  return (
    <aside className="flex h-full w-64 shrink-0 flex-col border-e border-slate-100 bg-white">
      <div className="flex h-16 items-center border-b border-slate-100 px-5">
        <Link to={`/${role}`}>
          <Logo size={32} />
        </Link>
      </div>
      <nav className="flex-1 space-y-0.5 overflow-y-auto p-3">
        {items.map((item) => {
          const Icon = ICONS[item.icon] ?? LayoutDashboard;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === `/${role}`}
              onClick={onNavigate}
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold text-muted transition hover:bg-slate-50 hover:text-foreground",
                  isActive && "bg-primary-50 text-primary"
                )
              }
            >
              <Icon className="h-4.5 w-4.5 shrink-0" />
              <span>{t(`nav.${item.key}`)}</span>
            </NavLink>
          );
        })}
      </nav>
      <div className="border-t border-slate-100 p-4 text-center">
        <p className="text-[10px] leading-relaxed text-muted">
          Training Research Business
        </p>
      </div>
    </aside>
  );
}