import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Search, SlidersHorizontal, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { OpportunityCard } from "@/components/shared/opportunity-card";
import { EmptyState } from "@/components/shared/empty-state";
import { useOpportunities } from "@/hooks/use-opportunities";
import { useAcademicLevels, useSpecializations, useUniversities } from "@/hooks/use-catalog";
import { WILAYAS, OPPORTUNITY_TYPES } from "@/lib/constants";

export default function Opportunities() {
  const { t, i18n } = useTranslation();
  const fr = i18n.language === "fr";

  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [type, setType] = useState("all");
  const [wilaya, setWilaya] = useState("all");
  const [university, setUniversity] = useState("all");
  const [specialization, setSpecialization] = useState("all");
  const [level, setLevel] = useState("all");
  const [remote, setRemote] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  const { data: universities } = useUniversities();
  const { data: specializations } = useSpecializations();
  const { data: levels } = useAcademicLevels();

  const { data, isLoading, isFetching } = useOpportunities(
    useMemo(
      () => ({
        search: debounced || undefined,
        type,
        wilaya,
        university_id: university === "all" ? undefined : university,
        specialization_id: specialization === "all" ? undefined : specialization,
        academic_level: level === "all" ? undefined : level,
        remote: remote || undefined,
        page: 1,
        pageSize: 12,
      }),
      [debounced, type, wilaya, university, specialization, level, remote]
    )
  );

  const reset = () => {
    setSearch("");
    setDebounced("");
    setType("all");
    setWilaya("all");
    setUniversity("all");
    setSpecialization("all");
    setLevel("all");
    setRemote(false);
  };

  return (
    <div className="container-page py-10">
      <div className="mb-8 text-center">
        <h1 className="text-3xl font-extrabold tracking-tight text-foreground">{t("nav.opportunities")}</h1>
        <p className="mx-auto mt-2 max-w-xl text-sm text-muted">{t("landing.featuresSubtitle")}</p>
      </div>

      <div className="card-base mb-6 flex flex-col gap-3 p-4 md:flex-row md:items-center">
        <div className="relative flex-1">
          <Search className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <Input
            className="ps-9"
            placeholder={t("opp.searchPlaceholder")}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              clearTimeout((window as any).__oppTimer);
              (window as any).__oppTimer = setTimeout(() => setDebounced(e.target.value), 350);
            }}
          />
        </div>
        <Button variant="outline" onClick={() => setShowFilters((s) => !s)}>
          <SlidersHorizontal />
          {t("opp.filtersTitle")}
        </Button>
        <Button variant="secondary" onClick={reset}>
          <Wand2 />
          {t("filters.reset")}
        </Button>
      </div>

      {showFilters && (
        <div className="card-base mb-6 grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-muted">{t("opp.type")}</label>
            <Select value={type} onValueChange={setType}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("common.all")}</SelectItem>
                {OPPORTUNITY_TYPES.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {fr ? o.labelFr : o.labelAr}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-muted">{t("opp.wilaya")}</label>
            <Select value={wilaya} onValueChange={setWilaya}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("common.all")}</SelectItem>
                {WILAYAS.map((w) => (
                  <SelectItem key={w} value={w}>{w}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-muted">{t("opp.university")}</label>
            <Select value={university} onValueChange={setUniversity}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("common.all")}</SelectItem>
                {universities?.map((u) => (
                  <SelectItem key={u.id} value={u.id}>{u.name_ar}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-muted">{t("opp.specialization")}</label>
            <Select value={specialization} onValueChange={setSpecialization}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("common.all")}</SelectItem>
                {specializations?.map((s) => (
                  <SelectItem key={s.id} value={s.id}>{s.name_ar}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-muted">{t("opp.academicLevel")}</label>
            <Select value={level} onValueChange={setLevel}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("common.all")}</SelectItem>
                {levels?.map((l) => (
                  <SelectItem key={l.code} value={l.code}>{fr ? l.label_fr : l.label_ar}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <label className="flex items-center gap-2 self-end pb-2 text-sm font-semibold">
            <input
              type="checkbox"
              checked={remote}
              onChange={(e) => setRemote(e.target.checked)}
              className="h-4 w-4 accent-primary"
            />
            {t("opp.remoteOnly")}
          </label>
        </div>
      )}

      <div>
        <p className="mb-4 flex items-center gap-2 text-sm text-muted">
          {isFetching && <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-primary border-t-transparent" />}
          {data?.count ?? 0} {t("common.results", { defaultValue: "" })}
        </p>
        {isLoading ? (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="card-base h-64 animate-pulse bg-slate-100" />
            ))}
          </div>
        ) : data?.data?.length ? (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {data.data.map((o) => (
              <OpportunityCard key={o.id} opp={o} />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<Search className="h-6 w-6" />}
            title={t("common.noResults")}
            description={t("dash.noOpportunities")}
            action={
              <Button variant="outline" onClick={reset}>
                {t("filters.reset")}
              </Button>
            }
          />
        )}
      </div>
    </div>
  );
}