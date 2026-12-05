import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Building2, Save, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { StatusBadge } from "@/components/shared/status-badge";
import { LoadingScreen } from "@/components/shared/loading-screen";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/use-auth";
import { useCompanyProfile, useUpdateCompany } from "@/hooks/use-company";
import { WILAYAS } from "@/lib/constants";

export default function CompanyProfile() {
  const { t, i18n } = useTranslation();
  const fr = i18n.language === "fr";
  const { profile } = useAuth();
  const { data: company, isLoading } = useCompanyProfile(profile?.id);
  const update = useUpdateCompany();

  const [name, setName] = useState("");
  const [domain, setDomain] = useState("");
  const [description, setDescription] = useState("");
  const [address, setAddress] = useState("");
  const [wilaya, setWilaya] = useState("");
  const [website, setWebsite] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (!company) return;
    setName(company.company_name || "");
    setDomain(company.domain || "");
    setDescription(company.description || "");
    setAddress(company.address || "");
    setWilaya(company.wilaya || "");
    setWebsite(company.website || "");
    setLogoUrl(company.logo_url || "");
  }, [company]);

  const onLogo = async (file: File) => {
    if (!file || !profile?.id) return;
    setUploading(true);
    const ext = file.name.split(".").pop() || "png";
    const path = `logos/${profile.id}.${ext}`;
    const { error } = await supabase.storage.from("company-logos").upload(path, file, { upsert: true });
    if (error) return toast.error(error.message);
    const url = supabase.storage.from("company-logos").getPublicUrl(path).data.publicUrl;
    setLogoUrl(url);
    setUploading(false);
  };

  const save = () => {
    update.mutate(
      {
        id: profile?.id,
        company_name: name,
        domain,
        description,
        address,
        wilaya,
        website: website || null,
        logo_url: logoUrl || null,
      },
      { onSuccess: () => toast.success(t("profile.updateSaved")), onError: (e) => toast.error(e.message) }
    );
  };

  if (isLoading) return <LoadingScreen />;

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold tracking-tight text-foreground">{t("common.profile")}</h1>
        <Button onClick={save} loading={update.isPending}>
          <Save />
          {t("common.save")}
        </Button>
      </div>

      <div className="card-base flex flex-wrap items-center justify-between gap-4 p-6">
        <div className="flex items-center gap-4">
          <Avatar className="h-16 w-16">
            {logoUrl ? <AvatarImage src={logoUrl} alt={name} /> : null}
            <AvatarFallback className="bg-primary-50 text-primary"><Building2 /></AvatarFallback>
          </Avatar>
          <div>
            <p className="text-lg font-extrabold text-foreground">{name}</p>
            <p className="text-sm text-muted">{profile?.email}</p>
            <div className="mt-1"><StatusBadge kind="profile" status={company?.status || "active"} /></div>
          </div>
        </div>
        <div>
          <label className="cursor-pointer rounded-lg border-2 border-dashed border-primary/30 px-4 py-2 text-sm font-bold text-primary transition hover:bg-primary-50">
            <input type="file" accept="image/*" className="hidden" disabled={uploading} onChange={(e) => e.target.files?.[0] && onLogo(e.target.files[0])} />
            <Upload className="me-1 inline h-4 w-4" />
            {uploading ? t("common.loading") : t("profile.changeLogo")}
          </label>
        </div>
      </div>

      <div className="card-base space-y-4 p-6">
        <h2 className="text-base font-bold text-foreground">{t("admin.companyInfo")}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>{t("auth.companyName")} *</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>{t("admin.domain")}</Label>
            <Input value={domain} onChange={(e) => setDomain(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>{t("admin.wilaya")}</Label>
            <Select value={wilaya} onValueChange={setWilaya}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {WILAYAS.map((w) => (
                  <SelectItem key={w} value={w}>{w}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>{t("admin.website")}</Label>
            <Input dir="ltr" value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="https://..." />
          </div>
          <div className="space-y-1.5">
            <Label>{t("profile.address")}</Label>
            <Input value={address} onChange={(e) => setAddress(e.target.value)} />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label>{fr ? "Description" : "وصف الشركة"}</Label>
          <Textarea rows={4} value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
      </div>
    </div>
  );
}