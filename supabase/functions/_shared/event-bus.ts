import {
  type CustomerIoResult,
  type CustomerIoUser,
  identifyUser,
  sendInAppMessage,
  sendPushNotification,
  sendSms,
  sendTransactionalEmail,
  trackEvent,
} from "./customerio.ts";
import {
  type CustomerIdentityResolution,
  resolveCustomerIdentity,
} from "./identity-resolver.ts";

type DeliveryChannel = "email" | "inapp" | "push" | "sms";

type BusOptions = {
  workspaceId: string;
  source?: string;
  module?: string;
};

type EmitResult = {
  success: boolean;
  eventId: string | null;
  status: "sent" | "failed" | "skipped";
  error: string | null;
  deliveryIds: string[];
};

type DeliveryResult = {
  deliveryId: string | null;
  success: boolean;
  channel: DeliveryChannel;
  error: string | null;
};

type TemplateDispatchResult = {
  deliveries: DeliveryResult[];
  skipped: boolean;
  reason: string | null;
};

type DeliveryTemplateRef = string | string[];

type DeliveryTemplateSet = {
  email?: DeliveryTemplateRef;
  inapp?: DeliveryTemplateRef;
  push?: DeliveryTemplateRef;
  sms?: DeliveryTemplateRef;
};

const CAMPAIGN_MANAGED_EVENTS = new Set(["account_created"]);

const EVENT_TEMPLATE_ENV: Record<string, DeliveryTemplateSet> = {
  trial_started: { email: "CUSTOMERIO_TMPL_TRIAL_STARTED" },
  trial_ending: { email: "CUSTOMERIO_TMPL_TRIAL_ENDING" },
  trial_day_5: { email: "CUSTOMERIO_TMPL_TRIAL_DAY_5" },
  trial_day_6: { email: "CUSTOMERIO_TMPL_TRIAL_DAY_6" },
  trial_day_7: { email: "CUSTOMERIO_TMPL_TRIAL_DAY_7" },
  user_upgraded: { email: "CUSTOMERIO_TMPL_UPGRADE_CONFIRMATION" },
  user_cancelled: { email: "CUSTOMERIO_TMPL_CANCELLATION" },
  subscription_created: {},
  subscription_updated: { email: "CUSTOMERIO_TMPL_ACCOUNT_NOTIFICATION" },
  payment_succeeded: {
    email: [
      "CUSTOMERIO_TMPL_PAYMENT_CONFIRMATION",
      "CUSTOMERIO_TMPL_ACCOUNT_NOTIFICATION",
    ],
  },
  payment_failed: {
    email: [
      "CUSTOMERIO_TMPL_PAYMENT_FAILED_DUNNING_1",
      "CUSTOMERIO_TMPL_PAYMENT_FAILED_FINAL_WARNING",
    ],
  },
  subscription_cancelled: {
    email: [
      "CUSTOMERIO_TMPL_CANCELLATION",
      "CUSTOMERIO_TMPL_ACCOUNT_NOTIFICATION",
    ],
  },
  subscription_canceled: {
    email: [
      "CUSTOMERIO_TMPL_CANCELLATION",
      "CUSTOMERIO_TMPL_ACCOUNT_NOTIFICATION",
    ],
  },
  invoice_generated: { email: "CUSTOMERIO_TMPL_ACCOUNT_NOTIFICATION" },
  award_match_found: {
    email: "CUSTOMERIO_TMPL_AWARD_MATCH_ALERT",
    inapp: "CUSTOMERIO_TMPL_INAPP_NEW_MATCH",
  },
  media_match_found: {
    email: "CUSTOMERIO_TMPL_MEDIA_MATCH_ALERT",
    inapp: "CUSTOMERIO_TMPL_INAPP_NEW_MATCH",
  },
  user_inactive: { email: "CUSTOMERIO_TMPL_ABANDONED_SIGNUP" },
  weekly_digest_ready: {
    email: [
      "CUSTOMERIO_TMPL_GRANT_RADAR_NEWSLETTER",
      "CUSTOMERIO_TMPL_WEEKLY_DIGEST",
    ],
  },
  password_reset_requested: { email: "CUSTOMERIO_TMPL_PASSWORD_RESET" },
  subscription_upgrade_confirmation: {
    email: "CUSTOMERIO_TMPL_UPGRADE_CONFIRMATION",
  },
  payment_confirmation: { email: "CUSTOMERIO_TMPL_PAYMENT_CONFIRMATION" },
  account_notification: { email: "CUSTOMERIO_TMPL_ACCOUNT_NOTIFICATION" },
  user_logged_in: { inapp: "CUSTOMERIO_TMPL_INAPP_LOGIN" },
  affiliate_invite_requested: {
    email: ["CUSTOMERIO_TMPL_REFERRAL_INVITE", "CUSTOMERIO_TMPL_REFERRAL_LOOP"],
  },
  // Playbook purchase lifecycle.
  playbook_purchased: { email: "CUSTOMERIO_TMPL_PLAYBOOK_DOWNLOAD_CONFIRMATION" },
  purchase_completed: { email: "CUSTOMERIO_TMPL_PLAYBOOK_WELCOME" },
  "Purchase Completed": { email: "CUSTOMERIO_TMPL_PLAYBOOK_WELCOME" },
  playbook_onboarding_day_1: {
    email: "CUSTOMERIO_TMPL_PLAYBOOK_ONBOARDING_D1",
  },
  playbook_onboarding_day_3: {
    email: "CUSTOMERIO_TMPL_PLAYBOOK_ONBOARDING_D3",
  },
  playbook_onboarding_day_7: {
    email: "CUSTOMERIO_TMPL_PLAYBOOK_ONBOARDING_D7",
  },
  playbook_followup_day_30: { email: "CUSTOMERIO_TMPL_PLAYBOOK_FOLLOWUP_D30" },
};

function text(value: unknown, max = 4000): string {
  return String(value ?? "").trim().slice(0, max);
}

function emailAddress(value: unknown): string {
  const normalized = text(value, 320).toLowerCase();
  return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(normalized) ? normalized : "";
}

function isUuid(value: unknown): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
    .test(text(value, 120));
}

function normalizeWorkspaceId(value: unknown): string {
  const workspaceId = text(value, 120);
  if (workspaceId === "core") return "elloe";
  if (workspaceId === "opendoors") return "introd";
  return workspaceId;
}

function nowIso(): string {
  return new Date().toISOString();
}

function payloadText(
  payload: Record<string, unknown>,
  key: string,
  max = 160,
): string {
  return text(payload[key], max).toLowerCase();
}

function payloadNumber(
  payload: Record<string, unknown>,
  key: string,
): number | null {
  const value = Number(payload[key]);
  return Number.isFinite(value) ? value : null;
}

function isPlaybookPurchasePayload(payload: Record<string, unknown>): boolean {
  const appKind = payloadText(payload, "app_kind");
  const source = payloadText(payload, "source");
  const plan = payloadText(payload, "plan");
  const product = payloadText(payload, "product");
  const productType = payloadText(payload, "product_type");
  return Boolean(
    payloadText(payload, "order_id") ||
      payloadText(payload, "download_url") ||
      payloadText(payload, "playbook") ||
      payloadText(payload, "playbook_slug") ||
      payloadText(payload, "playbook_order_id") ||
      payloadText(payload, "playbook_download_url") ||
      appKind.includes("playbook") ||
      appKind.includes("marketplace_order") ||
      source.includes("playbook") ||
      plan.includes("playbook") ||
      product.includes("playbook") ||
      productType.includes("playbook"),
  );
}

function isCommercePurchasePayload(payload: Record<string, unknown>): boolean {
  return Boolean(
    payloadText(payload, "commerce_order_id") ||
      payloadText(payload, "shopify_order_id") ||
      payloadText(payload, "product_id") ||
      payloadText(payload, "product_title") ||
      payloadText(payload, "checkout_session_id"),
  );
}

export function canonicalizeEventName(
  eventName: string,
  payload: Record<string, unknown> = {},
): { canonical_event_name: string; raw_event_name: string; is_alias: boolean } {
  const normalized = text(eventName, 120);
  let canonical = normalized;

  if (normalized === "user_created" || normalized === "user_signed_up") {
    canonical = "account_created";
  } else if (normalized === "subscription_canceled") {
    canonical = "subscription_cancelled";
  } else if (normalized === "purchase_completed") {
    canonical = isPlaybookPurchasePayload(payload)
      ? "playbook_purchased"
      : "commerce_purchase_completed";
  } else if (normalized === "Purchase Completed") {
    if (isPlaybookPurchasePayload(payload)) canonical = "playbook_purchased";
    else if (isCommercePurchasePayload(payload)) {
      canonical = "commerce_purchase_completed";
    }
  } else if (normalized === "deadline_approaching") {
    const hoursRemaining = payloadNumber(payload, "hours_remaining");
    if (hoursRemaining !== null && hoursRemaining <= 48) {
      canonical = "deadline_48h";
    }
  } else if (normalized === "free_limit_reached") {
    canonical = "free_limit_hit";
  } else if (normalized === "account_activated") {
    canonical = "activated";
  }

  return {
    canonical_event_name: canonical,
    raw_event_name: normalized,
    is_alias: canonical !== normalized,
  };
}

function firstPayloadText(
  payload: Record<string, unknown>,
  keys: string[],
  max = 200,
): string {
  for (const key of keys) {
    const value = text(payload[key], max);
    if (value) return value;
  }
  return "";
}

export function generateDedupeKey(
  eventName: string,
  payload: Record<string, unknown> = {},
  identity: Pick<CustomerIdentityResolution, "canonical_customer_id">,
): string | null {
  const canonicalCustomerId = text(identity.canonical_customer_id, 120);
  const normalizedEventName = text(eventName, 120);

  if (normalizedEventName === "account_created" && canonicalCustomerId) {
    return `account_created:${canonicalCustomerId}`;
  }

  if (normalizedEventName === "playbook_purchased") {
    const orderId = firstPayloadText(payload, [
      "order_id",
      "playbook_order_id",
      "stripe_session_id",
    ]);
    return orderId ? `playbook:${orderId}` : null;
  }

  if (normalizedEventName === "payment_failed") {
    const invoiceId = firstPayloadText(payload, ["invoice_id"]);
    return invoiceId ? `payment_failed:${invoiceId}` : null;
  }

  if (normalizedEventName === "subscription_cancelled") {
    const subscriptionId = firstPayloadText(payload, [
      "subscription_id",
      "stripe_subscription_id",
    ]);
    return subscriptionId ? `subscription_cancelled:${subscriptionId}` : null;
  }

  if (normalizedEventName === "deadline_48h") {
    const opportunityId = firstPayloadText(payload, [
      "opportunity_id",
      "opp_id",
    ]);
    const deadlineDate = firstPayloadText(payload, [
      "deadline_date",
      "deadline",
    ]);
    return opportunityId && deadlineDate
      ? `deadline_48h:${opportunityId}:${deadlineDate}`
      : null;
  }

  if (normalizedEventName === "application_submitted") {
    const applicationId = firstPayloadText(payload, ["application_id"]);
    return applicationId ? `application_submitted:${applicationId}` : null;
  }

  return null;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function resolveTemplateId(
  templateRef: DeliveryTemplateRef | undefined,
  eventName = "",
  payload: Record<string, unknown> = {},
): string {
  if (eventName === "payment_failed") {
    const attemptNumber = payloadNumber(payload, "attempt_number") ??
      payloadNumber(payload, "failure_count") ??
      payloadNumber(payload, "attempt_count") ??
      1;
    const isFinalAttempt =
      payloadText(payload, "is_final_attempt") === "true" ||
      payloadText(payload, "final_attempt") === "true" ||
      payloadText(payload, "dunning_stage") === "final" ||
      attemptNumber >= 3;
    const envName = isFinalAttempt
      ? "CUSTOMERIO_TMPL_PAYMENT_FAILED_FINAL_WARNING"
      : "CUSTOMERIO_TMPL_PAYMENT_FAILED_DUNNING_1";
    return text(Deno.env.get(envName) ?? "", 200);
  }

  if (!templateRef) return "";
  const envNames = Array.isArray(templateRef) ? templateRef : [templateRef];
  for (const envName of envNames) {
    const resolved = text(Deno.env.get(envName) ?? "", 200);
    if (resolved) return resolved;
  }
  return "";
}

function toStatus(ok: boolean): "sent" | "failed" {
  return ok ? "sent" : "failed";
}

async function insertWorkspaceLog(
  admin: any,
  workspaceId: string,
  type: string,
  action: string,
  detail: string,
  metadata: Record<string, unknown>,
  options?: { source?: string; module?: string; userId?: string | null },
): Promise<void> {
  await (admin.from("workspace_logs") as any).insert({
    workspace_id: workspaceId,
    type,
    action,
    detail,
    meta: metadata,
    source: text(options?.source || "event_bus", 120),
    module: text(options?.module || "messaging", 120),
    actor_user_id: options?.userId || null,
  });
}

async function insertMessagingEvent(
  admin: any,
  workspaceId: string,
  userId: string,
  eventName: string,
  payload: Record<string, unknown>,
  source: string,
): Promise<string | null> {
  const { data, error } = await (admin.from("messaging_events") as any)
    .insert({
      workspace_id: workspaceId,
      user_id: userId,
      event_name: eventName,
      payload,
      source,
      status: "queued",
      destination: "customerio",
      attempts: 0,
    })
    .select("id")
    .maybeSingle();
  if (error) return null;
  return text(data?.id, 120) || null;
}

async function findExistingCampaignManagedEvent(
  admin: any,
  workspaceId: string,
  userId: string,
  eventName: string,
): Promise<string | null> {
  if (!CAMPAIGN_MANAGED_EVENTS.has(eventName)) return null;

  const { data, error } = await (admin.from("messaging_events") as any)
    .select("id")
    .eq("workspace_id", workspaceId)
    .eq("user_id", userId)
    .eq("event_name", eventName)
    .eq("destination", "customerio")
    .limit(1)
    .maybeSingle();
  if (error) return null;
  return text(data?.id, 120) || null;
}

async function updateMessagingEvent(
  admin: any,
  eventId: string,
  patch: Record<string, unknown>,
): Promise<void> {
  await (admin.from("messaging_events") as any).update(patch).eq("id", eventId);
}

async function insertDelivery(
  admin: any,
  workspaceId: string,
  userId: string,
  channel: DeliveryChannel,
  templateId: string,
  payload: Record<string, unknown>,
): Promise<string | null> {
  const { data, error } = await (admin.from("messaging_deliveries") as any)
    .insert({
      workspace_id: workspaceId,
      user_id: userId,
      channel,
      template_id: templateId,
      payload,
      status: "queued",
      provider: "customerio",
    })
    .select("id")
    .maybeSingle();
  if (error) return null;
  return text(data?.id, 120) || null;
}

async function updateDelivery(
  admin: any,
  deliveryId: string,
  patch: Record<string, unknown>,
): Promise<void> {
  await (admin.from("messaging_deliveries") as any).update(patch).eq(
    "id",
    deliveryId,
  );
}

async function retryTrackEvent(
  eventName: string,
  userId: string,
  payload: Record<string, unknown>,
): Promise<{ attempts: number; result: CustomerIoResult }> {
  const maxAttempts = 3;
  let attempt = 0;
  let latest: CustomerIoResult = {
    ok: false,
    status: 500,
    data: null,
    error: "Unknown Customer.io error",
    requestId: null,
  };
  while (attempt < maxAttempts) {
    attempt += 1;
    latest = await trackEvent(eventName, userId, payload);
    if (latest.ok) return { attempts: attempt, result: latest };
    const retryable = latest.status >= 500 || latest.status === 429;
    if (!retryable || attempt >= maxAttempts) break;
    await sleep(150 * attempt);
  }
  return { attempts: attempt, result: latest };
}

async function dispatchDelivery(
  channel: DeliveryChannel,
  templateId: string,
  userId: string,
  payload: Record<string, unknown>,
): Promise<CustomerIoResult> {
  if (channel === "email") {
    return sendTransactionalEmail(templateId, userId, payload);
  }
  if (channel === "inapp") return sendInAppMessage(templateId, userId, payload);
  if (channel === "push") {
    return sendPushNotification(templateId, userId, payload);
  }
  return sendSms(templateId, userId, payload);
}

async function resolveRecipientEmail(
  admin: any,
  userId: string,
  payload: Record<string, unknown>,
): Promise<string> {
  const candidates = [
    payload.to,
    payload.email,
    payload.recipient_email,
    payload.invitee_email,
    payload.billing_email,
    payload.customer_email,
    payload.user_email,
    userId,
  ];

  for (const candidate of candidates) {
    const email = emailAddress(candidate);
    if (email) return email;
  }

  try {
    const { data } = await admin.auth.admin.getUserById(userId);
    const authEmail = emailAddress(data?.user?.email);
    if (authEmail) return authEmail;
  } catch {
    // Best-effort lookup only; downstream sender will surface a hard error if the address is still missing.
  }

  return "";
}

async function enrichEmailPayload(
  admin: any,
  userId: string,
  payload: Record<string, unknown>,
): Promise<Record<string, unknown>> {
  const recipientEmail = await resolveRecipientEmail(admin, userId, payload);
  if (!recipientEmail) return payload;

  return {
    ...payload,
    ...(payload.email ? {} : { email: recipientEmail }),
    ...(payload.to ? {} : { to: recipientEmail }),
  };
}

async function maybeDispatchTemplates(
  admin: any,
  eventName: string,
  userId: string,
  payload: Record<string, unknown>,
  options: BusOptions,
): Promise<TemplateDispatchResult> {
  if (CAMPAIGN_MANAGED_EVENTS.has(eventName)) {
    return {
      deliveries: [],
      skipped: true,
      reason: "campaign_managed_event",
    };
  }

  const templates = EVENT_TEMPLATE_ENV[eventName];
  if (!templates) {
    return {
      deliveries: [],
      skipped: false,
      reason: null,
    };
  }

  const deliveries: DeliveryResult[] = [];
  const entries: Array<[DeliveryChannel, DeliveryTemplateRef | undefined]> = [
    ["email", templates.email],
    ["inapp", templates.inapp],
    ["push", templates.push],
    ["sms", templates.sms],
  ];

  for (const [channel, templateEnv] of entries) {
    const templateId = resolveTemplateId(templateEnv, eventName, payload);
    if (!templateId) continue;

    const deliveryPayload = channel === "email"
      ? await enrichEmailPayload(admin, userId, payload)
      : payload;

    const deliveryId = await insertDelivery(
      admin,
      options.workspaceId,
      userId,
      channel,
      templateId,
      deliveryPayload,
    );
    const result = await dispatchDelivery(
      channel,
      templateId,
      userId,
      deliveryPayload,
    );
    const status = toStatus(result.ok);
    if (deliveryId) {
      await updateDelivery(admin, deliveryId, {
        status,
        provider_response: result.data ?? {},
        provider_message_id: text(result.data?.delivery_id, 200) ||
          text(result.data?.message_id, 200) ||
          text(result.requestId, 200) ||
          null,
        error_message: result.ok ? null : text(result.error, 500),
        processed_at: nowIso(),
      });
    }

    deliveries.push({
      deliveryId,
      success: result.ok,
      channel,
      error: result.ok ? null : text(result.error, 500),
    });
  }

  return {
    deliveries,
    skipped: false,
    reason: null,
  };
}

export async function emitEvent(
  admin: any,
  eventName: string,
  userId: string,
  payload: Record<string, unknown> = {},
  options: BusOptions,
): Promise<EmitResult> {
  const workspaceId = normalizeWorkspaceId(options.workspaceId);
  const normalizedUserId = text(userId, 120);
  const normalizedEventName = text(eventName, 120);
  const source = text(options.source || "event_bus", 120);
  const resolvedEmail = emailAddress(payload.email) ||
    emailAddress(payload.user_email) ||
    emailAddress(payload.customer_email) ||
    emailAddress(payload.billing_email) ||
    emailAddress(normalizedUserId);
  const identity = resolveCustomerIdentity({
    userId: isUuid(normalizedUserId) ? normalizedUserId : "",
    email: resolvedEmail,
    legacyCustomerId: isUuid(normalizedUserId)
      ? text(payload.legacy_customer_id || payload.legacyCustomerId, 320)
      : normalizedUserId ||
        text(payload.legacy_customer_id || payload.legacyCustomerId, 320),
    workspaceId,
    orgId: payload.org_id,
  });
  const canonicalEvent = canonicalizeEventName(normalizedEventName, payload);
  const dispatchEventName = canonicalEvent.canonical_event_name;
  const dedupeKey = generateDedupeKey(
    dispatchEventName,
    payload,
    identity,
  );

  if (!workspaceId || !normalizedUserId || !normalizedEventName) {
    return {
      success: false,
      eventId: null,
      status: "failed",
      error: "workspaceId, eventName, and userId are required",
      deliveryIds: [],
    };
  }

  console.log({
    phase: "lifecycle_stabilization_phase1",
    raw_event: canonicalEvent.raw_event_name,
    canonical_event: canonicalEvent.canonical_event_name,
    canonical_customer_id: identity.canonical_customer_id,
    dedupe_key: dedupeKey,
    source: identity.source,
  });

  const existingCampaignEventId = await findExistingCampaignManagedEvent(
    admin,
    workspaceId,
    normalizedUserId,
    dispatchEventName,
  );
  if (existingCampaignEventId) {
    await insertWorkspaceLog(
      admin,
      workspaceId,
      "integration",
      "Customer.io event skipped",
      `${dispatchEventName} (${normalizedUserId})`,
      {
        phase: "lifecycle_stabilization_phase1",
        eventId: existingCampaignEventId,
        eventName: dispatchEventName,
        canonical_event: canonicalEvent.canonical_event_name,
        rawEventName: canonicalEvent.raw_event_name,
        raw_event: canonicalEvent.raw_event_name,
        dedupe_key: dedupeKey,
        userId: normalizedUserId,
        status: "skipped",
        deliveryCount: 0,
        failedDeliveries: 0,
        template_dispatch_skipped: true,
        skipped_reason: "duplicate_campaign_managed_event",
        campaign_expected: true,
        error: null,
      },
      { source, module: options.module || "messaging", userId: normalizedUserId },
    );

    return {
      success: true,
      eventId: existingCampaignEventId,
      status: "skipped",
      error: null,
      deliveryIds: [],
    };
  }

  const eventId = await insertMessagingEvent(
    admin,
    workspaceId,
    normalizedUserId,
    dispatchEventName,
    payload,
    source,
  );
  const tracked = await retryTrackEvent(
    dispatchEventName,
    normalizedUserId,
    payload,
  );
  const finalStatus: "sent" | "failed" = toStatus(tracked.result.ok);

  if (eventId) {
    await updateMessagingEvent(admin, eventId, {
      status: finalStatus,
      attempts: tracked.attempts,
      provider_response: tracked.result.data ?? {},
      error_message: tracked.result.ok ? null : text(tracked.result.error, 500),
      processed_at: nowIso(),
    });
  }

  const templateDispatch = tracked.result.ok
    ? await maybeDispatchTemplates(
      admin,
      dispatchEventName,
      normalizedUserId,
      payload,
      {
        workspaceId,
        source,
        module: options.module || "messaging",
      },
    )
    : { deliveries: [], skipped: false, reason: null };
  const deliveryResults = templateDispatch.deliveries;

  await insertWorkspaceLog(
    admin,
    workspaceId,
    "integration",
    tracked.result.ok ? "Customer.io event sent" : "Customer.io event failed",
    `${dispatchEventName} (${normalizedUserId})`,
    {
      phase: "lifecycle_stabilization_phase1",
      eventId,
      eventName: dispatchEventName,
      canonical_event: canonicalEvent.canonical_event_name,
      rawEventName: canonicalEvent.raw_event_name,
      raw_event: canonicalEvent.raw_event_name,
      dedupe_key: dedupeKey,
      userId: normalizedUserId,
      status: finalStatus,
      attempts: tracked.attempts,
      requestId: tracked.result.requestId,
      deliveryCount: deliveryResults.length,
      failedDeliveries: deliveryResults.filter((item) => !item.success).length,
      template_dispatch_skipped: templateDispatch.skipped,
      skipped_reason: templateDispatch.reason,
      campaign_expected: templateDispatch.reason === "campaign_managed_event",
      error: tracked.result.ok ? null : tracked.result.error,
    },
    { source, module: options.module || "messaging", userId: normalizedUserId },
  );

  return {
    success: tracked.result.ok,
    eventId,
    status: tracked.result.ok ? "sent" : "failed",
    error: tracked.result.ok ? null : text(tracked.result.error, 500),
    deliveryIds: deliveryResults.map((item) => text(item.deliveryId, 120))
      .filter(Boolean),
  };
}

export async function identifyCustomerIoUser(
  admin: any,
  user: CustomerIoUser,
  options: BusOptions,
): Promise<CustomerIoResult> {
  const workspaceId = normalizeWorkspaceId(options.workspaceId);
  const result = await identifyUser(user);
  await insertWorkspaceLog(
    admin,
    workspaceId,
    "integration",
    result.ok
      ? "Customer.io identify succeeded"
      : "Customer.io identify failed",
    "Customer.io identity request",
    {
      provider: "customerio",
      status: result.ok ? "sent" : "failed",
      requestId: result.requestId,
      error: result.ok ? null : result.error,
    },
    {
      source: options.source || "event_bus",
      module: options.module || "messaging",
      hasUserId: Boolean(text(user.id, 120)),
      hasEmail: Boolean(text(user.email, 240)),
    },
  );
  return result;
}

export async function sendTransactionalMessage(
  admin: any,
  templateId: string,
  userId: string,
  payload: Record<string, unknown>,
  options: BusOptions & { channel?: DeliveryChannel },
): Promise<DeliveryResult> {
  const workspaceId = normalizeWorkspaceId(options.workspaceId);
  const normalizedUserId = text(userId, 120);
  const normalizedTemplateId = text(templateId, 200);
  const channel = options.channel || "email";

  if (!workspaceId || !normalizedUserId || !normalizedTemplateId) {
    return {
      deliveryId: null,
      success: false,
      channel,
      error: "workspaceId, templateId, and userId are required",
    };
  }

  const deliveryPayload = channel === "email"
    ? await enrichEmailPayload(admin, normalizedUserId, payload)
    : payload;

  const deliveryId = await insertDelivery(
    admin,
    workspaceId,
    normalizedUserId,
    channel,
    normalizedTemplateId,
    deliveryPayload,
  );
  const result = await dispatchDelivery(
    channel,
    normalizedTemplateId,
    normalizedUserId,
    deliveryPayload,
  );
  const suppressed = result.data?.suppressed === true;
  const messageCategory = text(deliveryPayload.messageCategory, 80) || "product_notification";
  const suppressionDecision =
    text(result.data?.suppressionDecision, 80) || "customerio_subscription_enforced";

  if (deliveryId) {
    await updateDelivery(admin, deliveryId, {
      status: toStatus(result.ok),
      provider_response: result.data ?? {},
      provider_message_id: text(result.data?.delivery_id, 200) ||
        text(result.data?.message_id, 200) ||
        text(result.requestId, 200) ||
        null,
      error_message: result.ok ? null : text(result.error, 500),
      processed_at: nowIso(),
    });
  }

  await insertWorkspaceLog(
    admin,
    workspaceId,
    "integration",
    suppressed
      ? "Customer.io message suppressed"
      : result.ok
      ? "Customer.io transactional message sent"
      : "Customer.io transactional message failed",
    `${channel}/${normalizedTemplateId}`,
    {
      provider: "customerio",
      deliveryId,
      templateId: normalizedTemplateId,
      channel,
      requestId: result.requestId,
      status: suppressed ? "suppressed" : result.ok ? "sent" : "failed",
      messageCategory,
      suppressionDecision,
      error: result.ok ? null : result.error,
    },
    {
      source: options.source || "event_bus",
      module: options.module || "messaging",
      hasUserId: true,
    },
  );

  return {
    deliveryId,
    success: result.ok,
    channel,
    error: result.ok ? null : text(result.error, 500),
  };
}

export async function hasRecentEvent(
  admin: any,
  workspaceId: string,
  userId: string,
  eventName: string,
  withinHours = 24,
): Promise<boolean> {
  const since = new Date(Date.now() - withinHours * 60 * 60 * 1000)
    .toISOString();
  const { data } = await (admin.from("messaging_events") as any)
    .select("id")
    .eq("workspace_id", normalizeWorkspaceId(workspaceId))
    .eq("user_id", text(userId, 120))
    .eq("event_name", text(eventName, 120))
    .gte("created_at", since)
    .limit(1)
    .maybeSingle();
  return Boolean(data?.id);
}
