import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import type { Opportunity, OpportunityWithCompany, SavedOpportunity } from "@/lib/database.types";

export interface OpportunityFilters {
  search?: string;
  type?: string;
  specialization_id?: string;
  wilaya?: string;
  university_id?: string;
  academic_level?: string;
  remote?: boolean;
  status?: string;
  company_id?: string;
  page?: number;
  pageSize?: number;
}

export function useOpportunities(filters: OpportunityFilters, enabled = true) {
  return useQuery({
    queryKey: ["opportunities", filters],
    enabled,
    queryFn: async () => {
      let query = supabase
        .from("opportunities")
        .select(
          "*, companies(*), specializations(*), universities(*), academic_levels(*), opportunity_requirements(*)",
          { count: "exact" }
        );

      if (filters.status) {
        if (filters.status === "all") {
          // keep everything (admin view)
        } else if (filters.status === "published") {
          query = query.in("status", ["active", "filled"]);
        } else {
          query = query.eq("status", filters.status);
        }
      } else {
        query = query.eq("status", "active");
      }

      if (filters.type && filters.type !== "all") query = query.eq("type", filters.type);
      if (filters.specialization_id && filters.specialization_id !== "all")
        query = query.eq("specialization_id", filters.specialization_id);
      if (filters.wilaya && filters.wilaya !== "all") query = query.eq("wilaya", filters.wilaya);
      if (filters.university_id && filters.university_id !== "all")
        query = query.eq("university_id", filters.university_id);
      if (filters.academic_level && filters.academic_level !== "all")
        query = query.eq("academic_level", filters.academic_level);
      if (filters.remote) query = query.eq("remote", true);
      if (filters.company_id) query = query.eq("company_id", filters.company_id);

      if (filters.search) query = query.or(
        `title_ar.ilike.%${filters.search}%,title_fr.ilike.%${filters.search}%,description.ilike.%${filters.search}%`
      );

      const page = filters.page ?? 1;
      const pageSize = filters.pageSize ?? 9;
      query = query
        .order("published_at", { ascending: false })
        .range((page - 1) * pageSize, page * pageSize - 1);

      const { data, error, count } = await query;
      if (error) throw error;
      return { data: (data as OpportunityWithCompany[]) || [], count: count ?? 0 };
    },
  });
}

export function useOpportunity(id: string | undefined) {
  return useQuery({
    queryKey: ["opportunity", id],
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("opportunities")
        .select(
          "*, companies(*), specializations(*), universities(*), academic_levels(*), opportunity_requirements(*)"
        )
        .eq("id", id!)
        .maybeSingle();
      if (error) throw error;
      return (data as OpportunityWithCompany) ?? null;
    },
  });
}

export function useSaveOpportunity(opportunityId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (save: boolean) => {
      if (save) {
        const { error } = await supabase.from("saved_opportunities").upsert({
          student_id: (await supabase.auth.getUser()).data.user?.id,
          opportunity_id: opportunityId,
        } as SavedOpportunity);
        if (error) throw error;
      } else {
        const studentId = (await supabase.auth.getUser()).data.user?.id;
        const { error } = await supabase
          .from("saved_opportunities")
          .delete()
          .eq("student_id", studentId!)
          .eq("opportunity_id", opportunityId);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["saved"] });
    },
  });
}

export function useSavedOpportunities(studentId?: string) {
  return useQuery({
    queryKey: ["saved", studentId],
    enabled: !!studentId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("saved_opportunities")
        .select("opportunity_id, created_at, opportunities(*, companies(*), specializations(*))")
        .eq("student_id", studentId!);
      if (error) throw error;
      return data as unknown as (SavedOpportunity & {
        opportunities: OpportunityWithCompany | null;
      })[];
    },
  });
}

export function bumpViews(id: string) {
  void supabase.rpc("bump_opportunity_views", { p_opportunity_id: id });
}

export function useModerateOpportunity() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, approve }: { id: string; approve: boolean }) => {
      const { error } = await supabase.rpc("admin_moderate_opportunity", {
        p_opportunity_id: id,
        p_approve: approve,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["opportunities"] });
      void qc.invalidateQueries({ queryKey: ["company-opportunities"] });
    },
  });
}

export function useCompanyOpportunities(companyId?: string) {
  return useQuery({
    queryKey: ["company-opportunities", companyId],
    enabled: !!companyId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("opportunities")
        .select("*, specializations(*), academic_levels(*)")
        .eq("company_id", companyId!)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data as (Opportunity & { specializations: never; academic_levels: never })[]) || [];
    },
  });
}