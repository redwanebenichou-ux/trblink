import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import type { Certificate, Company, Payment, Profile, Student, Teacher } from "@/lib/database.types";

export function useUsers() {
  return useQuery({
    queryKey: ["admin-users"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select(
          "*, students(*), teachers(*), companies(*)",
        )
        .order("created_at", { ascending: false })
        .limit(500);
      if (error) throw error;
      return data as (Profile & { students?: Student | null; teachers?: Teacher | null; companies?: Company | null })[] || [];
    },
  });
}

export function useStudents() {
  return useQuery({
    queryKey: ["admin-students"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("students")
        .select("*, profiles(*), universities(*), faculties(*), specializations(*), academic_levels(*)")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data as Student[]) || [];
    },
  });
}

export function useTeachers() {
  return useQuery({
    queryKey: ["admin-teachers"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("teachers")
        .select("*, profiles(*), universities(*), specializations(*)")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data as Teacher[]) || [];
    },
  });
}

export function useCompanies() {
  return useQuery({
    queryKey: ["admin-companies"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("companies")
        .select("*, profiles(*)")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data as Company[]) || [];
    },
  });
}

export interface CreateCompanyPayload {
  email: string;
  password: string;
  company_name: string;
  wilaya?: string;
  address?: string;
  website?: string;
  description?: string;
  domain?: string;
}

export function useCreateCompany() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (p: CreateCompanyPayload) => {
      const { data, error } = await supabase.rpc("admin_create_company", {
        p_email: p.email,
        p_password: p.password,
        p_company_name: p.company_name,
        p_wilaya: p.wilaya || null,
        p_address: p.address || null,
        p_website: p.website || null,
        p_description: p.description || null,
        p_domain: p.domain || null,
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["admin-companies"] });
      void qc.invalidateQueries({ queryKey: ["admin-users"] });
    },
  });
}

export function useSetTeacherStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      teacherId,
      status,
      reason,
    }: {
      teacherId: string;
      status: string;
      reason?: string;
    }) => {
      const { error } = await supabase.rpc("admin_set_teacher_status", {
        p_teacher_id: teacherId,
        p_status: status,
        p_reason: reason || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["admin-teachers"] });
      void qc.invalidateQueries({ queryKey: ["admin-users"] });
    },
  });
}

export function useSetUserStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ userId, status }: { userId: string; status: string }) => {
      const { error } = await supabase.rpc("admin_set_user_status", {
        p_user_id: userId,
        p_status: status,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["admin-users"] });
      void qc.invalidateQueries({ queryKey: ["admin-students"] });
      void qc.invalidateQueries({ queryKey: ["admin-teachers"] });
      void qc.invalidateQueries({ queryKey: ["admin-companies"] });
    },
  });
}

export function useDeleteUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (userId: string) => {
      const { error } = await supabase.rpc("admin_delete_user", { p_user_id: userId });
      if (error) throw error;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["admin-users"] });
      void qc.invalidateQueries({ queryKey: ["admin-students"] });
      void qc.invalidateQueries({ queryKey: ["admin-teachers"] });
      void qc.invalidateQueries({ queryKey: ["admin-companies"] });
    },
  });
}

export function usePayments() {
  return useQuery({
    queryKey: ["payments"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("payments")
        .select("*, profiles(*), workshops(*)")
        .order("created_at", { ascending: false })
        .limit(300);
      if (error) throw error;
      return (data as Payment[]) || [];
    },
  });
}

export function useCertificates() {
  return useQuery({
    queryKey: ["certificates-admin"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("certificates")
        .select("*, students(*, profiles(*), universities(*), specializations(*))")
        .order("created_at", { ascending: false })
        .limit(300);
      if (error) throw error;
      return (data as Certificate[]) || [];
    },
  });
}

export function useIssueCertificate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (p: {
      student_id: string;
      type: string;
      title: string;
      issuer_name: string;
      instructor_name?: string;
    }) => {
      const { error } = await supabase.rpc("issue_certificate", {
        p_student_id: p.student_id,
        p_type: p.type,
        p_title: p.title,
        p_issuer_name: p.issuer_name,
        p_instructor_name: p.instructor_name || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["certificates-admin"] });
      void qc.invalidateQueries({ queryKey: ["certificates-student"] });
    },
  });
}

export function usePlatformSettings() {
  return useQuery({
    queryKey: ["platform-settings"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_platform_settings");
      if (error) throw error;
      return (data ?? {}) as Record<string, unknown>;
    },
  });
}

export function useSavePlatformSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (settings: Record<string, unknown>) => {
      const entries = Object.entries(settings);
      for (const [key, value] of entries) {
        const { error } = await supabase
          .from("platform_settings")
          .upsert({ key, value });
        if (error) throw error;
      }
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["platform-settings"] }),
  });
}

export function useAuditLogs() {
  return useQuery({
    queryKey: ["audit-logs"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("audit_logs")
        .select("*, profiles(*)")
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return data || [];
    },
  });
}