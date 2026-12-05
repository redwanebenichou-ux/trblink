import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ChevronRight, LogOut, Settings, UserRound } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { NotificationBell } from "@/components/layout/notification-bell";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { useAuth } from "@/hooks/use-auth";

export function Topbar() {
  const { t } = useTranslation();
  const { profile, signOut } = useAuth();
  const nameAr = profile
    ? `${profile.first_name_ar || ""} ${profile.last_name_ar || ""}`.trim() || profile.email || ""
    : "";

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-slate-100 bg-white/85 px-6 backdrop-blur-md">
      <div className="hidden text-sm font-medium text-muted md:block">
        <Link to="/" className="transition hover:text-primary">
          TRBlink
        </Link>
        <ChevronRight className="inline h-4 w-4 rtl-flip" />
        <span className="font-bold text-foreground">{t(`nav.${"dashboard"}`)}</span>
      </div>

      <div className="ms-auto flex items-center gap-2 md:ms-0">
        <LanguageSwitcher compact />
        <NotificationBell />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="flex items-center gap-2 rounded-full p-1 transition hover:bg-slate-50">
              <Avatar className="h-9 w-9">
                {profile?.avatar_url ? <AvatarImage src={profile.avatar_url ?? undefined} alt={nameAr} /> : null}
                <AvatarFallback>
                  <UserRound className="h-4 w-4" />
                </AvatarFallback>
              </Avatar>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>
              <p className="truncate text-sm font-bold">{nameAr}</p>
              <p className="truncate text-xs font-medium text-muted">{profile?.email}</p>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link to={`/${profile?.role}/profile`}>
                <UserRound />
                {t("common.profile")}
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link to={`/${profile?.role}/settings`}>
                <Settings />
                {t("common.settings")}
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => void signOut()} className="text-danger">
              <LogOut />
              {t("common.logout")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}