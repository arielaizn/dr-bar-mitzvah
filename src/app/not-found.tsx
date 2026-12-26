import Link from "next/link";
export default function NotFound() {
  return <div className="card stack"><h1>הדף לא נמצא</h1><Link className="btn secondary sm" href="/">לדף הבית</Link></div>;
}
