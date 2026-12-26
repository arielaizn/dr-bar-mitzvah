import { internalMutation } from "./_generated/server";
import { RESTAURANT_CATALOG, RESTAURANT_CATALOG_SOURCE } from "./lib/restaurantCatalog";
import menuContent from "./data/restaurant-menus.json";
import menuLinks from "./data/restaurant-menu-links.json";
import imageManifest from "./data/restaurant-images.json";

type Sections = { title: string; items: string[] }[];
const MENU_CONTENT = menuContent as unknown as Record<string, { menus?: Record<string, Sections> }>;
const LINKS: Record<string, Record<string, string>> = menuLinks;
const IMAGES = imageManifest as unknown as Record<string, { images?: string[] }>;

/** Idempotent import of the restaurant catalog (matched by slug "restaurant-<id>"). Run: npx convex run restaurantImport:run */
type Entry = {
  id: string; name: string; category: string; subtitle: string | null; area: string | null; desc: string | null; site: string | null;
  mehadrin: boolean; mehadrinLabel: string | null;
  menus: { name: string; adultAgorot: number | null; eveningAgorot: number | null; childText: string | null; service: string | null; vat: string | null; link: string | null; notes: string | null }[];
};

export const run = internalMutation({
  args: {},
  handler: async (ctx) => {
    let created = 0, updated = 0;
    for (const r of RESTAURANT_CATALOG as unknown as Entry[]) {
      const menus = r.menus.map((m) => ({
        name: m.name,
        ...(m.adultAgorot ? { adultAgorot: m.adultAgorot } : {}),
        ...(m.eveningAgorot ? { eveningAgorot: m.eveningAgorot } : {}),
        ...(m.childText ? { childText: m.childText } : {}),
        ...(m.service ? { service: m.service } : {}),
        ...(m.vat ? { vat: m.vat } : {}),
        ...(MENU_CONTENT[r.id]?.menus?.[m.name]?.length ? { sections: MENU_CONTENT[r.id].menus![m.name] } : {}),
        ...(LINKS[r.id]?.[m.name] ? { link: LINKS[r.id][m.name] } : {}),
        ...(m.notes ? { notes: m.notes } : {}),
      }));
      const prices: number[] = [];
      for (const m of menus) if (m.adultAgorot) prices.push(m.adultAgorot);
      const slug = `restaurant-${r.id}`;
      const body = {
        slug,
        name: r.name,
        description: r.desc ?? "",
        address: r.area ?? "ירושלים והסביבה",
        kosherDetails: r.mehadrinLabel ?? "",
        adultFromAgorot: prices.length ? Math.min(...prices) : undefined,
        benefit: "",
        terms: "",
        // Prices come from the supplied catalog; shown only when menus exist.
        verifiedAt: menus.length ? Date.now() : undefined,
        published: true,
        updatedAt: Date.now(),
        category: r.category,
        subtitle: r.subtitle ?? undefined,
        websiteUrl: r.site ?? undefined,
        sortOrder: Number(r.id),
        mehadrin: r.mehadrin,
        menus,
        images: IMAGES[r.id]?.images ?? [],
        sourceNote: `קטלוג המסעדות שסופק, ${RESTAURANT_CATALOG_SOURCE}`,
      };
      const ex = await ctx.db.query("restaurants").withIndex("by_slug", (q) => q.eq("slug", slug)).first();
      if (ex) { await ctx.db.replace(ex._id, body); updated++; } else { await ctx.db.insert("restaurants", body); created++; }
    }
    return { created, updated, total: (RESTAURANT_CATALOG as readonly unknown[]).length };
  },
});
