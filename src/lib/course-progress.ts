"use client";

import { useEffect, useState } from "react";

const KEY = "bm-course-progress";

export function useCourseProgress() {
  const [completed, setCompleted] = useState<string[]>([]);
  useEffect(() => {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
      if (Array.isArray(saved)) setCompleted(saved.filter((value): value is string => typeof value === "string"));
    } catch {}
  }, []);

  function complete(slug: string) {
    const next = [...new Set([...completed, slug])];
    setCompleted(next);
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {}
  }

  return { completed, complete };
}
