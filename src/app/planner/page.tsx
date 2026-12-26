"use client";
import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { priceLine } from "@convex/lib/pricing";
import { Btn, Field, Loading, Money, Notice, PageHero } from "@/components/ui";
import { SelectionControls } from "@/components/SelectionControls";
import { GalleryButton } from "@/components/Gallery";
import { BREAKFAST_NOTE, SERVICE_GALLERY, SERVICE_PHOTO } from "@/lib/service-media";
import { useOffers } from "@/lib/offers";
import { fromPriceAgorot } from "@/lib/pricing-display";
import { heCode } from "@/lib/errors";
import { ils } from "@/lib/format";
import { MyDayBar, TORAH_DATE_HINT, useMyDay } from "@/components/MyDay";
import { GuestPlanSend } from "@/components/GuestPlanSend";
import { EMPTY_DRAFT, loadDraft, saveDraft, STAGES, STATIC_ITEMS, initialSelections, serviceStage, stageLabel, stageOrder, type Draft, type Stage, type StaticItem } from "@/lib/portal";

type Svc = NonNullable<ReturnType<typeof useQuery<typeof api.catalog.listPublished>>>[number];
type P = { model: string; [k: string]: unknown };


function costTag(svc: Svc) {
  const p = svc.pricing as P;
  if (p.model === "perPerson") return `${ils(p.perPersonAgorot as number)} לאדם`;
  const from = fromPriceAgorot(p);
  if (from === null) return "לפי הצעת מחיר";
  return p.model === "fixed" || p.model === "addonOnce" ? ils(from) : `החל מ־${ils(from)}`;
}

function Portal() {
  const me = useQuery(api.families.me);
  const services = useQuery(api.catalog.listPublished, {});
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const [loaded, setLoaded] = useState(false);
  const [stage, setStage] = useState<Stage | "all">("all");
  const { day, save: saveDay } = useMyDay();
  const date = day?.date ?? draft.date;
  const offers = useOffers();
  const [dayKind, setDayKind] = useState<"short" | "long">("short");

  // התוכנית נשמרת בדפדפן במהלך הגלישה; השמירה להמשך נעשית בחשבון (Convex).
  useEffect(() => { setDraft(loadDraft()); setLoaded(true); }, []);
  useEffect(() => { if (loaded) saveDraft(draft); }, [draft, loaded]);

  const guests = /^\d+$/.test(draft.guests.trim()) && Number(draft.guests) > 0 ? Math.min(Number(draft.guests), 2000) : null;
  const added = useMemo(() => new Set(draft.added), [draft.added]);
  const svcBySlug = useMemo(() => new Map((services ?? []).map((s) => [s.slug, s])), [services]);

  const toggleStatic = (key: string) => { setDraft((d) => ({ ...d, added: d.added.includes(key) ? d.added.filter((k) => k !== key) : [...d.added, key] })); };
  const toggleService = (svc: Svc) => {
    setDraft((d) => {
      const key = `svc:${svc.slug}`;
      if (d.added.includes(key)) {
        const remove = new Set([svc.slug]);
        for (const item of services ?? []) {
          if (item.pricing.model === "addonOnce" && item.pricing.requires === svc.slug) remove.add(item.slug);
        }
        const sel = { ...d.sel };
        for (const slug of remove) delete sel[slug];
        return { ...d, added: d.added.filter((k) => !k.startsWith("svc:") || !remove.has(k.slice(4))), sel };
      }
      return { ...d, added: [...d.added, key], sel: { ...d.sel, [svc.slug]: initialSelections(svc.pricing as P, guests) } };
    });
  };
  const setSel = (slug: string, next: Record<string, number>) => { setDraft((d) => ({ ...d, sel: { ...d.sel, [slug]: next } })); };
  const setGuests = (v: string) => {
    setDraft((d) => {
      const n = /^\d+$/.test(v.trim()) && Number(v) > 0 ? Math.min(Number(v), 2000) : null;
      const sel = { ...d.sel };
      // מספר המנות והמשתתפים מתעדכן לפי מספר האורחים, כמו בעמוד השירות
      if (n !== null) for (const slug of Object.keys(sel)) {
        const p = svcBySlug.get(slug)?.pricing as P | undefined;
        if (p?.model === "perPersonPlusOnce") sel[slug] = { portions: Math.max(n, p.minQuantity as number) };
        else if (p?.model === "perPerson") sel[slug] = { people: Math.max(n, (p.minQuantity as number | undefined) ?? 1) };
      }
      return { ...d, guests: v, sel };
    });
  };

  // סיכום: שירותים שנבחרו, עם מחיר ידוע או "לפי הצעת מחיר"
  const chosenServices = useMemo(() => draft.added.filter((k) => k.startsWith("svc:")).map((k) => svcBySlug.get(k.slice(4))).filter((s): s is Svc => !!s), [draft.added, svcBySlug]);
  const quotes = useMemo(() => {
    const slugs = new Set(chosenServices.map((s) => s.slug));
    return chosenServices.map((s) => ({ svc: s, q: priceLine({ slug: s.slug, title: s.title, pricing: s.pricing, priceVersion: s.priceVersion }, s.slug, draft.sel[s.slug] ?? {}, slugs, { approvedCentralCities: [] }) }));
  }, [chosenServices, draft.sel]);
  const chosenStatic = STATIC_ITEMS.filter((i) => added.has(i.key));
  const knownTotal = quotes.reduce((s, x) => s + (x.q.ok ? (x.q.totalAgorot ?? 0) : 0), 0);
  const quoteItems = [...quotes.filter((x) => !x.q.ok && x.q.errors.includes("QUOTE_REQUIRED")).map((x) => x.svc.title), ...chosenStatic.filter((i) => i.cost === "quote").map((i) => i.title)];
  const incomplete = quotes.filter((x) => !x.q.ok && !x.q.errors.includes("QUOTE_REQUIRED"));
  const tasks = useMemo(() => Array.from(new Set(chosenStatic.flatMap((i) => i.tasks))), [chosenStatic]);
  const dayOrder = [
    ...chosenStatic.map((i) => ({ key: i.key, title: i.title, stage: i.stage })),
    ...chosenServices.map((s) => ({ key: `svc:${s.slug}`, title: s.title, stage: serviceStage(s.slug, s.category) })),
  ].sort((a, b) => stageOrder(a.stage) - stageOrder(b.stage));
  const count = draft.added.length;
  // תקציר התוכנית לצוות, כשמשפחה שולחת אותה בלי חשבון
  const planText = [
    "פנייה מהתכנון העצמאי באתר.",
    ...(day?.name ? [`חתן בר המצווה: ${day.name}`] : []),
    ...dayOrder.map((d) => {
      const x = quotes.find((q) => `svc:${q.svc.slug}` === d.key);
      const price = x ? (x.q.ok ? ` (${ils(x.q.totalAgorot ?? 0)})` : x.q.errors.includes("QUOTE_REQUIRED") ? " (לפי הצעת מחיר)" : " (חסרה בחירה)") : chosenStatic.find((i) => i.key === d.key)?.cost === "free" ? " (ללא עלות)" : "";
      const sel = x ? Object.entries(draft.sel[x.svc.slug] ?? {}).filter(([, v]) => v > 0).map(([k, v]) => `${k}: ${v}`).join(", ") : "";
      return `• ${d.title}${price}${sel ? ` [${sel}]` : ""}`;
    }),
    `סכום ידוע: ${ils(knownTotal)}`,
  ].join("\n").slice(0, 1900);
  const PERK_SHORT: Record<string, string> = { "kotel-rabbi": "רב מנחה", "mamilla-shuttle": "שאטלים", consult: "שיחת ייעוץ" };
  const chosenPerks = chosenStatic.filter((i) => i.group === "coord").map((i) => ({ title: i.title, short: PERK_SHORT[i.key] }));

  const FEATURED = ["musicians", "photography", "scribal-experience"];
  const sameSel = (a: Record<string, number>, b: Record<string, number>) => Array.from(new Set([...Object.keys(a), ...Object.keys(b)])).every((k) => (a[k] ?? 0) === (b[k] ?? 0));
  /** אפשרויות מוכנות עם מחיר, שמוצגות בכרטיס עוד לפני ההוספה לתוכנית. */
  const quickChoices = (svc: Svc): { label: string; sel: Record<string, number>; agorot: number }[] => {
    const pr = svc.pricing as P;
    if (pr.model === "exclusiveOptions") return (pr.options as { id: string; label: string; amountAgorot: number }[]).map((o) => ({ label: o.label, sel: { [o.id]: 1 }, agorot: o.amountAgorot }));
    if (pr.model === "sumOptions") {
      const o = pr.options as Record<string, number>;
      const zero = Object.fromEntries(Object.keys(o).map((k) => [k, 0]));
      const out: { label: string; sel: Record<string, number>; agorot: number }[] = [];
      if (o.drum) out.push({ label: "שני תופים", sel: { ...zero, drum: 2 }, agorot: o.drum * 2 });
      if (o.drum && o.clarinet) out.push({ label: "קלרינט ותוף", sel: { ...zero, clarinet: 1, drum: 1 }, agorot: o.clarinet + o.drum });
      return out;
    }
    return [];
  };
  const pickQuick = (svc: Svc, sel: Record<string, number>) => {
    setDraft((d) => { const key = `svc:${svc.slug}`; return { ...d, added: d.added.includes(key) ? d.added : [...d.added, key], sel: { ...d.sel, [svc.slug]: sel } }; });
  };
  const renderSvc = (s: Svc) => {
    const on = added.has(`svc:${s.slug}`);
    const q = quotes.find((x) => x.svc.slug === s.slug)?.q;
    const pr = s.pricing as P;
    const choices = quickChoices(s);
    const needsPhotography = s.pricing.model === "addonOnce" && !added.has(`svc:${s.pricing.requires}`);
    const cur = draft.sel[s.slug] ?? {};
    const photo = SERVICE_PHOTO[s.slug];
    return (
      <li key={s.slug} className="pitem has-photo" data-on={on}>
        {photo ? (
          <span className={`pitem-photo${photo.real ? "" : " cutout"}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo.src} alt={photo.alt} loading="lazy" decoding="async" />
          </span>
        ) : null}
        <div className="pitem-head">
          <span className="pitem-stage">{on ? "✓ בתוכנית שלכם" : stageLabel(serviceStage(s.slug, s.category))}</span>
          <h3>{s.title}</h3>
          <span className={`pitem-cost${on && q?.ok ? " chosen" : ""}`}>{on && q?.ok ? <Money agorot={q.totalAgorot ?? 0} /> : costTag(s)}</span>
        </div>
        <p className="pitem-benefit">{s.description}</p>
        {choices.length ? (() => {
          const btn = (c: (typeof choices)[number]) => (
            <button key={c.label} type="button" className="quick-opt" aria-pressed={on && sameSel(cur, c.sel)} onClick={() => pickQuick(s, c.sel)}>
              <span>{c.label}</span><b>{ils(c.agorot)}</b>
            </button>
          );
          const head = choices.length > 4 ? choices.slice(0, 3) : choices;
          const rest = choices.slice(head.length);
          return (
            <div className="quick" role="group" aria-label={`בחירת אפשרות: ${s.title}`}>
              {head.map(btn)}
              {rest.length ? (
                <details className="pitem-more" open={on && rest.some((c) => sameSel(cur, c.sel))}>
                  <summary>עוד {rest.length} אפשרויות</summary>
                  <div className="quick">{rest.map(btn)}</div>
                </details>
              ) : null}
            </div>
          );
        })() : null}
        {on && pr.model === "sumOptions" ? (
          <details className="pitem-more" open={!choices.some((c) => sameSel(cur, c.sel))}>
            <summary>הרכב אחר, לפי כלי נגינה</summary>
            <div className="pitem-pick"><SelectionControls p={pr} sel={cur} setSel={(n) => setSel(s.slug, n)} name={`opt-${s.slug}`} /></div>
          </details>
        ) : on && pr.model !== "exclusiveOptions" ? (
          <div className="pitem-pick"><SelectionControls p={pr} sel={cur} setSel={(n) => setSel(s.slug, n)} name={`opt-${s.slug}`} /></div>
        ) : null}
        {s.slug === "breakfast" ? <p className="muted">{BREAKFAST_NOTE}</p> : null}
        {on && q && !q.ok ? <p className="pitem-sum" aria-live="polite">{q.errors.includes("QUOTE_REQUIRED") ? "בתוכנית, לפי הצעת מחיר." : heCode(q.errors[0])}</p> : null}
        <div className="pitem-actions">
          {on ? <button type="button" className="btn sm secondary" onClick={() => toggleService(s)}>הסרה מהתוכנית<span className="sr-only">: {s.title}</span></button>
            : choices.length ? null
            : <button type="button" className="btn sm primary" disabled={needsPhotography} onClick={() => toggleService(s)}>הוספה לתוכנית<span className="sr-only">: {s.title}</span></button>}
          {needsPhotography && !on ? <span className="muted">זמין עם חבילת צילום</span> : null}
          {SERVICE_GALLERY[s.slug] ? <GalleryButton items={SERVICE_GALLERY[s.slug].items} label={SERVICE_GALLERY[s.slug].label} /> : null}
          <Link href={`/services/${s.slug}`}>לפרטים המלאים<span className="sr-only"> על {s.title}</span></Link>
        </div>
      </li>
    );
  };
  const renderStatic = (i: StaticItem) => {
    const on = added.has(i.key);
    return (
      <li key={i.key} className="pitem" data-on={on}>
        <div className="pitem-head">
          <span className="pitem-stage">{stageLabel(i.stage)}</span>
          <h3>{i.title}</h3>
          <span className={`pitem-cost${i.cost === "free" ? " free" : ""}`}>{i.cost === "free" ? "ללא עלות" : "לפי הצעת מחיר"}</span>
        </div>
        <dl className="pitem-facts">
          <div><dt>מי מספק</dt><dd>{i.provider}</dd></div>
          <div><dt>מה מקבלים</dt><dd>{i.gets}</dd></div>
          <div><dt>איך מתאמים</dt><dd>{i.how}</dd></div>
        </dl>
        {i.details ? (
          <details className="pitem-more">
            <summary>לפירוט</summary>
            {i.details.map((d, n) => <div key={n}>{d.title ? <b>{d.title}</b> : null}<ul>{d.items.map((x) => <li key={x}>{x}</li>)}</ul></div>)}
          </details>
        ) : null}
        <div className="pitem-actions">
          <button type="button" className={`btn sm ${on ? "secondary" : "primary"}`} aria-pressed={on} onClick={() => toggleStatic(i.key)}>{on ? "הסרה מהתוכנית" : "הוספה לתוכנית"}<span className="sr-only">: {i.title}</span></button>
          {i.link ? (i.link.external
            ? <a href={i.link.href} target="_blank" rel="noopener noreferrer">{i.link.label}<span className="sr-only"> (נפתח בחלון חדש)</span></a>
            : <Link href={i.link.href}>{i.link.label}</Link>) : null}
        </div>
      </li>
    );
  };

  return (
    <div className="portal" data-nav={me ? "1" : undefined}>
      <PageHero kicker="המסלול העצמאי" title="בונים את היום שלכם, בקצב שלכם" lead="בתכנון העצמאי אתם מפיקים את בר המצווה בכוחות עצמכם. השימוש בפורטל חינם, וכל שירות בתשלום נכנס לתוכנית רק כשבוחרים בו.">
        <div className="myday-strip"><MyDayBar day={day} save={(value) => {
          saveDay(value);
          setDraft((current) => ({ ...current, date: value?.date ?? "" }));
        }} showName /></div>
        {me?.eventId ? <Link className="btn secondary sm" href="/planner/details">לפרטי האירוע ולמשימות שלכם</Link> : null}
      </PageHero>

      <section className="perks" aria-labelledby="perks-h">
        <div className="perks-head">
          <h2 id="perks-h">שלוש הטבות במתנה וללא עלות</h2>
          <p><strong>בשווי 3,000 ש״ח</strong></p>
          <p>למי שמרכיב את בר המצווה בכוחות עצמו. רוצים שנהיה איתכם יד ביד לאורך היום? <Link href="/packages">לחבילות</Link></p>
        </div>
        <ul className="perks-grid">
          {STATIC_ITEMS.filter((i) => i.group === "coord").map((i, n) => {
            const on = added.has(i.key);
            return (
              <li key={i.key} className="perk" data-on={on}>
                <span className="perk-no" aria-hidden>{n + 1}</span>
                <span className="perk-free" data-on={on}>{on ? "✓ נוסף לתכנון" : "ללא עלות"}</span>
                <h3>{i.title}</h3>
                <p>{i.gets}</p>
                <div className="perk-actions">
                  <button type="button" className={`btn sm ${on ? "secondary" : "primary"}`} aria-pressed={on} onClick={() => toggleStatic(i.key)}>{on ? "הסרה מהתוכנית" : "הוספה לתוכנית"}<span className="sr-only">: {i.title}</span></button>
                  {i.link ? <a href={i.link.href} target="_blank" rel="noopener noreferrer">{i.link.label}<span className="sr-only"> (נפתח בחלון חדש)</span></a> : null}
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <div className="portal-grid">
        <div className="portal-main">
          <p className="bridge" id="complete" aria-live="polite">
            {chosenPerks.length ? <><b>✓ נוספו לתכנון: {chosenPerks.map((i) => i.short ?? i.title).join(", ")}.</b> ממשיכים לבנות את היום שלכם.</> : <>ממשיכים לבנות את היום שלכם. בוחרים רק את מה שמתאים לכם.</>}
          </p>

          {services === undefined ? <Loading label="טוענים את השירותים…" /> : (
            <>
              <ul className="pitems featured" aria-label="שלוש התוספות שמשפחות בוחרות קודם">
                {FEATURED.map((slug) => svcBySlug.get(slug)).filter((x): x is Svc => !!x).map(renderSvc)}
              </ul>

              <section className="portal-group" aria-labelledby="g-more">
                <div className="portal-group-head more-head">
                  <h2 id="g-more">עוד ליום שלכם</h2>
                  <details className="filters-more">
                    <summary>סינון לפי שלב ביום</summary>
                    <div className="portal-filters" role="group" aria-label="סינון לפי שלב ביום">
                      <button type="button" className="chip" aria-pressed={stage === "all"} onClick={() => setStage("all")}>כל השלבים</button>
                      {STAGES.map((x) => <button key={x.id} type="button" className="chip" aria-pressed={stage === x.id} onClick={() => setStage(x.id)}>{x.label}</button>)}
                    </div>
                  </details>
                </div>
                <ul className="pitems">
                  {services.filter((x) => !FEATURED.includes(x.slug) && (stage === "all" || serviceStage(x.slug, x.category) === stage))
                    .sort((a, b) => stageOrder(serviceStage(a.slug, a.category)) - stageOrder(serviceStage(b.slug, b.category))).map(renderSvc)}
                  {STATIC_ITEMS.filter((i) => i.group === "addon" && (stage === "all" || i.stage === stage)).map(renderStatic)}
                </ul>
              </section>

              {added.has("kotel-rabbi") && added.has("svc:cantor") ? (
                <Notice>בחרתם גם רב מנחה ללא עלות וגם פייטן ורב מנחה בתשלום. בבדיקת הזמינות נוודא איתכם איזה ליווי מתאים לטקס שלכם, כדי שלא יהיה כפל.</Notice>
              ) : null}

              <details className="plan-help">
                <summary>עזרה בתכנון ולוחות זמנים לדוגמה</summary>
                <div className="plan-help-in">
                  <ul className="pitems">
                    {STATIC_ITEMS.filter((i) => i.group === "site").map(renderStatic)}
                  </ul>
          <section className="daybuild" aria-labelledby="daybuild-h">
            <div className="daybuild-head">
              <h2 id="daybuild-h">בנו את יום הבר מצווה שלכם</h2>
              <p className="muted">שני לוחות זמנים לדוגמה, מתוך החבילות שלנו. בוחרים את הקצב שמתאים לכם ובונים לפיו את היום.</p>
            </div>
            <div className="chips" role="group" aria-label="בחירת לוח זמנים">
              <button type="button" className="chip" aria-pressed={dayKind === "short"} onClick={() => setDayKind("short")}>לוח זמנים מקוצר</button>
              <button type="button" className="chip" aria-pressed={dayKind === "long"} onClick={() => setDayKind("long")}>לוח זמנים מורחב</button>
            </div>
            {offers ? (() => {
              const pkg = offers.packages.find((p) => p.id === (dayKind === "short" ? "basic" : "extended")) ?? offers.packages[dayKind === "short" ? 0 : offers.packages.length - 1];
              return (
                <div className="daybuild-body">
                  <p className="daybuild-src">{dayKind === "short" ? "מקוצר" : "מורחב"}: לפי {pkg.name}, {pkg.hours}.</p>
                  <ol className="sched">
                    {pkg.schedule.map((x) => <li key={x.time + x.title}><span className="time">{x.time}</span><div><b>{x.title}</b><p>{x.text}</p></div></li>)}
                  </ol>
                  <p className="muted">{pkg.scheduleNote}</p>
                  <p><Link className="btn secondary sm" href="/packages">ל{pkg.name}, יד ביד אתכם</Link></p>
                </div>
              );
            })() : <Loading label="טוענים את לוחות הזמנים…" />}
          </section>
                </div>
              </details>
            </>
          )}
        </div>

        <aside className="portal-summary" id="summary" aria-labelledby="sum-h" tabIndex={-1}>
          <h2 id="sum-h">התוכנית שלכם</h2>
          {day?.name ? <p><strong>בר המצווה של {day.name}</strong></p> : null}
          {count === 0 ? <p className="muted">עוד לא הוספתם דבר. התחילו מהאפשרויות ללא עלות, והוסיפו רק את מה שתרצו.</p> : (
            <>
              <section aria-labelledby="sum-day">
                <h3 id="sum-day">סדר היום</h3>
                <ol className="sum-day">{dayOrder.map((d) => <li key={d.key}><span>{stageLabel(d.stage)}</span>{d.title}</li>)}</ol>
              </section>
              {tasks.length ? (
                <section aria-labelledby="sum-tasks">
                  <h3 id="sum-tasks">משימות לתיאום</h3>
                  <ul className="sum-tasks">{tasks.map((t) => <li key={t}>{t}</li>)}</ul>
                </section>
              ) : null}
              <section aria-labelledby="sum-cost" aria-live="polite">
                <h3 id="sum-cost">עלות</h3>
                {quotes.filter((x) => x.q.ok).map((x) => <p key={x.svc.slug} className="sum-line"><span>{x.svc.title}</span><Money agorot={x.q.totalAgorot ?? 0} /></p>)}
                <p className="sum-total"><span>סכום ידוע</span><Money agorot={knownTotal} /></p>
                {quoteItems.length ? <p className="sum-quote">לפי הצעת מחיר, בנוסף לסכום: {quoteItems.join(", ")}.</p> : null}
                {incomplete.length ? <p className="sum-quote">צריך להשלים בחירה: {incomplete.map((x) => x.svc.title).join(", ")}.</p> : null}
                <p className="muted">סיכום ההזמנה מציג את סך השירותים שנבחרו ואת המקדמה.</p>
              </section>
            </>
          )}
          <section className="portal-basics" aria-labelledby="basics-h">
            <h3 id="basics-h">פרטי בר המצווה</h3>
            {!day?.name ? <Field label="שם חתן בר המצווה">{(p) => <input {...p} type="text" maxLength={30} onBlur={(e) => { const name = e.currentTarget.value.trim(); if (name) saveDay({ name, date }); }} />}</Field> : null}
            <Field label="תאריך, אם ידוע" hint={TORAH_DATE_HINT}>{(p) => <input {...p} type="date" value={date} onChange={(e) => { const value = e.target.value; setDraft((d) => ({ ...d, date: value })); saveDay(day?.name || value ? { name: day?.name ?? "", date: value } : null); }} />}</Field>
            <Field label="מספר אורחים, אם ידוע" hint="לפיו מחושבות מנות ומקומות.">{(p) => <input {...p} type="text" inputMode="numeric" value={draft.guests} onChange={(e) => setGuests(e.target.value)} />}</Field>
          </section>
          {chosenServices.length ? <Link className="btn primary" href="/checkout/plan">לסיכום ההזמנה והמקדמה</Link> : null}
          <GuestPlanSend disabled={count === 0} date={date} guests={guests} summary={planText} />
          <p className="muted">התוכנית נשמרת במכשיר הזה.</p>
        </aside>
      </div>


      {count > 0 ? (
        <div className="plan-bar no-print">
          <span><b>{count}</b> בתוכנית · סכום ידוע <Money agorot={knownTotal} /></span>
          <a className="btn primary sm" href="#summary">לסיכום</a>
        </div>
      ) : null}
    </div>
  );
}

export default function Page() { return <Suspense fallback={<Loading />}><Portal /></Suspense>; }
