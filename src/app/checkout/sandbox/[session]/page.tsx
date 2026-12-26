"use client";
import { Suspense, use, useState } from "react";
import { useRouter } from "next/navigation";
import { useAction, useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { AuthGate } from "@/components/AuthGate";
import { Btn, Loading, Money, Notice } from "@/components/ui";
import { heError } from "@/lib/errors";

function Body({ sessionId }: { sessionId: string }) {
  const s = useQuery(api.checkout.sandboxSession, { sessionId });
  const complete = useAction(api.payments.sandboxComplete);
  const router = useRouter();
  const [busy, setBusy] = useState<"paid" | "failed" | null>(null);
  const [err, setErr] = useState<string | null>(null);
  if (s === undefined) return <Loading />;
  if (s === null) return <div className="card"><h1>הפעלת sandbox לא זמינה</h1><p>הסשן לא נמצא או שהמערכת אינה במצב sandbox.</p></div>;
  async function go(outcome: "paid" | "failed") {
    setBusy(outcome); setErr(null);
    try { const r = await complete({ sessionId, outcome }); router.push(`/checkout/return?order=${r.orderId}`); } catch (e) { setErr(heError(e)); setBusy(null); }
  }
  return (
    <div className="card stack" style={{ maxWidth: 560, border: "2px dashed var(--danger)" }}>
      <p><b style={{ color: "var(--danger)" }}>ספק תשלום מדומה. לפיתוח ובדיקות בלבד</b></p>
      <h1>תשלום sandbox</h1>
      <p>סכום: <Money agorot={s.amountAgorot} />, אין חיוב אמיתי ולא יופק מסמך תשלום.</p>
      <p className="muted">הלחיצה שולחת webhook חתום לשרת, והשרת מאמת אותו כמו עם ספק אמיתי. דף זה אינו קיים בסביבת production.</p>
      {err ? <div className="error-summary" role="alert">{err}</div> : null}
      {s.status !== "pending" ? <Notice>הסשן כבר טופל ({s.status}).</Notice> : null}
      <div className="row">
        <Btn busy={busy === "paid"} disabled={busy !== null || s.status !== "pending"} onClick={() => go("paid")}>הדמיית תשלום מוצלח</Btn>
        <Btn variant="danger" busy={busy === "failed"} disabled={busy !== null || s.status !== "pending"} onClick={() => go("failed")}>הדמיית תשלום שנכשל</Btn>
        <Btn variant="ghost" onClick={() => router.push(`/checkout/return?order=${s.orderId}`)}>חזרה לאתר בלי תשלום</Btn>
      </div>
    </div>
  );
}
export default function Page({ params }: { params: Promise<{ session: string }> }) {
  const { session } = use(params);
  return <AuthGate><Suspense><Body sessionId={session} /></Suspense></AuthGate>;
}
