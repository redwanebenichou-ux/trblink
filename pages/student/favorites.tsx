import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/empty-state";
import { LoadingScreen } from "@/components/shared/loading-screen";
import { OpportunityCard } from "@/components/shared/opportunity-card";
import { SaveButton } from "@/components/shared/save-button";
import { useAuth } from "@/hooks/use-auth";
import { useSavedOpportunities } from "@/hooks/use-opportunities";

export default function StudentFavorites() {
  const { t, i18n } = useTranslation();
  const fr = i18n.language === "fr";
  const { profile } = useAuth();
  const { data, isLoading } = useSavedOpportunities(profile?.id);

  const favorites = (data || []).filter((s) => !!s.opportunities);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold tracking-tight text-foreground">{t("nav.favorites")}</h1>

      {isLoading ? (
        <LoadingScreen />
      ) : !favorites.length ? (
        <EmptyState
          icon={<Heart className="h-6 w-6" />}
          title={t("dash.noOpportunities")}
          action={
            <Button asChild>
              <Link to="/student/opportunities">{t("opp.viewDetails")}</Link>
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {favorites.map((f) => {
            const opp = f.opportunities!;
            void fr;
            return (
              <div key={f.opportunity_id} className="relative">
                <div className="absolute end-3 top-3 z-10">
                  <SaveButton opportunityId={f.opportunity_id} isSaved />
                </div>
                <OpportunityCard opp={opp} isSaved />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}