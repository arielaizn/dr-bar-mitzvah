/* נוצר אוטומטית מהמדיה של ד״ר בר מצווה (דרייב, דף הנחיתה, Google Photos, ספריית הסרטים). */
export type GalleryItem =
  | { type: "image"; src: string; thumb: string; w: number; h: number; alt: string; caption?: string }
  | { type: "video"; src: string; poster: string; w: number; h: number; alt: string; caption?: string; duration?: number }
  | { type: "vimeo"; id: string; hash?: string; poster: string; w: number; h: number; alt: string; caption?: string; duration?: number };

export const productionPhotos: GalleryItem[] = [
 {
  "type": "image",
  "src": "/assets/gallery/production/l1.webp",
  "thumb": "/assets/gallery/production/l1-t.webp",
  "w": 1514,
  "h": 1016,
  "alt": "מאירוע בהפקת ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/production/l2.webp",
  "thumb": "/assets/gallery/production/l2-t.webp",
  "w": 1516,
  "h": 1016,
  "alt": "מאירוע בהפקת ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/production/l3.webp",
  "thumb": "/assets/gallery/production/l3-t.webp",
  "w": 1067,
  "h": 1600,
  "alt": "מאירוע בהפקת ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/production/l4.webp",
  "thumb": "/assets/gallery/production/l4-t.webp",
  "w": 1600,
  "h": 1215,
  "alt": "מאירוע בהפקת ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/production/l5.webp",
  "thumb": "/assets/gallery/production/l5-t.webp",
  "w": 1516,
  "h": 1016,
  "alt": "מאירוע בהפקת ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/production/l6.webp",
  "thumb": "/assets/gallery/production/l6-t.webp",
  "w": 1600,
  "h": 1067,
  "alt": "מאירוע בהפקת ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/production/l7.webp",
  "thumb": "/assets/gallery/production/l7-t.webp",
  "w": 1516,
  "h": 1016,
  "alt": "מאירוע בהפקת ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/production/d00.webp",
  "thumb": "/assets/gallery/production/d00-t.webp",
  "w": 1200,
  "h": 1800,
  "alt": "מאירוע בר מצווה בהפקת ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/production/d01.webp",
  "thumb": "/assets/gallery/production/d01-t.webp",
  "w": 1200,
  "h": 1800,
  "alt": "מאירוע בר מצווה בהפקת ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/production/d02.webp",
  "thumb": "/assets/gallery/production/d02-t.webp",
  "w": 1200,
  "h": 1800,
  "alt": "מאירוע בר מצווה בהפקת ד״ר בר מצווה בממילא"
 },
 {
  "type": "image",
  "src": "/assets/gallery/production/d03.webp",
  "thumb": "/assets/gallery/production/d03-t.webp",
  "w": 1800,
  "h": 1200,
  "alt": "מאירוע בר מצווה בהפקת ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/production/d04.webp",
  "thumb": "/assets/gallery/production/d04-t.webp",
  "w": 1800,
  "h": 1200,
  "alt": "מאירוע בר מצווה בהפקת ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/production/d05.webp",
  "thumb": "/assets/gallery/production/d05-t.webp",
  "w": 1800,
  "h": 1200,
  "alt": "מאירוע בר מצווה בהפקת ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/production/d06.webp",
  "thumb": "/assets/gallery/production/d06-t.webp",
  "w": 1800,
  "h": 1200,
  "alt": "מאירוע בר מצווה בהפקת ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/production/d07.webp",
  "thumb": "/assets/gallery/production/d07-t.webp",
  "w": 1800,
  "h": 1200,
  "alt": "מאירוע בר מצווה בהפקת ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/production/d08.webp",
  "thumb": "/assets/gallery/production/d08-t.webp",
  "w": 1800,
  "h": 1200,
  "alt": "מאירוע בר מצווה בהפקת ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/production/d09.webp",
  "thumb": "/assets/gallery/production/d09-t.webp",
  "w": 1800,
  "h": 1200,
  "alt": "מאירוע בר מצווה בהפקת ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/production/d10.webp",
  "thumb": "/assets/gallery/production/d10-t.webp",
  "w": 1800,
  "h": 1200,
  "alt": "מאירוע בר מצווה בהפקת ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/production/d11.webp",
  "thumb": "/assets/gallery/production/d11-t.webp",
  "w": 1800,
  "h": 1200,
  "alt": "מאירוע בר מצווה בהפקת ד״ר בר מצווה בטקס העלייה לתורה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/production/d12.webp",
  "thumb": "/assets/gallery/production/d12-t.webp",
  "w": 1800,
  "h": 1200,
  "alt": "מאירוע בר מצווה בהפקת ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/production/d13.webp",
  "thumb": "/assets/gallery/production/d13-t.webp",
  "w": 1800,
  "h": 1200,
  "alt": "מאירוע בר מצווה בהפקת ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/production/d14.webp",
  "thumb": "/assets/gallery/production/d14-t.webp",
  "w": 1800,
  "h": 1200,
  "alt": "מאירוע בר מצווה בהפקת ד״ר בר מצווה ליד הכותל"
 },
 {
  "type": "image",
  "src": "/assets/gallery/production/d15.webp",
  "thumb": "/assets/gallery/production/d15-t.webp",
  "w": 1800,
  "h": 1200,
  "alt": "מאירוע בר מצווה בהפקת ד״ר בר מצווה בממילא"
 },
 {
  "type": "image",
  "src": "/assets/gallery/production/d16.webp",
  "thumb": "/assets/gallery/production/d16-t.webp",
  "w": 1800,
  "h": 1200,
  "alt": "מאירוע בר מצווה בהפקת ד״ר בר מצווה בממילא"
 },
 {
  "type": "image",
  "src": "/assets/gallery/production/d17.webp",
  "thumb": "/assets/gallery/production/d17-t.webp",
  "w": 1800,
  "h": 1200,
  "alt": "מאירוע בר מצווה בהפקת ד״ר בר מצווה בממילא"
 },
 {
  "type": "image",
  "src": "/assets/gallery/production/d18.webp",
  "thumb": "/assets/gallery/production/d18-t.webp",
  "w": 1800,
  "h": 1200,
  "alt": "מאירוע בר מצווה בהפקת ד״ר בר מצווה בממילא"
 },
 {
  "type": "image",
  "src": "/assets/gallery/production/d19.webp",
  "thumb": "/assets/gallery/production/d19-t.webp",
  "w": 1800,
  "h": 1200,
  "alt": "מאירוע בר מצווה בהפקת ד״ר בר מצווה בתהלוכה ברובע היהודי"
 },
 {
  "type": "image",
  "src": "/assets/gallery/production/d20.webp",
  "thumb": "/assets/gallery/production/d20-t.webp",
  "w": 1800,
  "h": 1200,
  "alt": "מאירוע בר מצווה בהפקת ד״ר בר מצווה בתהלוכה ברובע היהודי"
 },
 {
  "type": "image",
  "src": "/assets/gallery/production/d21.webp",
  "thumb": "/assets/gallery/production/d21-t.webp",
  "w": 1201,
  "h": 1800,
  "alt": "מאירוע בר מצווה בהפקת ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/production/d22.webp",
  "thumb": "/assets/gallery/production/d22-t.webp",
  "w": 1800,
  "h": 1201,
  "alt": "מאירוע בר מצווה בהפקת ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/production/d23.webp",
  "thumb": "/assets/gallery/production/d23-t.webp",
  "w": 1800,
  "h": 1201,
  "alt": "מאירוע בר מצווה בהפקת ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/production/d25.webp",
  "thumb": "/assets/gallery/production/d25-t.webp",
  "w": 1800,
  "h": 1201,
  "alt": "מאירוע בר מצווה בהפקת ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/production/d27.webp",
  "thumb": "/assets/gallery/production/d27-t.webp",
  "w": 1201,
  "h": 1800,
  "alt": "מאירוע בר מצווה בהפקת ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/production/d28.webp",
  "thumb": "/assets/gallery/production/d28-t.webp",
  "w": 1800,
  "h": 1201,
  "alt": "מאירוע בר מצווה בהפקת ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/production/d29.webp",
  "thumb": "/assets/gallery/production/d29-t.webp",
  "w": 1800,
  "h": 1200,
  "alt": "מאירוע בר מצווה בהפקת ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/production/d30.webp",
  "thumb": "/assets/gallery/production/d30-t.webp",
  "w": 1800,
  "h": 1200,
  "alt": "מאירוע בר מצווה בהפקת ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/production/d31.webp",
  "thumb": "/assets/gallery/production/d31-t.webp",
  "w": 1800,
  "h": 1200,
  "alt": "מאירוע בר מצווה בהפקת ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/production/d32.webp",
  "thumb": "/assets/gallery/production/d32-t.webp",
  "w": 1200,
  "h": 1800,
  "alt": "מאירוע בר מצווה בהפקת ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/production/d33.webp",
  "thumb": "/assets/gallery/production/d33-t.webp",
  "w": 1800,
  "h": 1200,
  "alt": "מאירוע בר מצווה בהפקת ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/production/d34.webp",
  "thumb": "/assets/gallery/production/d34-t.webp",
  "w": 1800,
  "h": 1200,
  "alt": "מאירוע בר מצווה בהפקת ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/production/d35.webp",
  "thumb": "/assets/gallery/production/d35-t.webp",
  "w": 1800,
  "h": 1200,
  "alt": "מאירוע בר מצווה בהפקת ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/production/d36.webp",
  "thumb": "/assets/gallery/production/d36-t.webp",
  "w": 1800,
  "h": 1195,
  "alt": "מאירוע בר מצווה בהפקת ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/production/d37.webp",
  "thumb": "/assets/gallery/production/d37-t.webp",
  "w": 1800,
  "h": 684,
  "alt": "מאירוע בר מצווה בהפקת ד״ר בר מצווה בממילא"
 },
 {
  "type": "image",
  "src": "/assets/gallery/production/d38.webp",
  "thumb": "/assets/gallery/production/d38-t.webp",
  "w": 1728,
  "h": 1152,
  "alt": "מאירוע בר מצווה בהפקת ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/production/d39.webp",
  "thumb": "/assets/gallery/production/d39-t.webp",
  "w": 1600,
  "h": 1241,
  "alt": "מאירוע בר מצווה בהפקת ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/production/d41.webp",
  "thumb": "/assets/gallery/production/d41-t.webp",
  "w": 1600,
  "h": 1200,
  "alt": "מאירוע בר מצווה בהפקת ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/production/d42.webp",
  "thumb": "/assets/gallery/production/d42-t.webp",
  "w": 1600,
  "h": 1180,
  "alt": "מאירוע בר מצווה בהפקת ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/production/d43.webp",
  "thumb": "/assets/gallery/production/d43-t.webp",
  "w": 1600,
  "h": 1152,
  "alt": "מאירוע בר מצווה בהפקת ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/production/d44.webp",
  "thumb": "/assets/gallery/production/d44-t.webp",
  "w": 1600,
  "h": 1067,
  "alt": "מאירוע בר מצווה בהפקת ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/production/d45.webp",
  "thumb": "/assets/gallery/production/d45-t.webp",
  "w": 1600,
  "h": 1067,
  "alt": "מאירוע בר מצווה בהפקת ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/production/d46.webp",
  "thumb": "/assets/gallery/production/d46-t.webp",
  "w": 1600,
  "h": 1067,
  "alt": "מאירוע בר מצווה בהפקת ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/production/d47.webp",
  "thumb": "/assets/gallery/production/d47-t.webp",
  "w": 1600,
  "h": 1067,
  "alt": "מאירוע בר מצווה בהפקת ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/production/d48.webp",
  "thumb": "/assets/gallery/production/d48-t.webp",
  "w": 1600,
  "h": 1067,
  "alt": "מאירוע בר מצווה בהפקת ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/production/d49.webp",
  "thumb": "/assets/gallery/production/d49-t.webp",
  "w": 1600,
  "h": 1067,
  "alt": "מאירוע בר מצווה בהפקת ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/production/d50.webp",
  "thumb": "/assets/gallery/production/d50-t.webp",
  "w": 1600,
  "h": 1067,
  "alt": "מאירוע בר מצווה בהפקת ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/production/d51.webp",
  "thumb": "/assets/gallery/production/d51-t.webp",
  "w": 1600,
  "h": 1067,
  "alt": "מאירוע בר מצווה בהפקת ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/production/d52.webp",
  "thumb": "/assets/gallery/production/d52-t.webp",
  "w": 1600,
  "h": 1067,
  "alt": "מאירוע בר מצווה בהפקת ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/production/d53.webp",
  "thumb": "/assets/gallery/production/d53-t.webp",
  "w": 1067,
  "h": 1600,
  "alt": "מאירוע בר מצווה בהפקת ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/production/d54.webp",
  "thumb": "/assets/gallery/production/d54-t.webp",
  "w": 1600,
  "h": 1067,
  "alt": "מאירוע בר מצווה בהפקת ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/production/d55.webp",
  "thumb": "/assets/gallery/production/d55-t.webp",
  "w": 1600,
  "h": 1066,
  "alt": "מאירוע בר מצווה בהפקת ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/production/d56.webp",
  "thumb": "/assets/gallery/production/d56-t.webp",
  "w": 1600,
  "h": 1066,
  "alt": "מאירוע בר מצווה בהפקת ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/production/d57.webp",
  "thumb": "/assets/gallery/production/d57-t.webp",
  "w": 1600,
  "h": 1066,
  "alt": "מאירוע בר מצווה בהפקת ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/production/d58.webp",
  "thumb": "/assets/gallery/production/d58-t.webp",
  "w": 1600,
  "h": 1066,
  "alt": "מאירוע בר מצווה בהפקת ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/production/d59.webp",
  "thumb": "/assets/gallery/production/d59-t.webp",
  "w": 1066,
  "h": 1600,
  "alt": "מאירוע בר מצווה בהפקת ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/production/d60.webp",
  "thumb": "/assets/gallery/production/d60-t.webp",
  "w": 1600,
  "h": 1066,
  "alt": "מאירוע בר מצווה בהפקת ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/production/d61.webp",
  "thumb": "/assets/gallery/production/d61-t.webp",
  "w": 1600,
  "h": 1066,
  "alt": "מאירוע בר מצווה בהפקת ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/production/d62.webp",
  "thumb": "/assets/gallery/production/d62-t.webp",
  "w": 1568,
  "h": 1045,
  "alt": "מאירוע בר מצווה בהפקת ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/production/d63.webp",
  "thumb": "/assets/gallery/production/d63-t.webp",
  "w": 1514,
  "h": 1016,
  "alt": "מאירוע בר מצווה בהפקת ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/production/d64.webp",
  "thumb": "/assets/gallery/production/d64-t.webp",
  "w": 1440,
  "h": 961,
  "alt": "מאירוע בר מצווה בהפקת ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/production/d65.webp",
  "thumb": "/assets/gallery/production/d65-t.webp",
  "w": 1200,
  "h": 795,
  "alt": "מאירוע בר מצווה בהפקת ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/production/d66.webp",
  "thumb": "/assets/gallery/production/d66-t.webp",
  "w": 1000,
  "h": 700,
  "alt": "מאירוע בר מצווה בהפקת ד״ר בר מצווה בגן הארכיאולוגי דוידסון"
 },
 {
  "type": "image",
  "src": "/assets/gallery/production/d67.webp",
  "thumb": "/assets/gallery/production/d67-t.webp",
  "w": 1000,
  "h": 700,
  "alt": "מאירוע בר מצווה בהפקת ד״ר בר מצווה בגן הארכיאולוגי דוידסון"
 },
 {
  "type": "image",
  "src": "/assets/gallery/production/d68.webp",
  "thumb": "/assets/gallery/production/d68-t.webp",
  "w": 1000,
  "h": 700,
  "alt": "מאירוע בר מצווה בהפקת ד״ר בר מצווה בבית הכנסת החורבה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/production/d69.webp",
  "thumb": "/assets/gallery/production/d69-t.webp",
  "w": 1020,
  "h": 680,
  "alt": "מאירוע בר מצווה בהפקת ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/production/d70.webp",
  "thumb": "/assets/gallery/production/d70-t.webp",
  "w": 689,
  "h": 918,
  "alt": "מאירוע בר מצווה בהפקת ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/production/d71.webp",
  "thumb": "/assets/gallery/production/d71-t.webp",
  "w": 1024,
  "h": 559,
  "alt": "מאירוע בר מצווה בהפקת ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/production/d72.webp",
  "thumb": "/assets/gallery/production/d72-t.webp",
  "w": 737,
  "h": 737,
  "alt": "מאירוע בר מצווה בהפקת ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/production/d73.webp",
  "thumb": "/assets/gallery/production/d73-t.webp",
  "w": 1001,
  "h": 474,
  "alt": "מאירוע בר מצווה בהפקת ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/production/d74.webp",
  "thumb": "/assets/gallery/production/d74-t.webp",
  "w": 720,
  "h": 480,
  "alt": "מאירוע בר מצווה בהפקת ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/production/d75.webp",
  "thumb": "/assets/gallery/production/d75-t.webp",
  "w": 593,
  "h": 395,
  "alt": "מאירוע בר מצווה בהפקת ד״ר בר מצווה"
 }
];

export const musiciansPhotos: GalleryItem[] = [
 {
  "type": "image",
  "src": "/assets/gallery/musicians/00.webp",
  "thumb": "/assets/gallery/musicians/00-t.webp",
  "w": 1800,
  "h": 1200,
  "alt": "תהלוכת נגנים מאירוע של ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/musicians/01.webp",
  "thumb": "/assets/gallery/musicians/01-t.webp",
  "w": 1600,
  "h": 1200,
  "alt": "תהלוכת נגנים מאירוע של ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/musicians/02.webp",
  "thumb": "/assets/gallery/musicians/02-t.webp",
  "w": 1516,
  "h": 1016,
  "alt": "תהלוכת נגנים מאירוע של ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/musicians/03.webp",
  "thumb": "/assets/gallery/musicians/03-t.webp",
  "w": 1516,
  "h": 1016,
  "alt": "תהלוכת נגנים מאירוע של ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/musicians/04.webp",
  "thumb": "/assets/gallery/musicians/04-t.webp",
  "w": 683,
  "h": 1016,
  "alt": "תהלוכת נגנים מאירוע של ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/musicians/05.webp",
  "thumb": "/assets/gallery/musicians/05-t.webp",
  "w": 1514,
  "h": 1016,
  "alt": "תהלוכת נגנים מאירוע של ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/musicians/06.webp",
  "thumb": "/assets/gallery/musicians/06-t.webp",
  "w": 1800,
  "h": 1200,
  "alt": "תהלוכת נגנים מאירוע של ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/musicians/07.webp",
  "thumb": "/assets/gallery/musicians/07-t.webp",
  "w": 1800,
  "h": 1200,
  "alt": "תהלוכת נגנים מאירוע של ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/musicians/08.webp",
  "thumb": "/assets/gallery/musicians/08-t.webp",
  "w": 1800,
  "h": 1200,
  "alt": "תהלוכת נגנים מאירוע של ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/musicians/09.webp",
  "thumb": "/assets/gallery/musicians/09-t.webp",
  "w": 1800,
  "h": 1207,
  "alt": "תהלוכת נגנים מאירוע של ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/musicians/10.webp",
  "thumb": "/assets/gallery/musicians/10-t.webp",
  "w": 1800,
  "h": 1207,
  "alt": "תהלוכת נגנים מאירוע של ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/musicians/11.webp",
  "thumb": "/assets/gallery/musicians/11-t.webp",
  "w": 1800,
  "h": 1207,
  "alt": "תהלוכת נגנים מאירוע של ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/musicians/12.webp",
  "thumb": "/assets/gallery/musicians/12-t.webp",
  "w": 1800,
  "h": 1207,
  "alt": "תהלוכת נגנים מאירוע של ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/musicians/14.webp",
  "thumb": "/assets/gallery/musicians/14-t.webp",
  "w": 1516,
  "h": 1016,
  "alt": "תהלוכת נגנים מאירוע של ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/musicians/15.webp",
  "thumb": "/assets/gallery/musicians/15-t.webp",
  "w": 1516,
  "h": 1016,
  "alt": "תהלוכת נגנים מאירוע של ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/musicians/16.webp",
  "thumb": "/assets/gallery/musicians/16-t.webp",
  "w": 1800,
  "h": 1423,
  "alt": "תהלוכת נגנים מאירוע של ד״ר בר מצווה"
 }
];

export const cantorPhotos: GalleryItem[] = [
 {
  "type": "image",
  "src": "/assets/gallery/cantor/00.webp",
  "thumb": "/assets/gallery/cantor/00-t.webp",
  "w": 1800,
  "h": 1200,
  "alt": "טקס עם פייטן, מאירוע של ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/cantor/01.webp",
  "thumb": "/assets/gallery/cantor/01-t.webp",
  "w": 1514,
  "h": 1016,
  "alt": "טקס עם פייטן, מאירוע של ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/cantor/02.webp",
  "thumb": "/assets/gallery/cantor/02-t.webp",
  "w": 1516,
  "h": 1016,
  "alt": "טקס עם פייטן, מאירוע של ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/cantor/03.webp",
  "thumb": "/assets/gallery/cantor/03-t.webp",
  "w": 1514,
  "h": 1016,
  "alt": "טקס עם פייטן, מאירוע של ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/cantor/04.webp",
  "thumb": "/assets/gallery/cantor/04-t.webp",
  "w": 1514,
  "h": 1016,
  "alt": "טקס עם פייטן, מאירוע של ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/cantor/05.webp",
  "thumb": "/assets/gallery/cantor/05-t.webp",
  "w": 1800,
  "h": 1200,
  "alt": "טקס עם פייטן, מאירוע של ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/cantor/06.webp",
  "thumb": "/assets/gallery/cantor/06-t.webp",
  "w": 955,
  "h": 586,
  "alt": "טקס עם פייטן, מאירוע של ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/cantor/07.webp",
  "thumb": "/assets/gallery/cantor/07-t.webp",
  "w": 1600,
  "h": 1066,
  "alt": "טקס עם פייטן, מאירוע של ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/cantor/08.webp",
  "thumb": "/assets/gallery/cantor/08-t.webp",
  "w": 1800,
  "h": 1207,
  "alt": "טקס עם פייטן, מאירוע של ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/cantor/09.webp",
  "thumb": "/assets/gallery/cantor/09-t.webp",
  "w": 1800,
  "h": 1207,
  "alt": "טקס עם פייטן, מאירוע של ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/cantor/10.webp",
  "thumb": "/assets/gallery/cantor/10-t.webp",
  "w": 1800,
  "h": 1207,
  "alt": "טקס עם פייטן, מאירוע של ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/cantor/11.webp",
  "thumb": "/assets/gallery/cantor/11-t.webp",
  "w": 1800,
  "h": 1207,
  "alt": "טקס עם פייטן, מאירוע של ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/cantor/12.webp",
  "thumb": "/assets/gallery/cantor/12-t.webp",
  "w": 1800,
  "h": 1201,
  "alt": "טקס עם פייטן, מאירוע של ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/cantor/13.webp",
  "thumb": "/assets/gallery/cantor/13-t.webp",
  "w": 960,
  "h": 644,
  "alt": "טקס עם פייטן, מאירוע של ד״ר בר מצווה"
 }
];

export const ezratIsraelPhotos: GalleryItem[] = [
 {
  "type": "image",
  "src": "/assets/gallery/ezrat-israel/00.webp",
  "thumb": "/assets/gallery/ezrat-israel/00-t.webp",
  "w": 1600,
  "h": 1068,
  "alt": "טקס בעזרת ישראל, מאירוע של ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/ezrat-israel/01.webp",
  "thumb": "/assets/gallery/ezrat-israel/01-t.webp",
  "w": 1504,
  "h": 1004,
  "alt": "טקס בעזרת ישראל, מאירוע של ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/ezrat-israel/02.webp",
  "thumb": "/assets/gallery/ezrat-israel/02-t.webp",
  "w": 1044,
  "h": 677,
  "alt": "טקס בעזרת ישראל, מאירוע של ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/ezrat-israel/03.webp",
  "thumb": "/assets/gallery/ezrat-israel/03-t.webp",
  "w": 848,
  "h": 564,
  "alt": "טקס בעזרת ישראל, מאירוע של ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/ezrat-israel/04.webp",
  "thumb": "/assets/gallery/ezrat-israel/04-t.webp",
  "w": 1595,
  "h": 949,
  "alt": "טקס בעזרת ישראל, מאירוע של ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/ezrat-israel/05.webp",
  "thumb": "/assets/gallery/ezrat-israel/05-t.webp",
  "w": 1600,
  "h": 1068,
  "alt": "טקס בעזרת ישראל, מאירוע של ד״ר בר מצווה"
 },
 {
  "type": "image",
  "src": "/assets/gallery/ezrat-israel/06.webp",
  "thumb": "/assets/gallery/ezrat-israel/06-t.webp",
  "w": 1308,
  "h": 1202,
  "alt": "מפת רחבת הכותל: רחבת התפילה, מתחם המשפחות ועזרת ישראל"
 }
];

export const shaarHashamayimPhotos: GalleryItem[] = [
 {
  "type": "image",
  "src": "/assets/gallery/shaar-hashamayim/00.webp",
  "thumb": "/assets/gallery/shaar-hashamayim/00-t.webp",
  "w": 738,
  "h": 414,
  "alt": "מיצג שער השמיים"
 },
 {
  "type": "image",
  "src": "/assets/gallery/shaar-hashamayim/01.webp",
  "thumb": "/assets/gallery/shaar-hashamayim/01-t.webp",
  "w": 678,
  "h": 452,
  "alt": "מיצג שער השמיים"
 },
 {
  "type": "image",
  "src": "/assets/gallery/shaar-hashamayim/02.webp",
  "thumb": "/assets/gallery/shaar-hashamayim/02-t.webp",
  "w": 678,
  "h": 452,
  "alt": "מיצג שער השמיים"
 },
 {
  "type": "image",
  "src": "/assets/gallery/shaar-hashamayim/03.webp",
  "thumb": "/assets/gallery/shaar-hashamayim/03-t.webp",
  "w": 548,
  "h": 350,
  "alt": "מיצג שער השמיים"
 },
 {
  "type": "image",
  "src": "/assets/gallery/shaar-hashamayim/04.webp",
  "thumb": "/assets/gallery/shaar-hashamayim/04-t.webp",
  "w": 1800,
  "h": 1201,
  "alt": "מיצג שער השמיים"
 }
];

export const ceremonyFilms: GalleryItem[] = [
 {
  "type": "video",
  "src": "/assets/films/1124490239.mp4",
  "poster": "/assets/films/1124490239.webp",
  "w": 720,
  "h": 1280,
  "alt": "סרט: טקס חניכה, סרט 1",
  "caption": "טקס חניכה, סרט 1",
  "duration": 68
 },
 {
  "type": "video",
  "src": "/assets/films/1124491603.mp4",
  "poster": "/assets/films/1124491603.webp",
  "w": 720,
  "h": 1280,
  "alt": "סרט: טקס חניכה, סרט 2",
  "caption": "טקס חניכה, סרט 2",
  "duration": 72
 }
];

export const venueFilms: GalleryItem[] = [
 {
  "type": "vimeo",
  "id": "1212943280",
  "poster": "/assets/films/1212943280.webp",
  "w": 240,
  "h": 426,
  "alt": "סרט: ד״ר מצווה, סרט תדמית",
  "caption": "ד״ר מצווה, סרט תדמית",
  "duration": 54
 },
 {
  "type": "vimeo",
  "id": "1212942384",
  "poster": "/assets/films/1212942384.webp",
  "w": 240,
  "h": 426,
  "alt": "סרט: מגדל דוד, מעוצב",
  "caption": "מגדל דוד, מעוצב",
  "duration": 38
 },
 {
  "type": "vimeo",
  "id": "1212953618",
  "poster": "/assets/films/1212953618.webp",
  "w": 426,
  "h": 240,
  "alt": "סרט: מגדל דוד, סטנדרט",
  "caption": "מגדל דוד, סטנדרט",
  "duration": 3349
 },
 {
  "type": "vimeo",
  "id": "1212944501",
  "poster": "/assets/films/1212944501.webp",
  "w": 240,
  "h": 426,
  "alt": "סרט: מגדל דוד, יוקרתי",
  "caption": "מגדל דוד, יוקרתי",
  "duration": 99
 },
 {
  "type": "vimeo",
  "id": "1212944065",
  "poster": "/assets/films/1212944065.webp",
  "w": 240,
  "h": 426,
  "alt": "סרט: הכותל הדרומי",
  "caption": "הכותל הדרומי",
  "duration": 75
 },
 {
  "type": "vimeo",
  "id": "1212958251",
  "poster": "/assets/films/1212958251.webp",
  "w": 426,
  "h": 234,
  "alt": "סרט: אולם שלום, עלייה לתורה וארוחה",
  "caption": "אולם שלום, עלייה לתורה וארוחה",
  "duration": 71
 },
 {
  "type": "vimeo",
  "id": "1212950581",
  "poster": "/assets/films/1212950581.webp",
  "w": 240,
  "h": 426,
  "alt": "סרט: אולם שלום, ארוחה",
  "caption": "אולם שלום, ארוחה",
  "duration": 19
 },
 {
  "type": "vimeo",
  "id": "1212951108",
  "poster": "/assets/films/1212951108.webp",
  "w": 426,
  "h": 180,
  "alt": "סרט: מלון ממילא, מנהרות הכותל ואולם שלום, חלק 1",
  "caption": "מלון ממילא, מנהרות הכותל ואולם שלום, חלק 1",
  "duration": 152
 },
 {
  "type": "vimeo",
  "id": "1212950583",
  "poster": "/assets/films/1212950583.webp",
  "w": 240,
  "h": 426,
  "alt": "סרט: מלון ממילא, מנהרות הכותל ואולם שלום, חלק 2",
  "caption": "מלון ממילא, מנהרות הכותל ואולם שלום, חלק 2",
  "duration": 35
 },
 {
  "type": "video",
  "src": "/assets/films/1124489110.mp4",
  "poster": "/assets/films/1124489110.webp",
  "w": 720,
  "h": 1280,
  "alt": "סרט: מלון ממילא, מנהרות הכותל ואולם שלום, חלק 3",
  "caption": "מלון ממילא, מנהרות הכותל ואולם שלום, חלק 3",
  "duration": 27
 },
 {
  "type": "vimeo",
  "id": "1212949416",
  "poster": "/assets/films/1212949416.webp",
  "w": 240,
  "h": 426,
  "alt": "סרט: בית הכנסת במנהרות הכותל, חלק 1",
  "caption": "בית הכנסת במנהרות הכותל, חלק 1",
  "duration": 51
 },
 {
  "type": "vimeo",
  "id": "1212949433",
  "poster": "/assets/films/1212949433.webp",
  "w": 240,
  "h": 426,
  "alt": "סרט: בית הכנסת במנהרות הכותל, חלק 2",
  "caption": "בית הכנסת במנהרות הכותל, חלק 2",
  "duration": 34
 },
 {
  "type": "vimeo",
  "id": "1212949419",
  "poster": "/assets/films/1212949419.webp",
  "w": 240,
  "h": 426,
  "alt": "סרט: בית הכנסת במנהרות הכותל, חלק 3",
  "caption": "בית הכנסת במנהרות הכותל, חלק 3",
  "duration": 32
 },
 {
  "type": "vimeo",
  "id": "1212949417",
  "poster": "/assets/films/1212949417.webp",
  "w": 240,
  "h": 426,
  "alt": "סרט: רופטופ ממילא",
  "caption": "רופטופ ממילא",
  "duration": 34
 },
 {
  "type": "vimeo",
  "id": "1212949996",
  "poster": "/assets/films/1212949996.webp",
  "w": 240,
  "h": 426,
  "alt": "סרט: אולם מול החומות, חלק 1",
  "caption": "אולם מול החומות, חלק 1",
  "duration": 69
 },
 {
  "type": "vimeo",
  "id": "1212950106",
  "poster": "/assets/films/1212950106.webp",
  "w": 238,
  "h": 426,
  "alt": "סרט: אולם מול החומות, חלק 2",
  "caption": "אולם מול החומות, חלק 2",
  "duration": 25
 },
 {
  "type": "vimeo",
  "id": "1212950105",
  "poster": "/assets/films/1212950105.webp",
  "w": 240,
  "h": 426,
  "alt": "סרט: אולם מול החומות, חלק 3",
  "caption": "אולם מול החומות, חלק 3",
  "duration": 65
 },
 {
  "type": "vimeo",
  "id": "1212955253",
  "poster": "/assets/films/1212955253.webp",
  "w": 426,
  "h": 240,
  "alt": "סרט: בית הכנסת החורבה",
  "caption": "בית הכנסת החורבה",
  "duration": 220
 },
 {
  "type": "vimeo",
  "id": "1212943616",
  "poster": "/assets/films/1212943616.webp",
  "w": 240,
  "h": 426,
  "alt": "סרט: תחנת הרוח משכנות שאננים",
  "caption": "תחנת הרוח משכנות שאננים",
  "duration": 36
 },
 {
  "type": "vimeo",
  "id": "1212958911",
  "poster": "/assets/films/1212958911.webp",
  "w": 426,
  "h": 240,
  "alt": "סרט: אולם הכותל",
  "caption": "אולם הכותל",
  "duration": 24
 },
 {
  "type": "vimeo",
  "id": "1212958913",
  "poster": "/assets/films/1212958913.webp",
  "w": 426,
  "h": 234,
  "alt": "סרט: עלייה לתורה באולם מנורה",
  "caption": "עלייה לתורה באולם מנורה",
  "duration": 14
 },
 {
  "type": "vimeo",
  "id": "1212955450",
  "poster": "/assets/films/1212955450.webp",
  "w": 426,
  "h": 240,
  "alt": "סרט: בר מצווה בכותל, סטנדרט",
  "caption": "בר מצווה בכותל, סטנדרט",
  "duration": 222
 }
];

