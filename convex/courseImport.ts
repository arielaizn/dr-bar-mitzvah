import { internalMutation } from "./_generated/server";
import { v } from "convex/values";

/** העלאת קבצי הקורס: npx convex run courseImport:uploadUrl, ואז courseImport:upsert לכל שיעור. */
export const uploadUrl = internalMutation({ args: {}, handler: async (ctx) => ctx.storage.generateUploadUrl() });

export const upsert = internalMutation({
  args: {
    moduleSlug: v.string(), moduleTitle: v.string(), moduleSort: v.number(), planningOutput: v.string(),
    slug: v.string(), title: v.string(), sort: v.number(), summary: v.string(),
    videoStorageId: v.id("_storage"), posterStorageId: v.id("_storage"), durationSeconds: v.number(),
  },
  handler: async (ctx, a) => {
    let m = await ctx.db.query("courseModules").withIndex("by_slug", (q) => q.eq("slug", a.moduleSlug)).first();
    if (!m) {
      const id = await ctx.db.insert("courseModules", { slug: a.moduleSlug, title: a.moduleTitle, planningOutput: a.planningOutput, sort: a.moduleSort, published: true });
      m = (await ctx.db.get(id))!;
    } else await ctx.db.patch(m._id, { title: a.moduleTitle, planningOutput: a.planningOutput, sort: a.moduleSort, published: true });
    const body = {
      moduleId: m._id, slug: a.slug, title: a.title, sort: a.sort, summary: a.summary,
      videoStorageId: a.videoStorageId, posterStorageId: a.posterStorageId, durationSeconds: a.durationSeconds,
      relatedServices: [] as string[], downloads: [] as { title: string; storageId: never }[],
      contentReviewed: true, hasCaptions: true, published: true, updatedAt: Date.now(),
    };
    const ex = await ctx.db.query("lessons").withIndex("by_slug", (q) => q.eq("slug", a.slug)).first();
    if (ex) { await ctx.db.patch(ex._id, body); return "updated"; }
    await ctx.db.insert("lessons", body);
    return "created";
  },
});
