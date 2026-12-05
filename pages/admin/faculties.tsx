import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Library, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { useDeleteFaculty, useFaculties, useSaveFaculty, useUniversities } from "@/hooks/use-catalog";
import type { Faculty } from "@/lib/database.types";

export default function AdminFaculties() {
  const { t } = useTranslation();
  const { data: universities } = useUniversities();
  const { data, isLoading } = useFaculties(undefined);
  const save = useSaveFaculty();
  const del = useDeleteFaculty();
  const [editing, setEditing] = useState<Faculty | null>(null);
  const [open, setOpen] = useState(false);
  const [toDelete, setToDelete] = useState<string | null>(null);

  const [uniId, setUniId] = useState("");
  const [nameAr, setNameAr] = useState("");
  const [nameFr, setNameFr] = useState("");

  const openModal = (f: Faculty | null) => {
    setEditing(f);
    setUniId(f?.university_id || "");
    setNameAr(f?.name_ar || "");
    setNameFr(f?.name_fr || "");
    setOpen(true);
  };

  const submit = () => {
    if (!nameAr.trim()) return toast.error(t("form.requiredField"));
    save.mutate(
      { id: editing?.id, university_id: uniId, name_ar: nameAr, name_fr: nameFr || null } as Faculty,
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
        <h1 className="text-2xl font-extrabold tracking-tight text-foreground">{t("nav.faculties")}</h1>
        <Button size="sm" onClick={() => openModal(null)}>
          <Plus /> {t("admin.facultyNameAr")}
        </Button>
      </div>

      {data?.length ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((f) => {
            const uni = universities?.find((u) => u.id === f.university_id);
            return (
              <div key={f.id} className="card-base space-y-3 p-5">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-accent-light text-accent-dark">
                    <Library className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-bold text-foreground">{f.name_ar}</p>
                    <p className="truncate text-xs text-muted">{uni?.name_ar || "—"}</p>
                  </div>
                </div>
                <div className="flex justify-end gap-1 border-t border-slate-50 pt-3">
                  <Button size="icon" variant="ghost" onClick={() => openModal(f)}>
                    <Pencil />
                  </Button>
                  <Button size="icon" variant="ghost" className="text-danger" onClick={() => setToDelete(f.id)}>
                    <Trash2 />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <EmptyState icon={<Library className="h-6 w-6" />} title={t("common.noData")} />
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? t("admin.facultyNameAr") : t("admin.facultyNameAr")}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>{t("opp.university")} *</Label>
              <Select value={uniId} onValueChange={setUniId}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {universities?.map((u) => (
                    <SelectItem key={u.id} value={u.id}>{u.name_ar}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>{t("admin.facultyNameAr")} *</Label>
              <Input value={nameAr} onChange={(e) => setNameAr(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>{t("workshop.titleFr")}</Label>
              <Input dir="auto" value={nameFr} onChange={(e) => setNameFr(e.target.value)} />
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