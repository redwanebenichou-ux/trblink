import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import type { AcademicLevel, Faculty, Specialization, University } from "@/lib/database.types";

export function useUniversities() {
  return useQuery({
    queryKey: ["universities"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("universities")
        .select("*")
        .order("name_ar");
      if (error) throw error;
      return (data as University[]) || [];
    },
  });
}

export function useFaculties(universityId?: string) {
  return useQuery({
    queryKey: ["faculties", universityId],
    enabled: universityId !== undefined,
    queryFn: async () => {
      let query = supabase.from("faculties").select("*").order("name_ar");
      if (universityId) query = query.eq("university_id", universityId);
      const { data, error } = await query;
      if (error) throw error;
      return (data as Faculty[]) || [];
    },
  });
}

export function useSpecializations(facultyId?: string) {
  return useQuery({
    queryKey: ["specializations", facultyId],
    enabled: facultyId !== undefined,
    queryFn: async () => {
      let query = supabase.from("specializations").select("*, faculties(*, universities(*))").order("name_ar");
      if (facultyId) query = query.eq("faculty_id", facultyId);
      const { data, error } = await query;
      if (error) throw error;
      return data || [];
    },
  });
}

export function useAcademicLevels() {
  return useQuery({
    queryKey: ["academic-levels"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("academic_levels")
        .select("*")
        .order("sort_order");
      if (error) throw error;
      return (data as AcademicLevel[]) || [];
    },
  });
}

function useCatalogMutation<T extends { id?: string }>(
  table: string,
  invalidate: string[]
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...payload }: T) => {
      const p = payload as unknown as Record<string, unknown>;
      if (id) {
        const { error } = await supabase.from(table).update(p).eq("id", id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from(table).insert(p);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      invalidate.forEach((k) => void qc.invalidateQueries({ queryKey: [k] }));
    },
  });
}

export function useSaveUniversity() {
  return useCatalogMutation<University>("universities", ["universities", "faculties", "specializations"]);
}

export function useSaveFaculty() {
  return useCatalogMutation<Faculty>("faculties", ["faculties", "specializations"]);
}

export function useSaveSpecialization() {
  return useCatalogMutation<Specialization>("specializations", ["specializations"]);
}

export function useSaveLevel() {
  return useCatalogMutation<AcademicLevel>("academic_levels", ["academic-levels"]);
}

function useCatalogDelete(table: string, invalidate: string[]) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from(table).delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      invalidate.forEach((k) => void qc.invalidateQueries({ queryKey: [k] }));
    },
  });
}

export const useDeleteUniversity = () => useCatalogDelete("universities", ["universities", "faculties", "specializations"]);
export const useDeleteFaculty = () => useCatalogDelete("faculties", ["faculties", "specializations"]);
export const useDeleteSpecialization = () => useCatalogDelete("specializations", ["specializations"]);
export const useDeleteLevel = () => useCatalogDelete("academic_levels", ["academic-levels"]);