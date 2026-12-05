import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import type { Workshop, WorkshopRegistration } from "@/lib/database.types";

export function useWorkshops(status?: string, teacherId?: string) {
  return useQuery({
    queryKey: ["workshops", status, teacherId],
    queryFn: async () => {
      let query = supabase
        .from("workshops")
        .select("*, teachers(*, profiles(*), universities(*), specializations(*))")
        .order("date", { ascending: true });

      if (teacherId) query = query.eq("teacher_id", teacherId);
      else if (status === "published") query = query.eq("status", "published");
      else if (status) query = query.eq("status", status);
      else query = query.eq("status", "published");

      const { data, error } = await query;
      if (error) throw error;
      return (data as unknown as (Workshop & {
        teachers: {
          id: string;
          status: string;
          profiles: { first_name_ar: string | null; last_name_ar: string | null } | null;
        } | null;
      })[]) || [];
    },
  });
}

export function useWorkshop(id: string | undefined) {
  return useQuery({
    queryKey: ["workshop", id],
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("workshops")
        .select("*, teachers(*, profiles(*), universities(*), specializations(*))")
        .eq("id", id!)
        .maybeSingle();
      if (error) throw error;
      return data as unknown as Workshop | null;
    },
  });
}

export function useWorkshopRegistrations(workshopId: string | undefined) {
  return useQuery({
    queryKey: ["workshop-registrations", workshopId],
    enabled: !!workshopId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("workshop_registrations")
        .select("*, students(*, profiles(*), universities(*), faculties(*), specializations(*))")
        .eq("workshop_id", workshopId!);
      if (error) throw error;
      return (data as unknown as (WorkshopRegistration & { students: any })[]) || [];
    },
  });
}

export function useMyRegistrations(studentId?: string) {
  return useQuery({
    queryKey: ["my-registrations", studentId],
    enabled: !!studentId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("workshop_registrations")
        .select("*, workshops(*, teachers(*, profiles(*)))")
        .eq("student_id", studentId!)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data as unknown as (WorkshopRegistration & { workshops: any })[]) || [];
    },
  });
}

export function useRegisterWorkshop() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: { workshopId: string; paymentMethod?: string; transactionReference?: string }) => {
      const { data, error } = await supabase.rpc("register_workshop_student", {
        p_workshop_id: payload.workshopId,
        p_payment_method: payload.paymentMethod || null,
        p_transaction_reference: payload.transactionReference || null,
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["my-registrations"] });
      void qc.invalidateQueries({ queryKey: ["workshop-registrations"] });
      void qc.invalidateQueries({ queryKey: ["workshops"] });
    },
  });
}

export interface WorkshopPayload {
  title_ar: string;
  title_fr?: string;
  description?: string;
  description_fr?: string;
  cover_image_url?: string;
  date?: string;
  start_time?: string;
  duration_minutes?: number;
  price: number;
  normal_price?: number;
  offer_ends_at?: string | null;
  free_until?: string | null;
  is_free: boolean;
  capacity: number;
  meeting_link?: string;
  status: string;
}

export function useSaveWorkshop(id?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: WorkshopPayload) => {
      if (id) {
        const { error } = await supabase.from("workshops").update(payload).eq("id", id);
        if (error) throw error;
      } else {
        const uid = (await supabase.auth.getUser()).data.user?.id;
        const { error } = await supabase.from("workshops").insert({ ...payload, teacher_id: uid });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["workshops"] });
    },
  });
}

export function useDeleteWorkshop() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("workshops").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["workshops"] });
      void qc.invalidateQueries({ queryKey: ["admin-workshops"] });
    },
  });
}

export function useModerateWorkshop() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, approve }: { id: string; approve: boolean }) => {
      const { error } = await supabase.rpc("admin_moderate_workshop", {
        p_workshop_id: id,
        p_approve: approve,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["admin-workshops"] });
      void qc.invalidateQueries({ queryKey: ["workshops"] });
    },
  });
}

export function useAllWorkshops() {
  return useQuery({
    queryKey: ["admin-workshops"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("workshops")
        .select("*, teachers(*, profiles(*))")
        .order("created_at", { ascending: false })
        .limit(200);
      if (error) throw error;
      return (data as unknown as Workshop[]) || [];
    },
  });
}