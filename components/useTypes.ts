"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase, type MovementType } from "@/lib/supabase";

export function useTypes() {
  const [types, setTypes] = useState<MovementType[]>([]);
  const reload = useCallback(async () => {
    const { data } = await supabase.from("movement_types").select("*").order("sort").order("name");
    setTypes((data as MovementType[]) || []);
  }, []);
  useEffect(() => { reload(); }, [reload]);
  return { types, reload };
}
