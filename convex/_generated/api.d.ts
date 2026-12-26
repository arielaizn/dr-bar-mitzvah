/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as admin from "../admin.js";
import type * as adminAuth from "../adminAuth.js";
import type * as analytics from "../analytics.js";
import type * as auth from "../auth.js";
import type * as cart from "../cart.js";
import type * as catalog from "../catalog.js";
import type * as checkout from "../checkout.js";
import type * as contentSync from "../contentSync.js";
import type * as course from "../course.js";
import type * as courseImport from "../courseImport.js";
import type * as crons from "../crons.js";
import type * as events from "../events.js";
import type * as families from "../families.js";
import type * as guestCheckout from "../guestCheckout.js";
import type * as http from "../http.js";
import type * as leads from "../leads.js";
import type * as lib_audit from "../lib/audit.js";
import type * as lib_authz from "../lib/authz.js";
import type * as lib_booking from "../lib/booking.js";
import type * as lib_calendar from "../lib/calendar.js";
import type * as lib_deposit from "../lib/deposit.js";
import type * as lib_errors from "../lib/errors.js";
import type * as lib_pricing from "../lib/pricing.js";
import type * as lib_restaurantCatalog from "../lib/restaurantCatalog.js";
import type * as lib_settings from "../lib/settings.js";
import type * as lib_validate from "../lib/validate.js";
import type * as lib_webhook from "../lib/webhook.js";
import type * as maintenance from "../maintenance.js";
import type * as offers from "../offers.js";
import type * as orders from "../orders.js";
import type * as payments from "../payments.js";
import type * as planner from "../planner.js";
import type * as restaurantImport from "../restaurantImport.js";
import type * as restaurants from "../restaurants.js";
import type * as seed from "../seed.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  admin: typeof admin;
  adminAuth: typeof adminAuth;
  analytics: typeof analytics;
  auth: typeof auth;
  cart: typeof cart;
  catalog: typeof catalog;
  checkout: typeof checkout;
  contentSync: typeof contentSync;
  course: typeof course;
  courseImport: typeof courseImport;
  crons: typeof crons;
  events: typeof events;
  families: typeof families;
  guestCheckout: typeof guestCheckout;
  http: typeof http;
  leads: typeof leads;
  "lib/audit": typeof lib_audit;
  "lib/authz": typeof lib_authz;
  "lib/booking": typeof lib_booking;
  "lib/calendar": typeof lib_calendar;
  "lib/deposit": typeof lib_deposit;
  "lib/errors": typeof lib_errors;
  "lib/pricing": typeof lib_pricing;
  "lib/restaurantCatalog": typeof lib_restaurantCatalog;
  "lib/settings": typeof lib_settings;
  "lib/validate": typeof lib_validate;
  "lib/webhook": typeof lib_webhook;
  maintenance: typeof maintenance;
  offers: typeof offers;
  orders: typeof orders;
  payments: typeof payments;
  planner: typeof planner;
  restaurantImport: typeof restaurantImport;
  restaurants: typeof restaurants;
  seed: typeof seed;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
