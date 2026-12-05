import { useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { CalendarDays, Pencil, Plus, Trash2, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/status-badge";
import { EmptyState } from "@/components/shared/empty-state";
import { LoadingScreen } from "@/components/shared/loading-screen";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { useAuth } from "@/hooks/use-auth";
import { useDeleteWorkshop, useWorkshops } from "@/hooks/use-workshops";
import { formatDate } from "@/lib/utils";
import { getWorkshopPricing } from "@/lib/workshop-pricing";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function TeacherWorkshops() {
  const { t, i18n } = useTranslation();
  const fr = i18n.language === "fr";
  const { profile } = useAuth();
  const uid = profile?.id;
  const { data, isLoading } = useWorkshops(undefined, uid);
  const deleteW = useDeleteWorkshop();
  const [toDelete, setToDelete] = useState<string | null>(null);

  const workshops = data || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold tracking-tight text-foreground">{t("nav.myWorkshops")}</h1>
        <Button asChild size="sm">
          <Link to="/teacher/workshops/new">
            <Plus />
            {t("nav.newWorkshop")}
          </Link>
        </Button>
      </div>

      {isLoading ? (
        <LoadingScreen />
      ) : workshops.length === 0 ? (
        <EmptyState
          icon={<CalendarDays className="h-6 w-6" />}
          title={t("dash.noWorkshops")}
          action={
            <Button asChild>
              <Link to="/teacher/workshops/new">{t("nav.newWorkshop")}</Link>
            </Button>
          }
        />
      ) : (
        <Tabs defaultValue="all">
          <TabsList>
            <TabsTrigger value="all">{t("common.all")}</TabsTrigger>
            <TabsTrigger value="pending">{t("workshop.statusPending")}</TabsTrigger>
            <TabsTrigger value="published">{t("workshop.statusPublished")}</TabsTrigger>
            <TabsTrigger value="rejected">{t("workshop.statusRejected")}</TabsTrigger>
            <TabsTrigger value="draft">{t("workshop.statusDraft")}</TabsTrigger>
          </TabsList>

          {["all", "pending", "published", "rejected", "draft"].map((st) => {
            const rows = st === "all" ? workshops : workshops.filter((w) => w.status === st);
            return (
              <TabsContent key={st} value={st}>
                <div className="space-y-3">
                  {rows.length === 0 ? (
                    <EmptyState title={t("dash.noWorkshops")} />
                  ) : (
                    rows.map((w) => (
                      <div key={w.id} className="card-base flex flex-wrap items-center justify-between gap-4 p-5">
                        <div className="flex min-w-0 items-center gap-4">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-accent-light text-accent-dark">
                            <Users className="h-5 w-5" />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-bold text-foreground">
                              {fr ? w.title_fr || w.title_ar : w.title_ar}
                            </p>
                            <p className="text-xs text-muted">
                              {formatDate(w.date, i18n.language)} • {w.capacity} {t("workshop.capacity")} •{" "}
                              {getWorkshopPricing(w).isFree ? t("workshop.free") : `${getWorkshopPricing(w).price} DZD`}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <StatusBadge kind="workshop" status={w.status} />
                          <Button asChild size="icon" variant="ghost">
                            <Link to={`/teacher/workshops/${w.id}/edit`}>
                              <Pencil />
                            </Link>
                          </Button>
                          <Button size="icon" variant="ghost" className="text-danger" onClick={() => setToDelete(w.id)}>
                            <Trash2 />
                          </Button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </TabsContent>
            );
          })}
        </Tabs>
      )}

      <ConfirmDialog
        open={!!toDelete}
        onOpenChange={(o) => !o && setToDelete(null)}
        onConfirm={() => {
          if (!toDelete) return;
          deleteW.mutate(toDelete, { onSuccess: () => toast.success(t("common.deletedSuccessfully")) });
        }}
        title={t("common.sureCancel")}
        confirmText={t("common.delete")}
        loading={deleteW.isPending}
      />
    </div>
  );
}