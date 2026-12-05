import { useTranslation } from "react-i18next";
import { Wallet, TrendingUp } from "lucide-react";
import { StatCard } from "@/components/shared/stat-card";
import { StatusBadge } from "@/components/shared/status-badge";
import { EmptyState } from "@/components/shared/empty-state";
import { LoadingScreen } from "@/components/shared/loading-screen";
import { useTeacherPayments } from "@/hooks/use-student";
import { formatDate } from "@/lib/utils";

export default function TeacherEarnings() {
  const { t, i18n } = useTranslation();
  const fr = i18n.language === "fr";
  const { data, isLoading } = useTeacherPayments();

  const total = data?.reduce((s, p) => s + (p.instructor_amount || 0), 0) ?? 0;
  const fees = data?.reduce((s, p) => s + (p.platform_fee || 0), 0) ?? 0;
  const count = data?.filter((p) => p.status === "paid").length ?? 0;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold tracking-tight text-foreground">{t("nav.earnings")}</h1>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label={t("admin.instructorAmount")} value={`${total} DZD`} icon={<Wallet />} tone="success" />
        <StatCard label={t("admin.platformFee")} value={`${fees} DZD`} icon={<TrendingUp />} tone="accent" />
        <StatCard label={t("workshop.registrations")} value={count} icon={<Wallet />} tone="info" />
      </div>

      {isLoading ? (
        <LoadingScreen />
      ) : !data?.length ? (
        <EmptyState title={t("dash.noData")} />
      ) : (
        <div className="space-y-3">
          {data.map((p) => (
            <div key={p.id} className="card-base flex flex-wrap items-center justify-between gap-3 p-5">
              <div className="min-w-0">
                <p className="font-bold text-foreground">
                  {fr ? p.workshops?.title_fr || p.workshops?.title_ar : p.workshops?.title_ar || "—"}
                </p>
                <p className="text-xs text-muted">{formatDate(p.created_at, i18n.language)} • {p.transaction_reference || p.payment_method}</p>
              </div>
              <div className="flex items-center gap-4">
                <div className="text-end">
                  <p className="font-bold text-success">+{p.instructor_amount} DZD</p>
                  <p className="text-[11px] text-muted">{t("admin.platformFee")}: {p.platform_fee} DZD</p>
                </div>
                <StatusBadge kind="payment" status={p.status} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}