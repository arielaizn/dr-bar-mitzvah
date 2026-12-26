/**
 * סרטי הקורס עם מוזיקת רקע מונמכת (מסמך התיקונים 29.11).
 * הקבצים מתארחים באתר עצמו תחת /assets/course ומחליפים את קובץ הווידאו שב-Convex לאותו שיעור.
 * כשמעלים ל-Convex גרסה חדשה של שיעור, מוחקים את ה-slug שלו מהרשימה.
 */
export const REMIXED_LESSONS = new Set<string>(Array.from({ length: 25 }, (_, i) => `lesson-${String(i + 1).padStart(2, "0")}`));

export const lessonVideoSrc = (slug: string, fallback: string) => (REMIXED_LESSONS.has(slug) ? `/assets/course/${slug}.mp4` : fallback);
