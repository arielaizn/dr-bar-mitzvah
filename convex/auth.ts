import { convexAuth } from "@convex-dev/auth/server";
import { Password } from "@convex-dev/auth/providers/Password";
import Google from "@auth/core/providers/google";
import { ConvexError } from "convex/values";

/**
 * Email + password via Convex Auth. Identity and application data both live in Convex.
 * The profile only ever carries email and name: role is never accepted from the client.
 */
export const { auth, signIn, signOut, store, isAuthenticated } = convexAuth({
  providers: [
    // כניסה והרשמה עם גוגל. המזהים נקראים ממשתני הסביבה AUTH_GOOGLE_ID / AUTH_GOOGLE_SECRET (לא נשמרים בקוד).
    // רק אימייל ושם נכנסים לפרופיל; תפקיד (role) לעולם לא מגיע מהלקוח או מהספק.
    Google({
      profile(g) {
        return { id: g.sub, email: String(g.email ?? "").trim().toLowerCase(), name: String(g.name ?? "").slice(0, 80) || undefined };
      },
    }),
    Password({
      profile(params) {
        const email = String(params.email ?? "").trim().toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) {
          throw new ConvexError({ code: "VALIDATION", detail: "email" });
        }
        const name = String(params.name ?? "").trim().slice(0, 80);
        const out: { email: string; name?: string } = { email };
        if (name) out.name = name;
        return out;
      },
      validatePasswordRequirements(password: string) {
        if (password.length < 8 || password.length > 128) {
          throw new ConvexError({ code: "VALIDATION", detail: "password" });
        }
      },
    }),
  ],
});
