import type { Metadata, Viewport } from "next";
import "@fontsource-variable/frank-ruhl-libre/wght.css";
import "@fontsource/ibm-plex-sans-hebrew/400.css";
import "@fontsource/ibm-plex-sans-hebrew/600.css";
import "./globals.css";
import "./night.css";
import { Providers } from "@/components/Providers";
import { Shell } from "@/components/Shell";

export const metadata: Metadata = {
  title: { default: "ד״ר בר מצווה. לומדים, מתכננים, מזמינים", template: "%s | ד״ר בר מצווה" },
  description: "קורס חינמי, תכנון משפחתי והזמנת שירותים לבר מצווה בכותל.",
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, maximumScale: 1, userScalable: false, viewportFit: "cover", themeColor: "#0c1a2c" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="he" dir="rtl">
      <body>
        <Providers>
          <Shell>{children}</Shell>
        </Providers>
      </body>
    </html>
  );
}
