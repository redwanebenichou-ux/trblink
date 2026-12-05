import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Check, Eye, FileText, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { StatusBadge } from "@/components/shared/status-badge";
import { useSetTeacherStatus, useTeachers } from "@/hooks/use-admin";
import { storageUrl } from "@/lib/supabase";
import { downloadUrl } from "@/lib/utils";

export default function AdminTeachers() {
  const { t } = useTranslation();
  const { data, isLoading } = useTeachers();
  const setStatus = useSetTeacherStatus();
  const [q, setQ] = useState("");
  const [rejecting, setRejecting] = useState<string | null>(null);
  const [reason, setReason] = useState("");

  const rows = (data || []).filter((tch) => {
    if (!q) return true;
    return `${tch.profiles?.first_name_ar || ""} ${tch.profiles?.last_name_ar || ""}`.includes(q) ||
      (tch.profiles?.email || "").toLowerCase().includes(q.toLowerCase()) ||
      (tch.professional_card_number || "").includes(q);
  });

  const pending = rows.filter((r) => r.status === "pending");

  const act = (teacherId: string, status: string) => {
    setStatus.mutate(
      { teacherId, status, reason: status === "rejected" ? reason : undefined },
      {
        onSuccess: () => {
          toast.success(status === "active" ? t("admin.approved") : t("admin.rejected"));
          setRejecting(null);
          setReason("");
        },
        onError: (e) => toast.error(e.message),
      }
    );
  };

  if (isLoading) return <Skeleton className="h-40 w-full rounded-2xl" />;

  const cards = (list: typeof rows) =>
    list.map((tch) => (
      <div key={tch.id} className="card-base flex flex-wrap items-center justify-between gap-4 p-5">
        <div className="flex min-w-0 items-center gap-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-accent-light text-accent-dark">
            <FileText className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="truncate font-bold text-foreground">
              {tch.profiles ? `${tch.profiles.first_name_ar || ""} ${tch.profiles.last_name_ar || ""}` : "—"}
            </p>
            <p className="text-xs text-muted" dir="ltr">{tch.profiles?.email}</p>
            <p className="text-xs text-muted">
              {tch.universities?.name_ar || "—"} • {tch.specializations?.name_ar || "—"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {tch.status === "pending" ? (
            <>
              <Button size="sm" onClick={() => act(tch.id, "active")} loading={setStatus.isPending}>
                <Check /> {t("admin.approve")}
              </Button>
              <Button size="sm" variant="outline" className="text-danger" onClick={() => setRejecting(tch.id)}>
                <X /> {t("admin.reject")}
              </Button>
            </>
          ) : (
            <>
              <StatusBadge kind="profile" status={tch.status} />
              {tch.status === "active" && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => act(tch.id, "inactive")}
                  loading={setStatus.isPending}
                >
                  {t("admin.deactivate")}
                </Button>
              )}
            </>
          )}
          {tch.verification_doc_url && (
            <Button size="icon" variant="ghost" title={t("auth.verificationDoc")} onClick={() => downloadUrl(storageUrl(tch.verification_doc_url), t("auth.verificationDoc"))}>
              <Eye />
            </Button>
          )}
        </div>
      </div>
    ));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
          {t("admin.teachers")}
          {pending.length > 0 && <Badge variant="warning" className="ms-2">{pending.length}</Badge>}
        </h1>
        <div className="relative w-full max-w-xs">
          <Search className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <Input dir="auto" className="ps-9" placeholder={t("common.search")} value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      </div>

      {pending.length > 0 && (
        <section>
          <h2 className="mb-3 text-base font-bold text-foreground">{t("admin.pendingTeacherAccounts")}</h2>
          <div className="space-y-3">{cards(pending)}</div>
        </section>
      )}
      <section>
        <h2 className="mb-3 text-base font-bold text-foreground">{t("common.all")}</h2>
        <div className="space-y-3">{cards(rows.filter((r) => r.status !== "pending"))}</div>
      </section>

      <Dialog open={!!rejecting} onOpenChange={(o) => !o && setRejecting(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("admin.rejectionReason")}</DialogTitle>
          </DialogHeader>
          <Textarea
            rows={3}
            dir="auto"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={t("admin.rejectionReason")}
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setRejecting(null)}>{t("common.cancel")}</Button>
            <Button
              variant="destructive"
              loading={setStatus.isPending}
              onClick={() => rejecting && act(rejecting, "rejected")}
            >
              <X /> {t("admin.reject")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}