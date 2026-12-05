import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/use-auth";
import { useTranslation } from "react-i18next";
import type { Role } from "@/lib/database.types";
import { Logo } from "@/components/shared/logo";

export function RouteGuard({
  roles,
  children,
}: {
  roles: Role[];
  children: React.ReactNode;
}) {
  const { session, profile, loading, role } = useAuth();
  const navigate = useNavigate();
  const { i18n } = useTranslation();

  useEffect(() => {
    if (loading) return;
    if (!session || !profile) {
      navigate("/login");
      return;
    }
    if (profile.status === "pending" && role === "teacher") {
      navigate("/register?status=pending", { replace: true });
      return;
    }
    if (profile.status === "inactive") {
      navigate("/login?error=inactive", { replace: true });
      return;
    }
    if (!roles.includes(role as Role)) {
      navigate(`/${role}`, { replace: true });
      return;
    }
  }, [loading, session, profile, role, navigate, roles]);

  if (loading || !session || !profile) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <Logo size={48} withText={false} />
          <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-primary border-t-transparent" />
          <p className="text-sm text-muted">{i18n.language === "fr" ? "Chargement..." : "جارٍ التحميل..."}</p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}