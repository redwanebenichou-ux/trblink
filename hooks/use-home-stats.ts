import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";

export interface HomeStats {
  students: number;
  companies: number;
  opportunities: number;
  workshops: number;
}

export function useHomeStats() {
  return useQuery({
    queryKey: ["home-stats"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_public_stats");
      if (error) throw error;
      return (data ?? {}) as Partial<HomeStats>;
    },
  });
}