"use client";
import { useEffect, type ReactNode } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useConvexAuth, useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { Loading } from "./ui";

/** UX gate only. Real authorization lives in every Convex function. */
export function AuthGate({ children, needFamily = true }: { children: ReactNode; needFamily?: boolean }) {
  const { isLoading, isAuthenticated } = useConvexAuth();
  const me = useQuery(api.families.me);
  const router = useRouter();
  const path = usePathname();
  useEffect(() => {
    if (isLoading) return;
    if (!isAuthenticated) router.replace(`/sign-in?next=${encodeURIComponent(path)}`);
    else if (me && needFamily && !me.family) router.replace(`/onboarding?next=${encodeURIComponent(path)}`);
  }, [isLoading, isAuthenticated, me, needFamily, router, path]);
  if (isLoading || (isAuthenticated && me === undefined)) return <Loading />;
  if (!isAuthenticated || !me) return <Loading label="מעבירים אתכם לכניסה…" />;
  if (needFamily && !me.family) return <Loading label="מעבירים אתכם להשלמת הפרטים…" />;
  return <>{children}</>;
}
