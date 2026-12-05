import { useTranslation } from "react-i18next";
import { Check, GraduationCap, Search, X } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/status-badge";
import { EmptyState } from "@/components/shared/empty-state";
import { useAllWorkshops, useModerateWorkshop } from "@/hooks/use-workshops";
import { formatDate } from "@/lib/utils";
import { useState } from "react";

export default function AdminWorkshops() {
  const { t, i18n } = useTranslation();
  const fr = i18n.language === "fr";
  const { data, isLoading } = useAllWorkshops();
  const moderate = useModerateWorkshop();
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("all");

  const workshops = (data || []).filter((w) => {
    if (filter !== "all" && w.status !== filter) return false;
    if (!q) return true;
    const title = `${w.title_ar || ""} ${w.title_fr || ""}`.toLowerCase();
    const teacher = `${w.teachers?.profiles?.first_name_ar || ""} ${w.teachers?.profiles?.last_name_ar || ""}`.toLowerCase();
    return title.includes(q.toLowerCase()) || teacher.includes(q.toLowerCase());
  });

  const pendingCount = (data || []).filter((w) => w.status === "pending").length;

  const runApprove = (id: string, approve: boolean) =>
    moderate.mutate(
      { id, approve },
      {
        onSuccess: () => toast.success(approve ? t("admin.workshopApproved") : t("admin.workshopRejected")),
        onError: (e) => toast.error(e.message),
      }
    );

  if (isLoading) return <Skeleton className="h-40 w-full rounded-2xl" />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold tracking-tight text-foreground">{t("admin.workshops")}</h1>
        <div className="relative w-full max-w-xs">
          <Search className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <Input dir="auto" className="ps-9" placeholder={t("common.search")} value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {[
          { value: "all", label: t("common.all") },
          { value: "pending", label: `${t("workshop.statusPending")} (${pendingCount})` },
          { value: "published", label: t("workshop.statusPublished") },
          { value: "rejected", label: t("workshop.statusRejected") },
          { value: "draft", label: t("workshop.statusDraft") },
        ].map((f) => (
          <button
            key={f.value}
            onClick={() => setFilter(f.value)}
            className={`rounded-full px-3 py-1 text-xs font-bold transition ${
              filter === f.value ? "bg-primary text-white" : "bg-slate-100 text-muted hover:bg-primary-50 hover:text-primary"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {workshops.length ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {workshops.map((w) => (
            <div key={w.id} className="card-base flex flex-wrap items-center justify-between gap-4 p-5">
              <div className="flex min-w-0 items-center gap-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-accent-light text-accent-dark">
                  <GraduationCap className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="truncate font-bold text-foreground">{fr ? w.title_fr || w.title_ar : w.title_ar}</p>
                  <p className="text-xs text-muted">
                    {w.teachers?.profiles
                      ? `${w.teachers.profiles.first_name_ar || ""} ${w.teachers.profiles.last_name_ar || ""}`
                      : "—"}{" "}
                    • {formatDate(w.date, i18n.language)}
                  </p>
                  <p className="text-xs text-muted">
                    {w.price > 0 ? `${w.price} DZD` : t("workshop.free")} • {w.capacity} {t("workshop.capacity")}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge kind="workshop" status={w.status} />
                {w.status === "pending" && (
                  <>
                    <Button size="sm" onClick={() => runApprove(w.id, true)}>
                      <Check /> {t("admin.approve")}
                    </Button>
                    <Button size="sm" variant="outline" className="text-danger" onClick={() => runApprove(w.id, false)}>
                      <X /> {t("admin.reject")}
                    </Button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState title={t("common.noData")} />
      )}
    </div>
  );
}