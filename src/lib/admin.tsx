"use client";
import { createContext, useCallback, useContext, type ReactNode } from "react";
import { useMutation, useQuery } from "convex/react";
import type { FunctionArgs, FunctionReference, FunctionReturnType } from "convex/server";

/** האסימון של כניסת המנהל. נפרד לגמרי מהתחברות המשפחות, ונשמר רק בדפדפן של המנהל. */
export const ADMIN_TOKEN_KEY = "drbm-admin-session";
const Ctx = createContext<string | null>(null);
export function AdminTokenProvider({ token, children }: { token: string; children: ReactNode }) {
  return <Ctx.Provider value={token}>{children}</Ctx.Provider>;
}
export function useAdminToken() {
  const t = useContext(Ctx);
  if (!t) throw new Error("admin token missing");
  return t;
}

type Q = FunctionReference<"query">;
type M = FunctionReference<"mutation">;
type Rest<F extends Q | M> = Omit<FunctionArgs<F>, "adminToken">;

export function useAdminQuery<F extends Q>(fn: F, ...args: keyof Rest<F> extends never ? [] : [Rest<F>]): FunctionReturnType<F> | undefined {
  const adminToken = useAdminToken();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return useQuery(fn, { ...(args[0] ?? {}), adminToken } as any);
}
export function useAdminMutation<F extends M>(fn: F): (args: Rest<F>) => Promise<FunctionReturnType<F>> {
  const adminToken = useAdminToken();
  const m = useMutation(fn);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return useCallback((args: Rest<F>) => m({ ...args, adminToken } as any), [m, adminToken]);
}
