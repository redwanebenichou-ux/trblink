import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Building2, Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { StatusBadge } from "@/components/shared/status-badge";
import { useCompanies, useCreateCompany } from "@/hooks/use-admin";
import { useSetUserStatus } from "@/hooks/use-admin";
import { formatDate } from "@/lib/utils";

export default function AdminCompanies() {
  const { t, i18n } = useTranslation();
  const { data, isLoading } = useCompanies();
  const create = useCreateCompany();
  const setStatus = useSetUserStatus();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const rows = (data || []).filter((c) => {
    if (!q) return true;
    return c.company_name.toLowerCase().includes(q.toLowerCase()) ||
      (c.profiles?.email || "").toLowerCase().includes(q.toLowerCase());
  });

  const submit = () => {
    if (!name.trim() || !email.trim() || password.length < 6) {
      return toast.error(t("form.requiredField"));
    }
    create.mutate(
      { email, password, company_name: name },
      {
        onSuccess: () => {
          toast.success(t("admin.credentialsGenerated"));
          setOpen(false);
          setName("");
          setEmail("");
          setPassword("");
        },
        onError: (e) => toast.error(e.message),
      }
    );
  };

  if (isLoading) return <Skeleton className="h-40 w-full rounded-2xl" />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold tracking-tight text-foreground">{t("admin.companies")}</h1>
        <div className="flex items-center gap-2">
          <div className="relative w-full max-w-xs">
            <Search className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <Input dir="auto" className="ps-9" placeholder={t("common.search")} value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <Button size="sm" onClick={() => setOpen(true)}>
            <Plus /> {t("admin.createCompany")}
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map((c) => (
          <div key={c.id} className="card-base space-y-3 p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary-50 font-extrabold text-primary">
                {c.company_name.slice(0, 2).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="truncate font-bold text-foreground">{c.company_name}</p>
                <p className="truncate text-xs text-muted" dir="ltr">{c.profiles?.email}</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
              {c.domain ? <Badge variant="outline">{c.domain}</Badge> : null}
              {c.wilaya ? <Badge variant="outline">{c.wilaya}</Badge> : null}
              {c.website ? <Badge variant="outline" dir="ltr">{c.website.replace("https://", "")}</Badge> : null}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-50 pt-3">
              <StatusBadge kind="profile" status={c.status} />
              <span className="text-[11px] text-muted">{formatDate(c.created_at, i18n.language)}</span>
            </div>
            <Button
              size="sm"
              variant="outline"
              className="w-full"
              onClick={() =>
                setStatus.mutate(
                  { userId: c.id, status: c.status === "active" ? "inactive" : "active" },
                  { onError: (e) => toast.error(e.message) }
                )
              }
            >
              {c.status === "active" ? t("admin.deactivate") : t("admin.activate")}
            </Button>
          </div>
        ))}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Building2 className="h-5 w-5 text-primary" />
              {t("admin.createCompanyTitle")}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>{t("admin.companyName")} *</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>{t("admin.companyEmail")} *</Label>
              <Input dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>{t("admin.companyPassword")} *</Label>
              <Input dir="ltr" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setOpen(false)}>{t("common.cancel")}</Button>
              <Button onClick={submit} loading={create.isPending}>
                {t("admin.generateCredentials")}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}