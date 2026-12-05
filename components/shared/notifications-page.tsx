import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { CheckCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/empty-state";
import { LoadingScreen } from "@/components/shared/loading-screen";
import { NotificationBell } from "@/components/layout/notification-bell";
import { useAuth } from "@/hooks/use-auth";
import { useMarkAllRead, useNotifications } from "@/hooks/use-notifications";
import { timeAgo } from "@/lib/utils";

const TYPE_STYLES: Record<string, string> = {
  application_accepted: "bg-success-light text-success",
  application_rejected: "bg-danger-light text-danger",
  application_submitted: "bg-info-light text-info",
  application_reviewing: "bg-warning-light text-warning",
  new_workshop: "bg-accent-light text-accent-dark",
  new_opportunity: "bg-primary-50 text-primary",
  workshop_registered: "bg-accent-light text-accent-dark",
  payment_success: "bg-success-light text-success",
  certificate_available: "bg-success-light text-success",
  teacher_approved: "bg-success-light text-success",
  teacher_rejected: "bg-danger-light text-danger",
  evaluation_added: "bg-primary-50 text-primary",
};

export function NotificationsPage({ role: _role }: { role: string }) {
  const { t, i18n } = useTranslation();
  const { profile } = useAuth();
  const { data, isLoading } = useNotifications(profile?.id);
  const markAllRead = useMarkAllRead();
  const notifications = data ?? [];

  const dot = (type: string) =>
    TYPE_STYLES[type] ?? "bg-primary-50 text-primary";

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold tracking-tight text-foreground">{t("notifications.title")}</h1>
        {notifications.length > 0 && (
          <Button variant="outline" size="sm" onClick={() => markAllRead.mutate()}>
            <CheckCheck />
            {t("notifications.markAllRead")}
          </Button>
        )}
      </div>

      <div className="card-base flex items-center justify-between p-3">
        <span className="text-sm text-muted">{notifications.length} — {t("common.notifications")}</span>
        <NotificationBell />
      </div>

      {isLoading ? (
        <LoadingScreen />
      ) : notifications.length === 0 ? (
        <EmptyState title={t("notifications.empty")} />
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => (
            <div
              key={n.id}
              className={`card-base flex items-start gap-4 p-4 ${n.is_read ? "opacity-70" : ""}`}
            >
              <span className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${dot(n.type)}`}>
                <span className="text-xs font-extrabold">{n.type === "application_accepted" ? "✓" : n.type === "application_rejected" ? "✕" : "•"}</span>
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-foreground">{n.title}</p>
                <p className="mt-0.5 text-sm text-muted">{n.message}</p>
                <p className="mt-1 text-[11px] text-muted-foreground/70">{timeAgo(n.created_at, i18n.language)}</p>
              </div>
              {n.link && (
                <Button asChild variant="ghost" size="sm">
                  <Link to={n.link}>{t("common.view")}</Link>
                </Button>
              )}
              {!n.is_read && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary" />}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}