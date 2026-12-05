import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { CalendarClock, Heart, MapPin, Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TypeBadge } from "@/components/shared/status-badge";
import { timeAgo } from "@/lib/utils";
import type { OpportunityWithCompany } from "@/lib/database.types";

export function OpportunityCard({
  opp,
  isSaved,
  onToggleSave,
}: {
  opp: OpportunityWithCompany;
  isSaved?: boolean;
  onToggleSave?: () => void;
}) {
  const { t, i18n } = useTranslation();
  const fr = i18n.language === "fr";
  const title = fr ? opp.title_fr || opp.title_ar : opp.title_ar;
  const spec = opp.specializations ? (fr ? opp.specializations.name_fr || opp.specializations.name_ar : opp.specializations.name_ar) : null;

  return (
    <div className="card-base group flex flex-col p-5 transition-all hover:-translate-y-0.5 hover:shadow-pop">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-primary-50 text-primary">
            {opp.companies?.logo_url ? (
              <img src={opp.companies.logo_url} alt="" className="h-full w-full object-cover" />
            ) : (
              <span className="text-xs font-extrabold">
                {opp.companies?.company_name?.slice(0, 2).toUpperCase() || "TR"}
              </span>
            )}
          </div>
          <div>
            <p className="text-xs font-medium text-muted">{opp.companies?.company_name}</p>
            <TypeBadge type={opp.type} />
          </div>
        </div>
        {onToggleSave && (
          <button
            onClick={onToggleSave}
            className="rounded-full p-1.5 transition hover:bg-danger-light"
            aria-label={t("opp.save")}
          >
            <Heart
              className={`h-4.5 w-4.5 ${isSaved ? "fill-danger text-danger" : "text-muted hover:text-danger"}`}
            />
          </button>
        )}
      </div>

      <Link to={`/opportunities/${opp.id}`} className="mt-4">
        <h3 className="line-clamp-2 text-base font-bold text-foreground transition-colors group-hover:text-primary">
          {title}
        </h3>
      </Link>

      <div className="mt-3 space-y-1.5 text-xs text-muted">
        <div className="flex items-center gap-1.5">
          <MapPin className="h-3.5 w-3.5" />
          <span>{opp.remote ? t("opp.remote") : opp.location || opp.wilaya || "—"}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <Clock className="h-3.5 w-3.5" />
          <span>
            {opp.type === "internship"
              ? opp.duration_months
                ? t("opp.durationMonths", { count: opp.duration_months })
                : "—"
              : t("opp.job")}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <CalendarClock className="h-3.5 w-3.5" />
          <span>{timeAgo(opp.published_at, i18n.language)}</span>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        {spec && <Badge variant="outline">{spec}</Badge>}
        {opp.remote && <Badge variant="info">{t("opp.remote")}</Badge>}
        {opp.academic_level && (
          <Badge variant="muted">
            {fr ? opp.academic_levels?.label_fr : opp.academic_levels?.label_ar}
          </Badge>
        )}
      </div>

      <div className="mt-4 flex items-center gap-2 border-t border-slate-50 pt-4">
        <Button asChild size="sm" variant="default" className="flex-1">
          <Link to={`/opportunities/${opp.id}`}>{t("opp.viewDetails")}</Link>
        </Button>
      </div>
    </div>
  );
}