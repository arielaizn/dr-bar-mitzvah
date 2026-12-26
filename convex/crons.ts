import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();
crons.interval("expire holds", { minutes: 1 }, internal.payments.expireHolds, {});
crons.interval("reconcile pending payments", { minutes: 5 }, internal.payments.reconcileAll, {});
export default crons;
