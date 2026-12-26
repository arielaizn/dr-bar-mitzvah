/** פרטי הקשר של שירות הלקוחות והרשתות החברתיות (מסמך התיקונים 29.11). מקור אחד לכל האתר. */
export const CS_PHONE = "050-368-0590";
export const CS_TEL = "tel:+972503680590";
export const CS_WHATSAPP = "https://wa.me/972503680590";

/** קישור וואטסאפ לשירות הלקוחות עם הודעה פותחת. */
export const waLink = (text?: string) => (text ? `${CS_WHATSAPP}?text=${encodeURIComponent(text)}` : CS_WHATSAPP);

export const SOCIAL: { id: "facebook" | "instagram" | "tiktok" | "youtube"; label: string; href: string }[] = [
  { id: "facebook", label: "פייסבוק", href: "https://www.facebook.com/profile.php?id=100063521230782" },
  { id: "instagram", label: "אינסטגרם", href: "https://www.instagram.com/shabtay_aizenshtat_dr_barmizva" },
  { id: "tiktok", label: "טיקטוק", href: "https://www.tiktok.com/@shabtay_aizenshtat" },
  { id: "youtube", label: "יוטיוב", href: "https://www.youtube.com/@%D7%A9%D7%91%D7%AA%D7%99%D7%90%D7%99%D7%96%D7%A0%D7%A9%D7%98%D7%98/featured" },
];

/** מחלקת שבתות חתן, בניהול בלהה. */
export const BILHA_PHONE = "054-292-0010";
export const BILHA_TEL = "tel:+972542920010";
export const BILHA_WHATSAPP = `https://wa.me/972542920010?text=${encodeURIComponent("שלום בלהה, אשמח לקבל פרטים על הפקת שבת חתן.")}`;

/** שנת ההקמה, כפי שנמסרה במסמך התיקונים. */
export const SINCE = 2008;
