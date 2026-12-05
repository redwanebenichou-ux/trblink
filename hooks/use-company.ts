import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import type { Company, Opportunity } from "@/lib/database.types";

export function useCompanyProfile(companyId?: string) {
  return useQuery({
    queryKey: ["company-profile", companyId],
    enabled: !!companyId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("companies")
        .select("*, profiles(*)")
        .eq("id", companyId!)
        .maybeSingle();
      if (error) throw error;
      return (data as unknown as Company) ?? null;
    },
  });
}

export interface CompanyStats {
  opportunities: number;
  activeOpportunities: number;
  applications: number;
  accepted: number;
  totalViews: number;
}

export function useCompanyStats(companyId?: string) {
  return useQuery({
    queryKey: ["company-stats", companyId],
    enabled: !!companyId,
    queryFn: async () => {
      const { data: opps, error: oppErr } = await supabase
        .from("opportunities")
        .select("id, status, views")
        .eq("company_id", companyId!);
      if (oppErr) throw oppErr;

      const ids = (opps || []).map((o: { id: string }) => o.id);
      let stats: CompanyStats = {
        opportunities: opps?.length || 0,
        activeOpportunities: (opps || []).filter((o: { status: string }) => o.status === "active").length,
        applications: 0,
        accepted: 0,
        totalViews: (opps || []).reduce((s: number, o: { views: number }) => s + (o.views || 0), 0),
      };

      if (ids.length > 0) {
        const { data: apps, error: appErr } = await supabase
          .from("applications")
          .select("status")
          .in("opportunity_id", ids);
        if (appErr) throw appErr;
        stats = {
          ...stats,
          applications: apps?.length || 0,
          accepted: (apps || []).filter((a: { status: string }) => a.status === "accepted").length,
        };
      }
      return stats;
    },
  });
}

export function useCompanyApplicationsByStudent(companyId?: string) {
  return useQuery({
    queryKey: ["company-apps-by-student", companyId],
    enabled: !!companyId,
    queryFn: async () => {
      const { data: oppIds, error: oppErr } = await supabase
        .from("opportunities")
        .select("id")
        .eq("company_id", companyId!);
      if (oppErr) throw oppErr;
      const ids = oppIds.map((o: { id: string }) => o.id);
      if (ids.length === 0) return [];
      const { data, error } = await supabase
        .from("applications")
        .select("*")
        .in("opportunity_id", ids)
        .order("applied_at", { ascending: false });
      if (error) throw error;
      return (data as { opportunity_id: string; status: string }[]) || [];
    },
  });
}

export function useUpdateCompany() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (
      p: Partial<Pick<Company, "company_name" | "description" | "address" | "wilaya" | "website" | "domain" | "logo_url">> & {
        id?: string;
      }
    ) => {
      const uid = p.id && (await supabase.auth.getUser()).data.user?.id;
      const { error } = await supabase.from("companies").update(p).eq("id", uid!);
      if (error) throw error;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["company-profile"] });
      void qc.invalidateQueries({ queryKey: ["admin-companies"] });
    },
  });
}

export function useAdminCompanyOpportunities(companyId?: string) {
  return useQuery({
    queryKey: ["admin-company-opps", companyId],
    enabled: !!companyId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("opportunities")
        .select("*, specializations(*)")
        .eq("company_id", companyId!)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data as unknown as (Opportunity & { specializations: unknown })[]) || [];
    },
  });
}