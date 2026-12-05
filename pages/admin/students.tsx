import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowUpRight, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useStudents } from "@/hooks/use-admin";
import { useState } from "react";

export default function AdminStudents() {
  const { t, i18n } = useTranslation();
  const fr = i18n.language === "fr";
  const { data, isLoading } = useStudents();
  const [q, setQ] = useState("");

  const rows = (data || []).filter((s) => {
    if (!q) return true;
    const name = `${s.profiles?.first_name_ar || ""} ${s.profiles?.last_name_ar || ""}`.toLowerCase();
    const oname = `${s.profiles?.first_name_lat || ""} ${s.profiles?.last_name_lat || ""}`.toLowerCase();
    return name.includes(q.toLowerCase()) || oname.includes(q.toLowerCase()) ||
      (s.profiles?.email || "").toLowerCase().includes(q.toLowerCase()) ||
      (s.registration_number || "").toLowerCase().includes(q.toLowerCase());
  });

  if (isLoading) return <Skeleton className="h-40 w-full rounded-2xl" />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold tracking-tight text-foreground">{t("admin.students")}</h1>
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
              <TableHead>{t("opp.university")}</TableHead>
              <TableHead>{t("opp.specialization")}</TableHead>
              <TableHead>{t("opp.academicLevel")}</TableHead>
              <TableHead>GPA</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((s) => (
              <TableRow key={s.id}>
                <TableCell className="font-bold text-foreground">
                  {s.profiles ? `${s.profiles.first_name_ar || ""} ${s.profiles.last_name_ar || ""}` : "—"}
                  {s.registration_number && <p className="text-xs font-normal text-muted" dir="ltr">{s.registration_number}</p>}
                </TableCell>
                <TableCell className="text-muted">{s.universities?.name_ar || "—"}</TableCell>
                <TableCell className="text-muted">{s.specializations?.name_ar || "—"}</TableCell>
                <TableCell className="text-muted">{s.academic_levels ? (fr ? s.academic_levels.label_fr : s.academic_levels.label_ar) : "—"}</TableCell>
                <TableCell className="text-muted">{s.gpa ?? "—"}</TableCell>
                <TableCell>
                  <Link to="/admin/users" className="inline-flex items-center gap-1 text-xs font-bold text-primary">
                    {t("admin.viewProfile")} <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}