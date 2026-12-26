"use client";
import { useEffect, useState, type FormEvent } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { AuthGate } from "@/components/AuthGate";
import { Btn, Field, Loading, useFlash } from "@/components/ui";
import { heError } from "@/lib/errors";

function Body() {
  const me = useQuery(api.families.me);
  const update = useMutation(api.families.updateContact);
  const { flash, node } = useFlash();
  const [f, setF] = useState<{ familyName: string; contactName: string; contactPhone: string } | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (me?.family && !f) setF({ familyName: me.family.name, contactName: me.family.contactName, contactPhone: me.family.contactPhone }); }, [me, f]);
  if (me === undefined || !f) return <Loading />;
  async function submit(e: FormEvent) {
    e.preventDefault(); setBusy(true);
    try { await update(f!); flash({ tone: "ok", text: "השינויים נשמרו" }); } catch (err) { flash({ tone: "bad", text: heError(err) }); } finally { setBusy(false); }
  }
  return (
    <form className="card stack" style={{ maxWidth: 520 }} onSubmit={submit}>
      <h1>פרטי קשר</h1>
      {node}
      <Field label="אימייל (לקריאה בלבד)">{(p) => <input {...p} type="email" dir="ltr" readOnly value={me?.email ?? ""} />}</Field>
      <Field label="שם המשפחה">{(p) => <input {...p} type="text" value={f.familyName} onChange={(e) => setF({ ...f, familyName: e.target.value })} />}</Field>
      <Field label="שם איש הקשר">{(p) => <input {...p} type="text" value={f.contactName} onChange={(e) => setF({ ...f, contactName: e.target.value })} />}</Field>
      <Field label="טלפון">{(p) => <input {...p} type="tel" dir="ltr" value={f.contactPhone} onChange={(e) => setF({ ...f, contactPhone: e.target.value })} />}</Field>
      <div><Btn type="submit" busy={busy}>שמירת שינויים</Btn></div>
    </form>
  );
}
export default function Page() { return <AuthGate><Body /></AuthGate>; }
