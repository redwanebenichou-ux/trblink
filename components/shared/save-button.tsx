import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Heart } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useSaveOpportunity } from "@/hooks/use-opportunities";

export function SaveButton({ opportunityId, isSaved }: { opportunityId: string; isSaved?: boolean }) {
  const { t } = useTranslation();
  const { session } = useAuth();
  const mutation = useSaveOpportunity(opportunityId);

  const onClick = () => {
    if (!session) {
      toast.info(t("nav.login"));
      return;
    }
    mutation.mutate(!isSaved, {
      onSuccess: () => toast.success(isSaved ? t("opp.save") : t("opp.saved")),
      onError: (e) => toast.error(e.message),
    });
  };

  return (
    <button
      onClick={onClick}
      className="rounded-full p-1.5 transition hover:bg-danger-light"
      aria-label={t("opp.save")}
      disabled={mutation.isPending}
    >
      <Heart className={`h-4.5 w-4.5 ${isSaved ? "fill-danger text-danger" : "text-muted hover:text-danger"}`} />
    </button>
  );
}