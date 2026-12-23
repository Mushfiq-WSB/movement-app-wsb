"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase, type Developer } from "@/lib/supabase";

export function useDevelopers() {
  const [developers, setDevelopers] = useState<Developer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const reload = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("wsb_developers")
      .select("id,name,active")
      .order("id", { ascending: true });
    if (error) setError(error.message);
    else { setDevelopers(data || []); setError(""); }
    setLoading(false);
  }, []);

  useEffect(() => { reload(); }, [reload]);
  return { developers, loading, error, reload };
}
