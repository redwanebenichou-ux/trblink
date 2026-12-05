import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import type { Application, ApplicationWithRelations } from "@/lib/database.types";

export interface ApplyPayload {
  opportunityId: string;
  coverLetter?: string;
  documents: {
    doc_type: string;
    file_name: string;
    file_url: string;
    mime_type: string;
  }[];
}

export function useSubmitApplication() {
  return useMutation({
    mutationFn: async (payload: ApplyPayload) => {
      const { data, error } = await supabase.rpc("submit_application", {
        p_opportunity_id: payload.opportunityId,
        p_cover_letter: payload.coverLetter || null,
        p_documents: payload.documents,
      });
      if (error) throw error;
      return data;
    },
  });
}

export function useStudentApplications(studentId?: string) {
  return useQuery({
    queryKey: ["applications", studentId],
    enabled: !!studentId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("applications")
        .select(
          "*, opportunities(*, companies(*), specializations(*)), students(*, profiles(*), universities(*), faculties(*), specializations(*), academic_levels(*)), teachers(*, profiles(*))"
        )
        .eq("student_id", studentId!)
        .order("applied_at", { ascending: false });
      if (error) throw error;
      return (data as ApplicationWithRelations[]) || [];
    },
  });
}

export function useMyApplicationFor(opportunityId: string) {
  return useQuery({
    queryKey: ["my-application", opportunityId],
    enabled: !!opportunityId,
    queryFn: async () => {
      const uid = (await supabase.auth.getUser()).data.user?.id;
      const { data, error } = await supabase
        .from("applications")
        .select("id, status, applied_at")
        .eq("opportunity_id", opportunityId)
        .eq("student_id", uid!)
        .maybeSingle();
      if (error) throw error;
      return (data as Application | null) ?? null;
    },
  });
}

export function useSetApplicationStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ applicationId, status }: { applicationId: string; status: string }) => {
      const { error } = await supabase.rpc("set_application_status", {
        p_application_id: applicationId,
        p_status: status,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["applications"] });
      void qc.invalidateQueries({ queryKey: ["company-applications"] });
    },
  });
}

export interface CompanyApplicantFilters {
  specialization_id?: string;
  university_id?: string;
  academic_level?: string;
  min_gpa?: number;
}

export function useCompanyApplications(companyId?: string, filters: CompanyApplicantFilters = {}) {
  return useQuery({
    queryKey: ["company-applications", companyId, filters],
    enabled: !!companyId,
    queryFn: async () => {
      const { data: oppIds, error: oppErr } = await supabase
        .from("opportunities")
        .select("id")
        .eq("company_id", companyId!);
      if (oppErr) throw oppErr;
      const ids = oppIds.map((o) => o.id);
      if (ids.length === 0) return [];

      let query = supabase
        .from("applications")
        .select(
          "*, opportunities(*, companies(*), specializations(*)), students(*, profiles(*), universities(*), faculties(*), specializations(*), academic_levels(*))"
        )
        .in("opportunity_id", ids)
        .order("applied_at", { ascending: false });

      if (filters.specialization_id && filters.specialization_id !== "all")
        query = query.eq("students.specialization_id", filters.specialization_id);
      if (filters.university_id && filters.university_id !== "all")
        query = query.eq("students.university_id", filters.university_id);
      if (filters.academic_level && filters.academic_level !== "all")
        query = query.eq("students.academic_level", filters.academic_level);
      if (filters.min_gpa && filters.min_gpa > 0) query = query.gte("students.gpa", filters.min_gpa);

      const { data, error } = await query;
      if (error) throw error;
      return (data as ApplicationWithRelations[]) || [];
    },
  });
}

export function useApplication(id: string | undefined) {
  return useQuery({
    queryKey: ["application", id],
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("applications")
        .select(
          "*, opportunities(*, companies(*), specializations(*), opportunity_requirements(*)), students(*, profiles(*), universities(*), faculties(*), specializations(*), academic_levels(*)), teachers(*, profiles(*))"
        )
        .eq("id", id!)
        .maybeSingle();
      if (error) throw error;
      return (data as unknown as ApplicationWithRelations) ?? null;
    },
  });
}

export function useApplicationDocuments(applicationId: string | undefined) {
  return useQuery({
    queryKey: ["application-documents", applicationId],
    enabled: !!applicationId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("application_documents")
        .select("*")
        .eq("application_id", applicationId!);
      if (error) throw error;
      return data || [];
    },
  });
}

export function useAdminApplications() {
  return useQuery({
    queryKey: ["admin-applications"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("applications")
        .select(
          "*, opportunities(*, companies(*), specializations(*)), students(*, profiles(*), universities(*), faculties(*), specializations(*), academic_levels(*))"
        )
        .order("applied_at", { ascending: false })
        .limit(200);
      if (error) throw error;
      return (data as ApplicationWithRelations[]) || [];
    },
  });
}