/** סרטונים וגלריות ממסמך התיקונים (7.11), לפי slug של השירות. הגלריות מתארחות באתר עצמו. */
import { cantorPhotos, ezratIsraelPhotos, musiciansPhotos, shaarHashamayimPhotos, type GalleryItem } from "./galleries";

export type ServiceMedia = { youtube?: string; gallery?: GalleryItem[]; galleryLabel?: string; extraImage?: { id: string; alt: string } };

const serviceMedia: Record<string, ServiceMedia> = {
  musicians: { youtube: "3lK0_BSn7sM", gallery: musiciansPhotos, galleryLabel: "תמונות מהתהלוכות" },
  cantor: { youtube: "cGRiowb0ZX8", gallery: cantorPhotos, galleryLabel: "תמונות מהטקסים" },
  "ezrat-israel": { youtube: "4byTQp_VjDc", gallery: ezratIsraelPhotos, galleryLabel: "תמונות מעזרת ישראל", extraImage: { id: "ezrat-map", alt: "מפת רחבת הכותל: רחבת התפילה, מתחם המשפחות ועזרת ישראל, כניסה משער האשפות וכניסה מהרובע היהודי" } },
  "shaar-hashamayim": { gallery: shaarHashamayimPhotos, galleryLabel: "תמונות מהמיצג" },
  "scribal-experience": { youtube: "UlBmvBD2E9Q" },
};

export const ABOUT_VIDEO = { id: "pGhmdjRWiPw", start: 5 };

/** סרט התדמית מעמוד ההפקה האישית, לסיפור של ד״ר בר מצווה. */
export const PROMO_FILM = { id: "1212943280", title: "ד״ר בר מצווה, סרט תדמית", poster: "/assets/films/promo-1212943280.webp", vertical: true };

/** סרט הכותל לעמוד הקורס. */
export const KOTEL_FILM = { id: "1212955450", title: "סרטון: בר מצווה ברחבת הכותל", poster: "/assets/films/kotel-1212955450.webp" };

/** סרטי ההסבר על שני סוגי האירועים המיוחדים (מעמוד הסרטונים). */
export const EVENT_FILMS = {
  star: { id: "1028815621", title: "סרטון: מה זה אירוע כוכב", poster: "/assets/films/1028815621.webp" },
  stations: { id: "1028809818", title: "סרטון: מה זה אירוע תחנות", poster: "/assets/films/1028809818.webp" },
};

export const BRING_LIST = {
  must: ["תפילין וטלית לחתן בר המצווה ולאביו", "סוכריות, 5 ק״ג", "מים לתהלוכה ולטקס. מומלץ להצטייד בבקבוקים אישיים כמספר האורחים", "לבוש נוח ומתאים לשהייה תחת כיפת השמיים", "נעליים נוחות לצעידה"],
  small: ["כיפות עם כיתוב אישי", "מטפחות בעיצוב אישי", "מזכרות", "כובעים ושמשיות בקיץ", "כסף מזומן לטיפים", "אמצעי תשלום"],
};

/** קישור וואטסאפ מהטלפון שהוגדר בהגדרות האתר (ללא מספר מוגדר, לא מוצג). */
export function whatsappHref(phone: string | null | undefined): string | null {
  if (!phone) return null;
  let d = phone.replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  else if (d.startsWith("0")) d = "972" + d.slice(1);
  return d.length >= 9 ? `https://wa.me/${d}` : null;
}

const BREAKFAST_SIZES = [
  [1, 574, 441], [2, 586, 450], [3, 653, 450], [4, 342, 441], [5, 620, 476],
  [6, 309, 441], [8, 609, 476], [9, 1600, 1200], [10, 1448, 1086], [11, 1200, 1600], [12, 1200, 1600],
];
export const BREAKFAST_NOTE = "התמונות, הסרטונים והמקום שבו צולמו מוצגים להמחשה בלבד.";
export const breakfastPhotos: GalleryItem[] = BREAKFAST_SIZES.map(([number, w, h]) => {
  const src = `/assets/revisions/breakfast-${number}.jpg`;
  return { type: "image", src, thumb: src, w, h, alt: "ארוחת בוקר להמחשה" };
});

export const breakfastFilms: GalleryItem[] = [480, 480, 476, 476].map((w, index) => {
  const number = index + 1;
  return {
    type: "video", src: `/assets/revisions/breakfast-${number}.mp4`,
    poster: `/assets/revisions/breakfast-film-${number}.webp`,
    w, h: 848, alt: `סרטון ארוחת בוקר ${number} להמחשה`,
  };
});

export const SERVICE_MEDIA: Record<string, ServiceMedia> = {
  ...serviceMedia,
  breakfast: { gallery: breakfastPhotos, galleryLabel: "תמונות מארוחות בוקר" },
};

/** תמונת המוצר בפורטל התכנון: צילום אמיתי כשיש, אחרת האיור של השירות. */
export const SERVICE_PHOTO: Record<string, { src: string; alt: string; real: boolean }> = {
  musicians: { src: "/assets/gallery/musicians/00.webp", alt: "נגן חצוצרה בתהלוכת בר מצווה, מאירוע של ד״ר בר מצווה", real: true },
  cantor: { src: "/assets/gallery/cantor/00.webp", alt: "מתפלל עטוף בטלית ברחבת הכותל, מאירוע של ד״ר בר מצווה", real: true },
  "ezrat-israel": { src: "/assets/photos/ezrat-israel.webp", alt: "טקס עלייה לתורה משפחתי בעזרת ישראל", real: true },
  breakfast: { src: "/assets/revisions/breakfast-9.jpg", alt: "ארוחת בוקר להמחשה", real: true },
  bus: { src: "/assets/photos/bus.webp", alt: "אוטובוס הסעה, להמחשה", real: false },
  balloons: { src: "/assets/revisions/balloons.webp", alt: "טקס הפרחת בלונים ליד הכותל, מאירוע של ד״ר בר מצווה", real: true },
  photography: { src: "/assets/gallery/production/d04.webp", alt: "חתן בר מצווה מורם על הכתפיים בסמטה ברובע, צילום מאירוע של ד״ר בר מצווה", real: true },
  "shaar-hashamayim": { src: "/assets/gallery/shaar-hashamayim/00.webp", alt: "מיצג סוד הכותל המערבי", real: true },
  "scribal-experience": { src: "/assets/photos/scribe-experience.webp", alt: "נער בר מצווה כותב אות בקולמוס בחוויית הסת״ם", real: true },
};

/** גלריות ליד המוצרים בפורטל: נגנים וארוחת בוקר. לאוטובוס עדיין אין צילומים. */
export const SERVICE_GALLERY: Record<string, { items: GalleryItem[]; label: string }> = {
  musicians: { items: musiciansPhotos, label: "תמונות מהתהלוכות" },
  breakfast: { items: breakfastPhotos, label: "תמונות מארוחות בוקר" },
  cantor: { items: cantorPhotos, label: "תמונות מהטקסים" },
  "ezrat-israel": { items: ezratIsraelPhotos, label: "תמונות מעזרת ישראל" },
};
