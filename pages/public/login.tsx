import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Building2, GraduationCap, LogIn, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Logo } from "@/components/shared/logo";
import { useAuth } from "@/hooks/use-auth";

const DEMO_ACCOUNTS = [
  { role: "admin", email: "admin@trblink.dz", password: "Admin123!", icon: UserRound },
  { role: "student", email: "student@trblink.dz", password: "Student123!", icon: GraduationCap },
  { role: "teacher", email: "teacher@trblink.dz", password: "Teacher123!", icon: GraduationCap },
  { role: "company", email: "company@trblink.dz", password: "Company123!", icon: Building2 },
];

export default function Login() {
  const { t } = useTranslation();
  const { signIn, session, profile, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (searchParams.get("error") === "inactive") {
      toast.error(t("auth.accountInactive"));
    }
  }, [searchParams, t]);

  useEffect(() => {
    if (session && profile) {
      navigate(`/${profile.role}`, { replace: true });
    }
  }, [session, profile, navigate]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await signIn(email.trim(), password);
    setLoading(false);
    if (error) {
      toast.error(t("auth.invalidCredentials"));
      return;
    }
    await refreshProfile();
    toast.success(t("common.welcome"));
  };

  const quickLogin = async (acc: (typeof DEMO_ACCOUNTS)[number]) => {
    setLoading(true);
    await signIn(acc.email, acc.password);
    await refreshProfile();
    setLoading(false);
  };

  return (
    <div className="flex min-h-[85vh] items-center justify-center bg-gradient-to-b from-primary-50/60 to-white px-4 py-12">
      <div className="w-full max-w-md">
        <div className="card-base p-8">
          <div className="mb-8 flex flex-col items-center text-center">
            <Logo size={52} withTagline />
            <h1 className="mt-5 text-2xl font-extrabold text-foreground">{t("auth.loginTitle")}</h1>
            <p className="mt-1.5 text-sm text-muted">{t("auth.loginSubtitle")}</p>
          </div>

          <form onSubmit={submit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="email">{t("auth.email")}</Label>
              <Input
                id="email"
                type="email"
                dir="ltr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="student@trblink.dz"
                required
              />
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="password">{t("auth.password")}</Label>
                <button type="button" className="text-xs font-semibold text-primary hover:underline">
                  {t("auth.forgotPassword")}
                </button>
              </div>
              <Input
                id="password"
                type="password"
                dir="ltr"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
              />
            </div>
            <Button type="submit" className="w-full" size="lg" loading={loading}>
              <LogIn />
              {t("auth.loginBtn")}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-muted">
            {t("auth.noAccount")}{" "}
            <Link to="/register" className="font-bold text-primary hover:underline">
              {t("auth.registerBtn")}
            </Link>
          </p>
        </div>

        <div className="mt-5">
          <p className="mb-3 text-center text-xs font-bold uppercase tracking-wide text-muted">
            {t("auth.demoAccounts")}
          </p>
          <div className="grid grid-cols-2 gap-2">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.role}
                onClick={() => void quickLogin(acc)}
                disabled={loading}
                className="card-base flex items-center gap-2.5 rounded-xl px-3.5 py-3 text-start transition-all hover:-translate-y-0.5 hover:shadow-pop disabled:opacity-60"
              >
                <acc.icon className="h-4 w-4 shrink-0 text-primary" />
                <span className="truncate text-xs font-bold capitalize text-foreground">{acc.role}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}