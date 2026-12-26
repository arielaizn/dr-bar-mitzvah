"use client";
import { useEffect } from "react";

/** חושף אלמנטים עם class="reveal" בגלילה, ומסמן את החלון הפעיל בציר הזמן. כבוי כשהמשתמש ביקש פחות תנועה. */
export function useReveal(deps: unknown[] = []) {
  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>(".reveal"));
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) {
      els.forEach((e) => e.classList.add("in"));
      return;
    }
    document.documentElement.classList.add("rv-on");
    const io = new IntersectionObserver((entries) => {
      for (const en of entries) if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    els.forEach((e) => io.observe(e));
    return () => { io.disconnect(); document.documentElement.classList.remove("rv-on"); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
