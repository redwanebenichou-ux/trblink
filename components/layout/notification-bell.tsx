import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Bell, CheckCheck, Briefcase, CalendarDays, Award, Building2, ShieldCheck, UserRound, GraduationCap } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/hooks/use-auth";
import { useMarkAllRead, useNotifications, useUnreadCount } from "@/hooks/use-notifications";
import { timeAgo } from "@/lib/utils";

function iconFor(type?: string) {
  switch (type) {
    case "application":
      return <Briefcase className="h-4 w-4 text-primary" />;
    case "workshop":
      return <CalendarDays className="h-4 w-4 text-accent-dark" />;
    case "certificate":
      return <Award className="h-4 w-4 text-success" />;
    case "company":
      return <Building2 className="h-4 w-4 text-info" />;
    case "teacher":
      return <GraduationCap className="h-4 w-4 text-primary" />;
    case "admin":
      return <ShieldCheck className="h-4 w-4 text-danger" />;
    default:
      return <UserRound className="h-4 w-4 text-muted" />;
  }
}

export function NotificationBell() {
  const { t, i18n } = useTranslation();
  const { profile } = useAuth();
  const userId = profile?.id;
  const { data: notificationsData, isLoading } = useNotifications(userId);
  const { data: unreadCount } = useUnreadCount(userId);
  const markAllRead = useMarkAllRead();
  const notifications = notificationsData ?? [];
  const unread = unreadCount ?? 0;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <Bell className="h-5 w-5" />
          {unread > 0 && (
            <span className="absolute -top-0.5 -end-0.5 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold text-white">
              {unread > 9 ? "9+" : unread}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80">
        <DropdownMenuLabel className="flex items-center justify-between">
          <span>{t("notifications.title")}</span>
          {unread > 0 && (
            <button
              onClick={() => markAllRead.mutate()}
              className="flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              {t("notifications.markAllRead")}
            </button>
          )}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <div className="max-h-96 overflow-auto">
          {isLoading ? (
            <p className="p-4 text-center text-sm text-muted">{t("common.loading")}</p>
          ) : notifications.length === 0 ? (
            <p className="p-4 text-center text-sm text-muted">{t("notifications.empty")}</p>
          ) : (
            notifications.slice(0, 12).map((n) => (
              <DropdownMenuItem
                key={n.id}
                className="flex items-start gap-3 py-2.5"
                onClick={() => markAllRead.mutate()}
              >
                <span className="mt-0.5 shrink-0">{iconFor(n.type)}</span>
                <span className="min-w-0 flex-1 space-y-0.5">
                  <span className="block w-full text-wrap text-sm font-medium text-foreground">
                    {n.title}
                  </span>
                  <span className="block text-xs text-muted">{n.message}</span>
                  <span className="block text-[10px] text-muted-foreground/60">
                    {timeAgo(n.created_at, i18n.language)}
                  </span>
                </span>
                {!n.is_read && <Badge className="mt-1 h-2 w-2 shrink-0 rounded-full bg-primary p-0" />}
              </DropdownMenuItem>
            ))
          )}
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild className="justify-center text-center">
          <Link to={`/${profile?.role}/notifications`} className="text-sm font-bold text-primary">
            {t("common.viewAll")}
          </Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}