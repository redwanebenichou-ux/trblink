import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Ban, Check, Search, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useDeleteUser, useSetUserStatus, useUsers } from "@/hooks/use-admin";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { formatDate } from "@/lib/utils";

const ROLE_COLORS: Record<string, string> = {
  admin: "bg-danger-light text-danger",
  student: "bg-blue-100 text-blue-700",
  teacher: "bg-accent-light text-accent-dark",
  company: "bg-primary-50 text-primary",
};

const ROLE_LABELS = {
  admin: "Admin",
  student: "طالب / Étudiant",
  teacher: "أستاذ / Enseignant",
  company: "مؤسسة / Entreprise",
} as const;

export default function AdminUsers() {
  const { t } = useTranslation();
  const { data, isLoading } = useUsers();
  const setStatus = useSetUserStatus();
  const deleteUser = useDeleteUser();
  const [q, setQ] = useState("");
  const [toDelete, setToDelete] = useState<string | null>(null);

  const rows = (data || []).filter((u) => {
    if (!q) return true;
    return (u.email || "").toLowerCase().includes(q.toLowerCase()) ||
      `${u.first_name_ar || ""} ${u.last_name_ar || ""}`.toLowerCase().includes(q.toLowerCase());
  });

  if (isLoading) return <Skeleton className="h-40 w-full rounded-2xl" />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold tracking-tight text-foreground">{t("nav.users")}</h1>
        <div className="relative w-full max-w-xs">
          <Search className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <Input dir="auto" className="ps-9" placeholder={t("common.search")} value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      </div>

      <div className="card-base overflow-x-auto p-2">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("common.name")}</TableHead>
              <TableHead>{t("auth.email")}</TableHead>
              <TableHead>{t("admin.role")}</TableHead>
              <TableHead>{t("admin.status")}</TableHead>
              <TableHead>{t("admin.issueDate")}</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((u) => (
              <TableRow key={u.id}>
                <TableCell className="font-bold text-foreground">
                  {u.first_name_ar || u.first_name_lat || "—"} {u.last_name_ar || u.last_name_lat || ""}
                </TableCell>
                <TableCell dir="ltr" className="text-muted">{u.email || "—"}</TableCell>
                <TableCell>
                  <Badge className={ROLE_COLORS[u.role]}>{ROLE_LABELS[u.role]}</Badge>
                </TableCell>
                <TableCell>
                  <Badge variant={u.status === "active" ? "success" : u.status === "pending" ? "warning" : "muted"}>
                    {t(`admin.${u.status === "active" ? "active" : "inactive"}`)}
                  </Badge>
                </TableCell>
                <TableCell className="text-muted">{formatDate(u.created_at, "ar")}</TableCell>
                <TableCell>
                  <div className="flex items-center justify-end gap-1">
                    <Button
                      size="icon"
                      variant="ghost"
                      title={u.status === "active" ? t("admin.deactivate") : t("admin.activate")}
                      onClick={() =>
                        setStatus.mutate(
                          { userId: u.id, status: u.status === "active" ? "inactive" : "active" },
                          { onError: (e) => toast.error(e.message) }
                        )
                      }
                    >
                      {u.status === "active" ? <Ban /> : <Check />}
                    </Button>
                    <Button size="icon" variant="ghost" className="text-danger" onClick={() => setToDelete(u.id)} title={t("common.delete")}>
                      <Trash2 />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <ConfirmDialog
        open={!!toDelete}
        onOpenChange={(o) => !o && setToDelete(null)}
        title={t("common.sureDelete")}
        confirmText={t("common.delete")}
        loading={deleteUser.isPending}
        onConfirm={() =>
          toDelete &&
          deleteUser.mutate(toDelete, {
            onSuccess: () => toast.success(t("common.deletedSuccessfully")),
            onError: (e) => toast.error(e.message),
          })
        }
      />
    </div>
  );
}