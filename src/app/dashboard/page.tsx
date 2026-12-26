"use client";
import Link from "next/link";
import { useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { AuthGate } from "@/components/AuthGate";
import { Icon, LinkBtn, Loading, Money, PhotoAsset } from "@/components/ui";
import { dateHe, LOCATION_HE, minuteToTime } from "@/lib/format";

function Body() {
  const me = useQuery(api.families.me);
  const plan = useQuery(api.planner.get, me?.eventId ? { eventId: me.eventId } : "skip");
  if (me === undefined) return <Loading />;
  if (!me?.eventId) {
    return (
      <div className="empty">
        <PhotoAsset id="family-group" alt="משפחה, להמחשה" />
        <div className="stack">
          <h1>לוח המשפחה</h1>
          <p className="lead">בואו נתחיל מהפרטים של האירוע. אפשר לשמור ולהמשיך אחר כך.</p>
          <div><LinkBtn href="/onboarding">פתיחת אירוע</LinkBtn></div>
        </div>
      </div>
    );
  }
  if (plan === undefined) return <Loading />;
  const doneTasks = plan.tasks.filter((t) => t.completedAt).length;
  const pct = plan.course.published ? Math.round((plan.course.completed / plan.course.published) * 100) : 0;
  const budget = plan.budget;
  const e = plan.event;
  return (
    <div className="stack">
      <section className="dash-hero" aria-labelledby="ev">
        <div className="stack">
          <p className="eyebrow">לוח המשפחה{me.family ? ` · ${me.family.name}` : ""}</p>
          <h1 id="ev">האירוע של {e.boyName}</h1>
          <p className="lead">{e.dateLocal ? dateHe(e.dateLocal) : "תאריך טרם נבחר"}{e.ceremonyStartMinute !== undefined ? `, ${minuteToTime(e.ceremonyStartMinute)}` : ""}</p>
          <p className="muted">{LOCATION_HE[e.location]}, {e.adults} מבוגרים, {e.children} ילדים</p>
          <div className="row"><LinkBtn href="/planner/details" variant="secondary" icon="edit">עריכת התכנון</LinkBtn><LinkBtn href="/services" icon="cart">לקטלוג השירותים</LinkBtn></div>
        </div>
        <PhotoAsset id="family-group" alt="משפחה, להמחשה" />
      </section>
      <div className="grid cols-3">
        <section className="card stack" aria-labelledby="tk">
          <h2 id="tk">משימות</h2>
          <p><b>{doneTasks}</b> מתוך <b>{plan.tasks.length}</b> הושלמו</p>
          <div className="meter" role="progressbar" aria-label="התקדמות משימות" aria-valuemin={0} aria-valuemax={plan.tasks.length} aria-valuenow={doneTasks}><span style={{ width: `${plan.tasks.length ? (doneTasks / plan.tasks.length) * 100 : 0}%` }} /></div>
          <div><Link className="btn secondary sm" href="/planner/details">לכל המשימות</Link></div>
        </section>
        <section className="card stack" aria-labelledby="cr">
          <h2 id="cr">הקורס</h2>
          {plan.course.published === 0 ? <p className="muted">השיעורים עדיין בהכנה. נציג אותם כאן לאחר שהחומר יאושר.</p> : (
            <>
              <p>{plan.course.completed} מתוך {plan.course.published} שיעורים ({pct}%)</p>
              <div className="meter" role="progressbar" aria-label="התקדמות בקורס" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}><span style={{ width: `${pct}%` }} /></div>
            </>
          )}
          <div><Link className="btn secondary sm" href="/academy">לקורס</Link></div>
        </section>
        <section className="card stack" aria-labelledby="bd">
          <h2 id="bd">הסל וההזמנות</h2>
          <p>בסל: <Money agorot={budget.cartAgorot} />, שולם: <Money agorot={budget.paidAgorot} /></p>
          <div className="row"><Link className="btn secondary sm" href="/cart">לסל</Link><Link className="btn secondary sm" href="/orders">להזמנות</Link></div>
        </section>
      </div>
    </div>
  );
}
export default function Page() { return <AuthGate><Body /></AuthGate>; }
