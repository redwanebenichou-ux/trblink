import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import type { Application, Teacher } from "@/lib/database.types";

export function useTeacherProfile(userId?: string) {
  return useQuery({
    queryKey: ["teacher-profile", userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("teachers")
        .select("*, profiles(*), universities(*), specializations(*), faculties(*)")
        .eq("id", userId!)
        .maybeSingle();
      if (error) throw error;
      return (data as unknown as Teacher) ?? null;
    },
  });
}

export function useTeacherStudents(teacherId?: string) {
  return useQuery({
    queryKey: ["teacher-students", teacherId],
    enabled: !!teacherId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("evaluations")
        .select("id, student_id, created_at, students(*, profiles(*), universities(*), faculties(*), specializations(*), academic_levels(*))")
        .eq("teacher_id", teacherId!)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data || [];
    },
  });
}

export interface InternshipApplication extends Application {
  opportunities: (import("@/lib/database.types").Opportunity & {
    companies: import("@/lib/database.types").Company | null;
    specializations: import("@/lib/database.types").Specialization | null;
  }) | null;
  students: import("@/lib/database.types").Student | null;
}

export function useTeacherInternships(teacherId?: string) {
  return useQuery({
    queryKey: ["teacher-internships", teacherId],
    enabled: !!teacherId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("applications")
        .select(
          "*, opportunities(*, companies(*), specializations(*)), students(*, profiles(*), universities(*), faculties(*), specializations(*), academic_levels(*))"
        )
        .eq("teacher_id", teacherId!)
        .order("applied_at", { ascending: false });
      if (error) throw error;
      return (data as unknown as InternshipApplication[]) || [];
    },
  });
}

export function useAllInternshipApplications() {
  return useQuery({
    queryKey: ["all-internship-applications"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("applications")
        .select(
          "*, opportunities(*, companies(*), specializations(*)), students(*, profiles(*), universities(*), faculties(*), specializations(*), academic_levels(*))"
        )
        .eq("opportunities.type", "internship")
        .order("applied_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      return (data as unknown as InternshipApplication[]) || [];
    },
  });
}