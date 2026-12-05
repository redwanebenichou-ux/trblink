import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import type { Certificate, Evaluation, Payment, Student } from "@/lib/database.types";

export function useStudentProfile(userId?: string) {
  return useQuery({
    queryKey: ["student-profile", userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("students")
        .select("*, profiles(*), universities(*), faculties(*), specializations(*), academic_levels(*)")
        .eq("id", userId!)
        .maybeSingle();
      if (error) throw error;
      return (data as Student) ?? null;
    },
  });
}

export function useTeacherEvaluations() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (p: {
      student_id: string;
      application_id?: string;
      workshop_id?: string;
      attendance: number;
      professionalism: number;
      technical_skills: number;
      communication: number;
      teamwork: number;
      overall_performance: number;
      comments?: string;
    }) => {
      const { error } = await supabase.rpc("submit_evaluation", {
        p_student_id: p.student_id,
        p_application_id: p.application_id || null,
        p_workshop_id: p.workshop_id || null,
        p_attendance: p.attendance,
        p_professionalism: p.professionalism,
        p_technical_skills: p.technical_skills,
        p_communication: p.communication,
        p_teamwork: p.teamwork,
        p_overall_performance: p.overall_performance,
        p_comments: p.comments || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["evaluations"] });
    },
  });
}

export function useEvaluations() {
  return useQuery({
    queryKey: ["evaluations"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("evaluations")
        .select("*, students(*, profiles(*), universities(*), specializations(*)), workshops(*, teachers(*))")
        .order("created_at", { ascending: false })
        .limit(200);
      if (error) throw error;
      return (data as Evaluation[]) || [];
    },
  });
}

export function useMyEvaluations(studentId?: string) {
  return useQuery({
    queryKey: ["evaluations", studentId],
    enabled: !!studentId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("evaluations")
        .select("*, teachers(*, profiles(*)), workshops(*)")
        .eq("student_id", studentId!);
      if (error) throw error;
      return (data as Evaluation[]) || [];
    },
  });
}

export function useTeacherPayments() {
  return useQuery({
    queryKey: ["teacher-payments"],
    queryFn: async () => {
      const uid = (await supabase.auth.getUser()).data.user?.id;
      const { data, error } = await supabase
        .from("payments")
        .select("*, profiles(*), workshops(*)")
        .eq("user_id", uid!)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data as Payment[]) || [];
    },
  });
}

export function useStudentCertificates(studentId?: string) {
  return useQuery({
    queryKey: ["certificates-student", studentId],
    enabled: !!studentId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("certificates")
        .select("*, students(*, profiles(*), universities(*), specializations(*))")
        .eq("student_id", studentId!)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data as Certificate[]) || [];
    },
  });
}

export interface StudentProfileUpdate {
  university_id?: string;
  faculty_id?: string;
  specialization_id?: string;
  academic_level?: string;
  registration_number?: string;
  gpa?: number;
  skills?: string[];
  bio?: string;
  cv_url?: string;
}

export function useUpdateStudentProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: StudentProfileUpdate) => {
      const uid = (await supabase.auth.getUser()).data.user?.id;
      const { error } = await supabase.from("students").update(payload).eq("id", uid!);
      if (error) throw error;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["student-profile"] });
    },
  });
}

export function useUpdateProfileInfo() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (p: {
      first_name_ar?: string;
      last_name_ar?: string;
      first_name_lat?: string;
      last_name_lat?: string;
      phone?: string;
      bio?: string;
      avatar_url?: string;
    }) => {
      const { error } = await supabase.rpc("update_own_profile", {
        p_first_name_ar: p.first_name_ar || null,
        p_last_name_ar: p.last_name_ar || null,
        p_first_name_lat: p.first_name_lat || null,
        p_last_name_lat: p.last_name_lat || null,
        p_phone: p.phone || null,
        p_bio: p.bio || null,
        p_avatar_url: p.avatar_url || null,
      });
      if (error) throw error;
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["student-profile"] }),
  });
}