import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Layers, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { useAcademicLevels, useDeleteLevel, useSaveLevel } from "@/hooks/use-catalog";
import type { AcademicLevel } from "@/lib/database.types";

export default function AdminLevels() {
  const { t } = useTranslation();
  const { data, isLoading } = useAcademicLevels();
  const save = useSaveLevel();
  const del = useDeleteLevel();
  const [editing, setEditing] = useState<AcademicLevel | null>(null);
  const [open, setOpen] = useState(false);
  const [toDelete, setToDelete] = useState<string | null>(null);

  const [code, setCode] = useState("");
  const [labelAr, setLabelAr] = useState("");
  const [labelFr, setLabelFr] = useState("");
  const [sortOrder, setSortOrder] = useState("0");

  const openModal = (l: AcademicLevel | null) => {
    setEditing(l);
    setCode(l?.code || "");
    setLabelAr(l?.label_ar || "");
    setLabelFr(l?.label_fr || "");
    setSortOrder(String(l?.sort_order ?? 0));
    setOpen(true);
  };

  const submit = () => {
    if (!code.trim() || !labelAr.trim()) return toast.error(t("form.requiredField"));
    save.mutate(
      { id: editing?.id, code, label_ar: labelAr, label_fr: labelFr || null, sort_order: Number(sortOrder) || 0 } as AcademicLevel,
      {
        onSuccess: () => {
          toast.success(t("common.savedSuccessfully"));
          setOpen(false);
        },
        onError: (e) => toast.error(e.message),
      }
    );
  };

  if (isLoading) return <Skeleton className="h-40 w-full rounded-2xl" />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold tracking-tight text-foreground">{t("nav.levels")}</h1>
        <Button size="sm" onClick={() => openModal(null)}>
          <Plus /> {t("nav.levels")}
        </Button>
      </div>

      {data?.length ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((l) => (
            <div key={l.id} className="card-base flex flex-wrap items-center justify-between gap-3 p-5">
              <div className="min-w-0">
                <p className="font-bold text-foreground">{l.label_ar}</p>
                <p className="text-xs text-muted">{l.label_fr} • {l.sort_order}</p>
              </div>
              <div className="flex shrink-0 gap-1">
                <Button size="icon" variant="ghost" onClick={() => openModal(l)}>
                  <Pencil />
                </Button>
                <Button size="icon" variant="ghost" className="text-danger" onClick={() => setToDelete(l.id)}>
                  <Trash2 />
                </Button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState icon={<Layers className="h-6 w-6" />} title={t("common.noData")} />
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? t("nav.levels") : t("nav.levels")}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Code *</Label>
                <Input dir="ltr" value={code} onChange={(e) => setCode(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>{t("nav.levels")} (sort) *</Label>
                <Input type="number" dir="ltr" value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>{t("admin.specNameAr")} *</Label>
              <Input value={labelAr} onChange={(e) => setLabelAr(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>{t("workshop.titleFr")}</Label>
              <Input dir="auto" value={labelFr} onChange={(e) => setLabelFr(e.target.value)} />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setOpen(false)}>{t("common.cancel")}</Button>
              <Button onClick={submit} loading={save.isPending}>{t("common.save")}</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!toDelete}
        onOpenChange={(o) => !o && setToDelete(null)}
        title={t("common.sureDelete")}
        confirmText={t("common.delete")}
        loading={del.isPending}
        onConfirm={() =>
          toDelete &&
          del.mutate(toDelete, {
            onSuccess: () => toast.success(t("common.deletedSuccessfully")),
            onError: (e) => toast.error(e.message),
          })
        }
      />
    </div>
  );
}