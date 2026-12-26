import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { optionalUser, requireFamily, activeEvent, familyForUser } from "./lib/authz";
import { fail } from "./lib/errors";

/** Only published, content-reviewed lessons are visible. Unpublished = nothing leaks. */
export const list = query({
  args: {},
  handler: async (ctx) => {
    const user = await optionalUser(ctx);
    const family = user ? await familyForUser(ctx, user._id) : null;
    const modules = await ctx.db.query("courseModules").withIndex("by_sort").collect();
    const progress = family ? await ctx.db.query("lessonProgress").withIndex("by_family_lesson", (q) => q.eq("familyId", family._id)).collect() : [];
    const out = [];
    for (const m of modules.filter((m) => m.published)) {
      const lessons = (await ctx.db.query("lessons").withIndex("by_module_sort", (q) => q.eq("moduleId", m._id)).collect()).filter((l) => l.published);
      for (const l of lessons) {
        out.push({ slug: l.slug, title: l.title, summary: l.summary, module: m.title, planningOutput: m.planningOutput, poster: l.posterStorageId ? await ctx.storage.getUrl(l.posterStorageId) : null, durationSeconds: l.durationSeconds ?? null, completed: progress.some((p) => p.lessonId === l._id && p.completedAt) });
      }
    }
    return out;
  },
});

export const lesson = query({
  args: { slug: v.string() },
  handler: async (ctx, { slug }) => {
    const l = await ctx.db.query("lessons").withIndex("by_slug", (q) => q.eq("slug", slug)).first();
    if (!l || !l.published) return null;
    const m = await ctx.db.get(l.moduleId);
    if (!m || !m.published) return null;
    const user = await optionalUser(ctx);
    const family = user ? await familyForUser(ctx, user._id) : null;
    const p = family ? await ctx.db.query("lessonProgress").withIndex("by_family_lesson", (q) => q.eq("familyId", family._id).eq("lessonId", l._id)).first() : null;
    const downloads = [];
    for (const d of l.downloads) downloads.push({ title: d.title, url: await ctx.storage.getUrl(d.storageId) });
    return {
      slug: l.slug,
      title: l.title,
      summary: l.summary,
      module: m.title,
      taskTemplate: l.taskTemplate ?? null,
      video: l.videoSource && l.videoSource.embedAllowed ? { provider: l.videoSource.provider, id: l.videoSource.id } : null,
      file: l.videoStorageId ? { url: await ctx.storage.getUrl(l.videoStorageId), poster: l.posterStorageId ? await ctx.storage.getUrl(l.posterStorageId) : null } : null,
      durationSeconds: l.durationSeconds ?? null,
      hasCaptions: l.hasCaptions,
      downloads,
      completed: !!p?.completedAt,
    };
  },
});

/** Idempotent upsert; optionally turns the lesson's task template into one planning task. */
export const complete = mutation({
  args: { slug: v.string(), addTask: v.optional(v.boolean()) },
  handler: async (ctx, { slug, addTask }) => {
    const { family } = await requireFamily(ctx);
    const l = await ctx.db.query("lessons").withIndex("by_slug", (q) => q.eq("slug", slug)).first();
    if (!l || !l.published) fail("NOT_FOUND");
    const p = await ctx.db.query("lessonProgress").withIndex("by_family_lesson", (q) => q.eq("familyId", family._id).eq("lessonId", l._id)).first();
    const now = Date.now();
    if (p) {
      if (!p.completedAt) await ctx.db.patch(p._id, { completedAt: now });
    } else await ctx.db.insert("lessonProgress", { familyId: family._id, lessonId: l._id, completedAt: now });
    if (addTask && l.taskTemplate) {
      const ev = await activeEvent(ctx, family._id);
      if (ev) {
        const tasks = await ctx.db.query("tasks").withIndex("by_event_order", (q) => q.eq("eventId", ev._id)).collect();
        if (!tasks.some((t) => t.sourceLessonId === l._id)) {
          await ctx.db.insert("tasks", { eventId: ev._id, title: l.taskTemplate, kind: "task", sourceLessonId: l._id, order: tasks.length + 1, createdAt: now });
        }
      }
    }
    return null;
  },
});
