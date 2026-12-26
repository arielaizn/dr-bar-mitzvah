"use client";
import type { ReactNode } from "react";
import { Field } from "./ui";
import { instrumentKeys, OPTION_LABELS } from "@/lib/pricing-display";
import { ils } from "@/lib/format";

type P = { model: string; [k: string]: unknown };

/** בחירת האפשרויות של שירות לפי מודל התמחור שלו. משמש בעמוד השירות ובפורטל התכנון. */
export function SelectionControls({ p, sel, setSel, name = "opt" }: { p: P; sel: Record<string, number>; setSel: (next: Record<string, number>) => void; name?: string }) {
  const set = (k: string, n: number) => setSel({ ...sel, [k]: Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0 });
  let controls: ReactNode;
  switch (p.model) {
    case "sumOptions":
      controls = (
        <fieldset className="stack"><legend>בחרו כלים וכמות (מינימום {String(p.minTotalQuantity)} נגנים)</legend>
          {instrumentKeys(p.options as object).map((k) => (
            <Field key={k} label={`${OPTION_LABELS[k] ?? k}, ${ils((p.options as Record<string, number>)[k])} לנגן`}>{(f) => <input {...f} type="number" min={0} inputMode="numeric" value={sel[k] ?? 0} onChange={(e) => set(k, Number(e.target.value))} />}</Field>
          ))}
        </fieldset>
      );
      break;
    case "perPersonPlusOnce":
      controls = <Field label="מספר מנות" hint={`מינימום ${p.minQuantity} מנות, ${ils(p.perPersonAgorot as number)} למנה + ${ils(p.onceAgorot as number)} הובלה ועריכה פעם אחת`}>{(f) => <input {...f} type="number" min={0} inputMode="numeric" value={sel.portions ?? 0} onChange={(e) => set("portions", Number(e.target.value))} />}</Field>;
      break;
    case "perPerson":
      controls = <Field label="מספר משתתפים">{(f) => <input {...f} type="number" min={1} inputMode="numeric" value={sel.people ?? 0} onChange={(e) => set("people", Number(e.target.value))} />}</Field>;
      break;
    case "exclusiveOptions":
      controls = (
        <fieldset className="stack"><legend>בחרו אפשרות אחת</legend>
          {(p.options as { id: string; label: string; amountAgorot: number }[]).map((o) => (
            <label key={o.id} className="check"><input type="radio" name={name} checked={sel[o.id] === 1} onChange={() => setSel({ [o.id]: 1 })} /><span>{o.label}, {ils(o.amountAgorot)}</span></label>
          ))}
        </fieldset>
      );
      break;
    case "fixedConditional":
      controls = <p className="muted">{String(p.seats)} מקומות, הלוך וחזור. המחיר הקבוע תקף למוצא שאושר במרכז הארץ; אחרת נתאם מחיר לפני התשלום.</p>;
      break;
    default:
      controls = <p className="muted">כמות: 1 (מחיר קבוע)</p>;
  }
  return <>{controls}</>;
}
