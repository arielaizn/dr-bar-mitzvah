import { defineSchema, defineTable } from "convex/server";
import { authTables } from "@convex-dev/auth/server";
import { v } from "convex/values";

/** Shared validators (also imported by functions). */
export const vRole = v.union(v.literal("family"), v.literal("admin"));
export const vPublication = v.union(v.literal("draft"), v.literal("published"), v.literal("archived"));
export const vEventStatus = v.union(v.literal("draft"), v.literal("active"), v.literal("completed"), v.literal("cancelled"));
export const vLocation = v.union(v.literal("kotel"), v.literal("ezratIsrael"), v.literal("undecided"));
export const vSelections = v.record(v.string(), v.number());

export const vPricing = v.union(
  v.object({ model: v.literal("sumOptions"), options: v.record(v.string(), v.number()), minTotalQuantity: v.number() }),
  v.object({ model: v.literal("perPersonPlusOnce"), perPersonAgorot: v.number(), onceAgorot: v.number(), minQuantity: v.number() }),
  v.object({ model: v.literal("fixedConditional"), amountAgorot: v.number(), seats: v.number() }),
  v.object({ model: v.literal("fixed"), amountAgorot: v.number() }),
  v.object({ model: v.literal("addonOnce"), amountAgorot: v.number(), requires: v.string() }),
  v.object({
    model: v.literal("exclusiveOptions"),
    options: v.array(v.object({ id: v.string(), label: v.string(), amountAgorot: v.number(), durationMinutes: v.optional(v.number()) })),
  }),
  v.object({ model: v.literal("perPerson"), perPersonAgorot: v.number(), minQuantity: v.optional(v.number()) }),
);

export const vOrderStatus = v.union(
  v.literal("awaitingPayment"),
  v.literal("confirmed"),
  v.literal("paymentFailed"),
  v.literal("expired"),
  v.literal("paidNeedsReview"),
  v.literal("cancelled"),
);
export const vAttemptStatus = v.union(
  v.literal("created"),
  v.literal("providerPending"),
  v.literal("verified"),
  v.literal("failed"),
  v.literal("unknown"),
);
export const vRefundStatus = v.union(
  v.literal("requested"),
  v.literal("submitted"),
  v.literal("verified"),
  v.literal("failed"),
  v.literal("unknown"),
);
export const vRestaurantRequestStatus = v.union(
  v.literal("submitted"),
  v.literal("awaitingRestaurant"),
  v.literal("approved"),
  v.literal("declined"),
  v.literal("needsDetails"),
  v.literal("coordinated"),
  v.literal("withdrawn"),
);
export const vChangeStatus = v.union(v.literal("open"), v.literal("inReview"), v.literal("approved"), v.literal("declined"));

export default defineSchema({
  ...authTables,

  // Extends the Convex Auth users table. `role` is never written from client input.
  users: defineTable({
    name: v.optional(v.string()),
    email: v.optional(v.string()),
    phone: v.optional(v.string()),
    image: v.optional(v.string()),
    emailVerificationTime: v.optional(v.number()),
    phoneVerificationTime: v.optional(v.number()),
    isAnonymous: v.optional(v.boolean()),
    role: v.optional(vRole),
    active: v.optional(v.boolean()),
  })
    .index("email", ["email"])
    .index("phone", ["phone"]),

  families: defineTable({
    name: v.string(),
    primaryContactUserId: v.id("users"),
    contactName: v.string(),
    contactPhone: v.string(),
    contactEmail: v.string(),
    adminNotes: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index("by_primaryContact", ["primaryContactUserId"]),

  familyMembers: defineTable({
    familyId: v.id("families"),
    userId: v.id("users"),
    role: v.union(v.literal("owner"), v.literal("member")),
    createdAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_family_user", ["familyId", "userId"]),

  events: defineTable({
    familyId: v.id("families"),
    boyName: v.string(),
    dateLocal: v.optional(v.string()), // YYYY-MM-DD in Asia/Jerusalem
    ceremonyStartMinute: v.optional(v.number()), // minutes after local midnight
    ceremonyStartUtc: v.optional(v.number()),
    location: vLocation,
    adults: v.number(),
    children: v.number(),
    departureCity: v.optional(v.string()),
    specialNeeds: v.optional(v.string()),
    goals: v.optional(v.string()),
    status: vEventStatus,
    revision: v.number(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_family_status", ["familyId", "status"])
    .index("by_date", ["dateLocal"]),

  plans: defineTable({
    eventId: v.id("events"),
    budgetAgorot: v.optional(v.number()),
    guestBrief: v.optional(v.string()),
    notes: v.string(),
    contacts: v.array(v.object({ name: v.string(), role: v.string(), phone: v.optional(v.string()) })),
    revision: v.number(),
    updatedAt: v.number(),
  }).index("by_event", ["eventId"]),

  tasks: defineTable({
    eventId: v.id("events"),
    title: v.string(),
    completedAt: v.optional(v.number()),
    sourceLessonId: v.optional(v.id("lessons")),
    kind: v.union(v.literal("task"), v.literal("equipment")),
    order: v.number(),
    createdAt: v.number(),
  }).index("by_event_order", ["eventId", "order"]),

  timelineItems: defineTable({
    eventId: v.id("events"),
    title: v.string(),
    offsetMinutes: v.optional(v.number()), // relative to ceremony start
    durationMinutes: v.optional(v.number()),
    approved: v.boolean(),
    sourceOrderItemId: v.optional(v.id("orderItems")),
    order: v.number(),
  }).index("by_event_order", ["eventId", "order"]),

  services: defineTable({
    slug: v.string(),
    title: v.string(),
    category: v.string(),
    description: v.string(),
    included: v.array(v.string()),
    conditions: v.array(v.string()),
    asset: v.string(),
    pricing: vPricing,
    priceVersion: v.number(),
    publicationStatus: vPublication,
    bookingEnabled: v.boolean(),
    durationMinutes: v.optional(v.number()),
    /** Reservation window start relative to ceremony start (procession precedes the ceremony). */
    reservationOffsetMinutes: v.optional(v.number()),
    /** "perUnit": capacity consumed per selected unit (e.g. each musician); "perBooking": one unit. */
    capacityUnit: v.union(v.literal("perUnit"), v.literal("perBooking")),
    /** Business inputs still missing; any entry here forces quote-only. */
    missingConfig: v.array(v.string()),
    sort: v.number(),
    updatedAt: v.number(),
  })
    .index("by_slug", ["slug"])
    .index("by_publication_category", ["publicationStatus", "category"]),

  priceVersions: defineTable({
    serviceId: v.id("services"),
    version: v.number(),
    effectiveAt: v.number(),
    pricing: vPricing,
    approvedBy: v.optional(v.id("users")),
    note: v.string(),
  }).index("by_service_version", ["serviceId", "version"]),

  resources: defineTable({
    title: v.string(),
    serviceSlug: v.string(),
    capacity: v.number(), // units available concurrently
    timezone: v.string(),
    active: v.boolean(),
    approved: v.boolean(), // business-approved capacity
    sandboxOnly: v.boolean(), // demo capacity, only used when PAYMENT_MODE=sandbox
  }).index("by_service", ["serviceSlug"]),

  dateBlocks: defineTable({
    dateLocal: v.string(),
    resourceId: v.optional(v.id("resources")),
    reason: v.string(),
    createdBy: v.optional(v.id("users")),
    createdAt: v.number(),
  }).index("by_date_resource", ["dateLocal", "resourceId"]),

  reservations: defineTable({
    orderId: v.id("orders"),
    resourceId: v.id("resources"),
    startUtc: v.number(),
    endUtc: v.number(),
    quantity: v.number(),
    expiresAt: v.number(),
    status: v.union(v.literal("hold"), v.literal("confirmed"), v.literal("released")),
  })
    .index("by_resource_start", ["resourceId", "startUtc"])
    .index("by_order", ["orderId"])
    .index("by_status_expiry", ["status", "expiresAt"]),

  carts: defineTable({
    familyId: v.id("families"),
    eventId: v.id("events"),
    lines: v.array(
      v.object({
        serviceSlug: v.string(),
        selections: vSelections,
        acceptedPriceVersion: v.number(),
        acceptedTotalAgorot: v.number(),
      }),
    ),
    revision: v.number(),
    updatedAt: v.number(),
  }).index("by_family_event", ["familyId", "eventId"]),

  orders: defineTable({
    familyId: v.id("families"),
    eventId: v.id("events"),
    status: vOrderStatus,
    amountAgorot: v.number(),
    currency: v.literal("ILS"),
    priceVersion: v.string(),
    policyVersion: v.string(),
    eventSnapshot: v.object({
      boyName: v.string(),
      dateLocal: v.string(),
      ceremonyStartMinute: v.number(),
      location: vLocation,
      adults: v.number(),
      children: v.number(),
    }),
    checkoutKey: v.string(),
    paymentMode: v.union(v.literal("sandbox"), v.literal("live")),
    holdExpiresAt: v.number(),
    reviewNote: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_family_created", ["familyId", "createdAt"])
    .index("by_status", ["status"])
    .index("by_family_checkoutKey", ["familyId", "checkoutKey"]),

  orderItems: defineTable({
    orderId: v.id("orders"),
    serviceId: v.id("services"),
    serviceSlug: v.string(),
    titleSnapshot: v.string(),
    selectionsSnapshot: vSelections,
    breakdown: v.array(v.object({ label: v.string(), agorot: v.number() })),
    includedSnapshot: v.array(v.string()),
    quantity: v.number(),
    unitAgorot: v.number(),
    totalAgorot: v.number(),
    durationSnapshot: v.number(),
    priceVersion: v.number(),
  }).index("by_order", ["orderId"]),

  paymentAttempts: defineTable({
    orderId: v.id("orders"),
    attemptKey: v.string(),
    provider: v.string(),
    status: vAttemptStatus,
    providerSessionId: v.optional(v.string()),
    redirectUrl: v.optional(v.string()),
    transactionId: v.optional(v.string()),
    amountAgorot: v.number(),
    lastError: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_order", ["orderId"])
    .index("by_attemptKey", ["attemptKey"])
    .index("by_transactionId", ["transactionId"])
    .index("by_providerSession", ["providerSessionId"])
    .index("by_status", ["status"]),

  paymentEvents: defineTable({
    provider: v.string(),
    eventKey: v.string(),
    transactionId: v.string(),
    payloadHash: v.string(),
    verifiedAt: v.number(),
    processedAt: v.number(),
    result: v.string(),
  })
    .index("by_provider_eventKey", ["provider", "eventKey"])
    .index("by_transactionId", ["transactionId"]),

  refunds: defineTable({
    orderId: v.id("orders"),
    paymentAttemptId: v.id("paymentAttempts"),
    refundKey: v.string(),
    amountAgorot: v.number(),
    status: vRefundStatus,
    providerRefundId: v.optional(v.string()),
    reason: v.string(),
    requestedBy: v.id("users"),
    createdAt: v.number(),
  })
    .index("by_order", ["orderId"])
    .index("by_refundKey", ["refundKey"]),

  changeRequests: defineTable({
    familyId: v.id("families"),
    eventId: v.id("events"),
    orderId: v.optional(v.id("orders")),
    type: v.union(v.literal("cancel"), v.literal("postpone"), v.literal("forceMajeure")),
    requestedAt: v.number(),
    reason: v.string(),
    proposedDate: v.optional(v.string()),
    status: vChangeStatus,
    decisionBy: v.optional(v.id("users")),
    decisionNote: v.optional(v.string()),
    decidedAt: v.optional(v.number()),
  })
    .index("by_family", ["familyId"])
    .index("by_status", ["status"])
    .index("by_order", ["orderId"]),

  restaurants: defineTable({
    slug: v.string(),
    name: v.string(),
    description: v.string(),
    address: v.string(),
    kosherDetails: v.string(),
    menuUrl: v.optional(v.string()),
    imageStorageId: v.optional(v.id("_storage")),
    adultFromAgorot: v.optional(v.number()),
    childFromAgorot: v.optional(v.number()),
    benefit: v.string(),
    terms: v.string(),
    verifiedAt: v.optional(v.number()),
    published: v.boolean(),
    updatedAt: v.number(),
    category: v.optional(v.string()),
    subtitle: v.optional(v.string()),
    websiteUrl: v.optional(v.string()),
    sortOrder: v.optional(v.number()),
    mehadrin: v.optional(v.boolean()),
    menus: v.optional(v.array(v.object({
      name: v.string(),
      adultAgorot: v.optional(v.number()),
      eveningAgorot: v.optional(v.number()),
      childText: v.optional(v.string()),
      service: v.optional(v.string()),
      vat: v.optional(v.string()),
      link: v.optional(v.string()),
      notes: v.optional(v.string()),
      sections: v.optional(v.array(v.object({ title: v.string(), items: v.array(v.string()) }))),
    }))),
    images: v.optional(v.array(v.string())),
    sourceNote: v.optional(v.string()),
  })
    .index("by_slug", ["slug"])
    .index("by_published", ["published"]),

  restaurantRequests: defineTable({
    familyId: v.id("families"),
    eventId: v.id("events"),
    restaurantId: v.id("restaurants"),
    dateLocal: v.string(),
    timeLocal: v.string(),
    adults: v.number(),
    children: v.number(),
    childMeals: v.number(),
    notes: v.optional(v.string()),
    status: vRestaurantRequestStatus,
    benefitSnapshot: v.optional(v.string()),
    decidedBy: v.optional(v.id("users")),
    decidedAt: v.optional(v.number()),
    adminNote: v.optional(v.string()),
    createdAt: v.number(),
  })
    .index("by_family", ["familyId"])
    .index("by_restaurant_status", ["restaurantId", "status"])
    .index("by_status", ["status"]),

  courseModules: defineTable({
    slug: v.string(),
    title: v.string(),
    planningOutput: v.string(),
    sort: v.number(),
    published: v.boolean(),
  })
    .index("by_sort", ["sort"])
    .index("by_slug", ["slug"]),

  lessons: defineTable({
    moduleId: v.id("courseModules"),
    slug: v.string(),
    title: v.string(),
    sort: v.number(),
    videoSource: v.optional(v.object({ provider: v.union(v.literal("youtube"), v.literal("vimeo")), id: v.string(), embedAllowed: v.boolean() })),
    videoStorageId: v.optional(v.id("_storage")),
    posterStorageId: v.optional(v.id("_storage")),
    durationSeconds: v.optional(v.number()),
    summary: v.string(),
    taskTemplate: v.optional(v.string()),
    relatedServices: v.array(v.string()),
    downloads: v.array(v.object({ title: v.string(), storageId: v.id("_storage") })),
    contentReviewed: v.boolean(), // checked for outdated COVID content / old prices / commercial promises
    hasCaptions: v.boolean(),
    published: v.boolean(),
    updatedAt: v.number(),
  })
    .index("by_module_sort", ["moduleId", "sort"])
    .index("by_slug", ["slug"]),

  lessonProgress: defineTable({
    familyId: v.id("families"),
    lessonId: v.id("lessons"),
    completedAt: v.optional(v.number()),
    lastPositionSeconds: v.optional(v.number()),
  }).index("by_family_lesson", ["familyId", "lessonId"]),

  mediaAssets: defineTable({
    storageId: v.optional(v.id("_storage")),
    publicPath: v.optional(v.string()),
    altHe: v.string(),
    type: v.union(v.literal("image"), v.literal("document")),
    contentType: v.string(),
    size: v.number(),
    rightsStatus: v.union(v.literal("unknown"), v.literal("approved"), v.literal("aiIllustration")),
    publicationStatus: vPublication,
    ownerFamilyId: v.optional(v.id("families")),
    uploadedBy: v.id("users"),
    createdAt: v.number(),
  })
    .index("by_owner", ["ownerFamilyId"])
    .index("by_publication", ["publicationStatus"]),

  notifications: defineTable({
    familyId: v.optional(v.id("families")),
    audience: v.union(v.literal("family"), v.literal("admin")),
    type: v.string(),
    payload: v.string(),
    status: v.union(v.literal("queued"), v.literal("sent"), v.literal("failed"), v.literal("disabled")),
    attempts: v.number(),
    dedupeKey: v.string(),
    createdAt: v.number(),
    sentAt: v.optional(v.number()),
  })
    .index("by_status", ["status"])
    .index("by_dedupeKey", ["dedupeKey"])
    .index("by_family", ["familyId"]),

  consents: defineTable({
    userId: v.id("users"),
    policyVersion: v.string(),
    acceptedAt: v.number(),
    purpose: v.union(v.literal("terms"), v.literal("privacy"), v.literal("marketing")),
  }).index("by_user_purpose", ["userId", "purpose"]),

  auditLog: defineTable({
    actorUserId: v.optional(v.id("users")),
    operation: v.string(),
    entityType: v.string(),
    entityId: v.string(),
    redactedDiff: v.string(),
    occurredAt: v.number(),
  })
    .index("by_entity_time", ["entityType", "entityId", "occurredAt"])
    .index("by_actor_time", ["actorUserId", "occurredAt"])
    .index("by_time", ["occurredAt"]),

  settings: defineTable({
    key: v.string(),
    value: v.any(),
    approvedBy: v.optional(v.id("users")),
    approvedAt: v.optional(v.number()),
    updatedAt: v.number(),
  }).index("by_key", ["key"]),

  policies: defineTable({
    kind: v.union(v.literal("terms"), v.literal("privacy"), v.literal("accessibility"), v.literal("cancellation")),
    version: v.string(),
    body: v.string(),
    approved: v.boolean(),
    approvedBy: v.optional(v.id("users")),
    approvedAt: v.optional(v.number()),
    createdAt: v.number(),
  }).index("by_kind_version", ["kind", "version"]),

  quoteRequests: defineTable({
    familyId: v.id("families"),
    eventId: v.id("events"),
    serviceSlug: v.string(),
    selections: vSelections,
    notes: v.optional(v.string()),
    status: v.union(v.literal("open"), v.literal("answered"), v.literal("closed")),
    adminNote: v.optional(v.string()),
    createdAt: v.number(),
  })
    .index("by_family", ["familyId"])
    .index("by_status", ["status"]),

  /**
   * Ledger of the development-only SANDBOX payment provider. It plays the role of the
   * external provider's own records so webhook verification and reconciliation can be
   * exercised end to end. Never used in live mode.
   */
  sandboxProviderSessions: defineTable({
    sessionId: v.string(),
    orderRef: v.string(),
    amountAgorot: v.number(),
    currency: v.literal("ILS"),
    status: v.union(v.literal("pending"), v.literal("paid"), v.literal("failed")),
    transactionId: v.optional(v.string()),
    refundedAgorot: v.number(),
    createdAt: v.number(),
  }).index("by_sessionId", ["sessionId"]),

  /**
   * פניות מהאתר הציבורי (ללא חשבון): בדיקת זמינות לחבילה, או פנייה להפקה אישית.
   * נשמרים המסלול והחבילה שנבחרו. רק מנהל קורא את הטבלה.
   */
  leads: defineTable({
    track: v.union(v.literal("package"), v.literal("bespoke")),
    packageId: v.optional(v.string()),
    packageName: v.optional(v.string()),
    name: v.string(),
    phone: v.string(),
    dateLocal: v.optional(v.string()),
    dateText: v.optional(v.string()),
    noDateYet: v.boolean(),
    guests: v.optional(v.number()),
    budget: v.optional(v.string()),
    message: v.optional(v.string()),
    clientKey: v.string(),
    status: v.union(v.literal("new"), v.literal("inProgress"), v.literal("closed")),
    adminNote: v.optional(v.string()),
    createdAt: v.number(),
  })
    .index("by_status", ["status"])
    .index("by_clientKey", ["clientKey"]),

  /** כניסת מנהל בסיסמה, נפרדת מחשבונות המשפחות. נשמר רק גיבוב של האסימון. */
  adminSessions: defineTable({
    tokenHash: v.string(),
    createdAt: v.number(),
    expiresAt: v.number(),
  }).index("by_tokenHash", ["tokenHash"]),

  /** מונה צפיות יומי לפי עמוד. בלי מזהה משתמש, בלי כתובת IP ובלי עוגיות. */
  pageViews: defineTable({
    day: v.string(),
    path: v.string(),
    views: v.number(),
    sessions: v.number(),
  })
    .index("by_day_path", ["day", "path"]),

  rateLimits: defineTable({
    key: v.string(),
    windowStart: v.number(),
    count: v.number(),
  }).index("by_key", ["key"]),
});
