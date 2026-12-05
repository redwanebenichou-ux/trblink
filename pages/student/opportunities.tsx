import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { OpportunityCard } from "@/components/shared/opportunity-card";
import { SaveButton } from "@/components/shared/save-button";
import { EmptyState } from "@/components/shared/empty-state";
import { useAuth } from "@/hooks/use-auth";
import { useOpportunities, useSavedOpportunities } from "@/hooks/use-opportunities";
import { useAcademicLevels, useSpecializations } from "@/hooks/use-catalog";
import { WILAYAS } from "@/lib/constants";

export default function StudentOpportunities() {
  const { t, i18n } = useTranslation();
  const fr = i18n.language === "fr";
  const { profile } = useAuth();
  const studentId = profile?.id;

  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [type, setType] = useState("all");
  const [wilaya, setWilaya] = useState("all");
  const [spec, setSpec] = useState("all");
  const [level, setLevel] = useState("all");

  const { data: specializations } = useSpecializations();
  const { data: levels } = useAcademicLevels();
  const { data: saved } = useSavedOpportunities(studentId);
  const savedSet = useMemo(
    () => new Set((saved || []).map((s) => s.opportunity_id)),
    [saved]
  );

  const { data, isLoading } = useOpportunities(
    useMemo(
      () => ({
        search: debounced || undefined,
        type,
        wilaya,
        specialization_id: spec === "all" ? undefined : spec,
        academic_level: level === "all" ? undefined : level,
        pageSize: 12,
      }),
      [debounced, type, wilaya, spec, level]
    )
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold tracking-tight text-foreground">{t("nav.internships")}</h1>
        <div className="relative w-full max-w-xs">
          <Search className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <Input
            className="ps-9"
            placeholder={t("opp.searchPlaceholder")}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              clearTimeout((window as any).__sTimer);
              (window as any).__sTimer = setTimeout(() => setDebounced(e.target.value), 350);
            }}
          />
        </div>
      </div>

      <div className="card-base grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-4">
        <Select value={type} onValueChange={setType}>
          <SelectTrigger><SelectValue placeholder={t("opp.type")} /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("common.all")}</SelectItem>
            <SelectItem value="internship">{t("opp.internship")}</SelectItem>
            <SelectItem value="job">{t("opp.job")}</SelectItem>
          </SelectContent>
        </Select>
        <Select value={wilaya} onValueChange={setWilaya}>
          <SelectTrigger><SelectValue placeholder={t("opp.wilaya")} /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("common.all")}</SelectItem>
            {WILAYAS.map((w) => (
              <SelectItem key={w} value={w}>{w}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={spec} onValueChange={setSpec}>
          <SelectTrigger><SelectValue placeholder={t("opp.specialization")} /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("common.all")}</SelectItem>
            {specializations?.map((s) => (
              <SelectItem key={s.id} value={s.id}>{s.name_ar}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={level} onValueChange={setLevel}>
          <SelectTrigger><SelectValue placeholder={t("opp.academicLevel")} /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("common.all")}</SelectItem>
            {levels?.map((l) => (
              <SelectItem key={l.code} value={l.code}>{fr ? l.label_fr : l.label_ar}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="card-base h-64 animate-pulse bg-slate-100" />
          ))}
        </div>
      ) : data?.data?.length ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {data.data.map((o) => {
            const isSaved = savedSet.has(o.id);
            return (
              <div key={o.id} className="relative">
                <div className="absolute end-3 top-3 z-10">
                  <SaveButton opportunityId={o.id} isSaved={isSaved} />
                </div>
                <OpportunityCard opp={{ ...o, is_saved: isSaved }} />
              </div>
            );
          })}
        </div>
      ) : (
        <EmptyState title={t("dash.noOpportunities")} />
      )}
    </div>
  );
}