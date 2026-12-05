import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Landmark, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { useDeleteUniversity, useSaveUniversity, useUniversities } from "@/hooks/use-catalog";
import type { University } from "@/lib/database.types";

export default function AdminUniversities() {
  const { t } = useTranslation();
  const { data, isLoading } = useUniversities();
  const save = useSaveUniversity();
  const del = useDeleteUniversity();
  const [editing, setEditing] = useState<University | null>(null);
  const [open, setOpen] = useState(false);
  const [toDelete, setToDelete] = useState<string | null>(null);

  const [nameAr, setNameAr] = useState("");
  const [nameFr, setNameFr] = useState("");
  const [nameLat, setNameLat] = useState("");
  const [code, setCode] = useState("");

  const openModal = (u: University | null) => {
    setEditing(u);
    setNameAr(u?.name_ar || "");
    setNameFr(u?.name_fr || "");
    setNameLat(u?.name_lat || "");
    setCode(u?.code || "");
    setOpen(true);
  };

  const submit = () => {
    if (!nameAr.trim()) return toast.error(t("form.requiredField"));
    save.mutate(
      { id: editing?.id, name_ar: nameAr, name_fr: nameFr || null, name_lat: nameLat || null, code: code || null } as University,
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
        <h1 className="text-2xl font-extrabold tracking-tight text-foreground">{t("nav.universities")}</h1>
        <Button size="sm" onClick={() => openModal(null)}>
          <Plus /> {t("admin.newUniversity")}
        </Button>
      </div>

      {data?.length ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((u) => (
            <div key={u.id} className="card-base space-y-3 p-5">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary">
                  <Landmark className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="truncate font-bold text-foreground">{u.name_ar}</p>
                  <p className="truncate text-xs text-muted">
                    {u.name_fr || "—"}{u.code ? ` • ${u.code}` : ""}
                  </p>
                </div>
              </div>
              <div className="flex justify-end gap-1 border-t border-slate-50 pt-3">
                <Button size="icon" variant="ghost" onClick={() => openModal(u)}>
                  <Pencil />
                </Button>
                <Button size="icon" variant="ghost" className="text-danger" onClick={() => setToDelete(u.id)}>
                  <Trash2 />
                </Button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState icon={<Landmark className="h-6 w-6" />} title={t("common.noData")} />
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? t("admin.facultyNameAr") : t("admin.newUniversity")}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>{t("admin.universityNameAr")} *</Label>
              <Input value={nameAr} onChange={(e) => setNameAr(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>{t("workshop.titleFr")}</Label>
              <Input dir="auto" value={nameFr} onChange={(e) => setNameFr(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Latin</Label>
              <Input dir="ltr" value={nameLat} onChange={(e) => setNameLat(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Code</Label>
              <Input dir="ltr" value={code} onChange={(e) => setCode(e.target.value)} />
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