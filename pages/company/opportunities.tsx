import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Briefcase, Eye, Pencil, PlusCircle, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/status-badge";
import { TypeBadge } from "@/components/shared/status-badge";
import { EmptyState } from "@/components/shared/empty-state";
import { LoadingScreen } from "@/components/shared/loading-screen";
import { useAuth } from "@/hooks/use-auth";
import { useCompanyOpportunities } from "@/hooks/use-opportunities";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function CompanyOpportunities() {
  const { t, i18n } = useTranslation();
  const fr = i18n.language === "fr";
  const { profile } = useAuth();
  const { data, isLoading } = useCompanyOpportunities(profile?.id);

  const opps = data || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold tracking-tight text-foreground">{t("nav.myOpportunities")}</h1>
        <Button asChild size="sm">
          <Link to="/company/opportunities/new">
            <PlusCircle />
            {t("nav.newOpportunity")}
          </Link>
        </Button>
      </div>

      {isLoading ? (
        <LoadingScreen />
      ) : opps.length === 0 ? (
        <EmptyState
          icon={<Briefcase className="h-6 w-6" />}
          title={t("dash.noOpportunities")}
          action={
            <Button asChild>
              <Link to="/company/opportunities/new">{t("nav.newOpportunity")}</Link>
            </Button>
          }
        />
      ) : (
        <Tabs defaultValue="all">
          <TabsList>
            <TabsTrigger value="all">{t("common.all")}</TabsTrigger>
            <TabsTrigger value="pending">{t("opp.pending")}</TabsTrigger>
            <TabsTrigger value="active">{t("opp.active")}</TabsTrigger>
            <TabsTrigger value="rejected">{t("opp.rejected")}</TabsTrigger>
            <TabsTrigger value="draft">{t("opp.draft")}</TabsTrigger>
            <TabsTrigger value="closed">{t("opp.closed")}</TabsTrigger>
            <TabsTrigger value="filled">{t("opp.filled")}</TabsTrigger>
          </TabsList>
          {["all", "pending", "active", "rejected", "draft", "closed", "filled"].map((st) => {
            const rows = st === "all" ? opps : opps.filter((o: any) => o.status === st);
            return (
              <TabsContent key={st} value={st}>
                <div className="space-y-3">
                  {rows.length === 0 ? (
                    <EmptyState title={t("dash.noOpportunities")} />
                  ) : (
                    rows.map((o: any) => (
                      <div key={o.id} className="card-base flex flex-wrap items-center justify-between gap-4 p-5">
                        <div className="flex min-w-0 items-center gap-4">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary">
                            <Briefcase className="h-5 w-5" />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-bold text-foreground">
                              {fr ? o.title_fr || o.title_ar : o.title_ar}
                            </p>
                            <div className="mt-1 flex items-center gap-2 text-xs text-muted">
                              <TypeBadge type={o.type} />
                              <Eye className="h-3.5 w-3.5" /> {o.views}
                              <Users className="h-3.5 w-3.5" /> {t("opp.applicationsCount", { count: 0 })}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <StatusBadge kind="opportunity" status={o.status} />
                          <Button asChild size="icon" variant="ghost">
                            <Link to={`/company/opportunities/${o.id}/edit`}><Pencil /></Link>
                          </Button>
                          <Button asChild size="sm" variant="outline">
                            <Link to={`/company/opportunities/${o.id}/applicants`}>{t("nav.applicants")}</Link>
                          </Button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </TabsContent>
            );
          })}
        </Tabs>
      )}
    </div>
  );
}