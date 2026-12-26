"use client";
import Link from "next/link";
import { Btn } from "@/components/ui";

/** Foreign or missing records render the same message so existence is never revealed. */
export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="card stack" role="alert" style={{ maxWidth: 560 }}>
      <h1>לא מצאנו את מה שחיפשתם</h1>
      <p>ייתכן שהדף אינו קיים או שאין לכם הרשאה אליו. אפשר לנסות שוב או לחזור ללוח המשפחה.</p>
      <div className="row"><Btn variant="secondary" onClick={reset}>ניסיון נוסף</Btn><Link className="btn secondary sm" href="/dashboard">ללוח המשפחה</Link></div>
    </div>
  );
}
