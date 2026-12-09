import express from 'express'
import Stripe from 'stripe'

import transactionalIds from '../../transactional_ids.json' with { type: 'json' }
import { cio, sendTransactionalMessage } from '../services/customerio.js'

function env(...keys) {
  for (const key of keys) {
    const value = process.env[key]
    if (value !== undefined && value !== null && `${value}`.trim()) {
      return `${value}`.trim()
    }
  }

  return ''
}

function isoFromUnix(seconds) {
  if (!seconds) return undefined
  return new Date(seconds * 1000).toISOString()
}

function firstName(fullName, fallback = 'Founder') {
  return `${fullName || fallback}`.trim().split(/\s+/)[0]
}

function mergeMetadata(...sources) {
  return sources.reduce((accumulator, source) => {
    if (source && typeof source === 'object') {
      Object.assign(accumulator, source)
    }
    return accumulator
  }, {})
}

function isDeletedCustomer(record) {
  return record && typeof record === 'object' && record.deleted
}

function isFirstInvoice(invoice) {
  return (
    invoice?.billing_reason === 'subscription_create' ||
    invoice?.metadata?.is_first_invoice === 'true' ||
    invoice?.metadata?.is_first_invoice === true ||
    invoice?.attempt_count === 1
  )
}

function planNameFromInvoice(invoice) {
  const line = invoice?.lines?.data?.[0]
  return (
    line?.price?.nickname ||
    line?.plan?.nickname ||
    invoice?.metadata?.plan_name ||
    invoice?.subscription_details?.metadata?.plan_name ||
    'Pro Monthly'
  )
}

function amountFromCents(amount) {
  if (!Number.isFinite(amount)) return undefined
  return (amount / 100).toFixed(2)
}

function subscriptionCustomerPayload({ userId, email, stripeCustomer, planName }) {
  return {
    id: userId,
    email,
    name: stripeCustomer?.name || undefined,
    first_name: firstName(stripeCustomer?.name),
    plan_name: planName,
  }
}

async function sendStripeTransactional(prefix, { to, userId, customer, trigger }) {
  const transactionalMessageId = transactionalIds[prefix]
  if (!transactionalMessageId || !to || !userId) return null

  return sendTransactionalMessage({
    transactionalMessageId,
    to,
    identifiers: { id: userId },
    messageData: {
      customer,
      trigger,
    },
    messageCategory: 'strictly_transactional',
    allowUnsubscribedTransactional: true,
    consentOwner: 'billing',
  })
}

export function createStripeWebhookRouter({
  stripeClient,
  logger = console,
} = {}) {
  const stripeSecretKey = env('STRIPE_SECRET_KEY', 'STRIPE_LIVE_KEY')
  const webhookSecret = env('STRIPE_WEBHOOK_SECRET')

  if (!stripeClient) {
    if (!stripeSecretKey) {
      throw new Error('Missing STRIPE_SECRET_KEY or STRIPE_LIVE_KEY')
    }
    stripeClient = new Stripe(stripeSecretKey)
  }

  if (!webhookSecret) {
    throw new Error('Missing STRIPE_WEBHOOK_SECRET')
  }

  const router = express.Router()

  router.post(
    '/',
    express.raw({ type: 'application/json' }),
    async (req, res) => {
      let event

      try {
        const signature = req.headers['stripe-signature']
        event = stripeClient.webhooks.constructEvent(req.body, signature, webhookSecret)
      } catch (error) {
        logger.error('[stripe-webhook] signature verification failed', error)
        res.status(400).send('Invalid signature')
        return
      }

      try {
        switch (event.type) {
          case 'invoice.payment_succeeded': {
            const invoice = event.data.object
            const stripeCustomer = await resolveStripeCustomer(stripeClient, invoice.customer)
            const metadata = mergeMetadata(
              invoice.metadata,
              invoice.subscription_details?.metadata,
              stripeCustomer?.metadata,
            )
            const userId = metadata.user_id || metadata.userId || metadata.foundersnest_user_id || invoice.customer
            const email = invoice.customer_email || stripeCustomer?.email
            const planName = planNameFromInvoice(invoice)

            if (!userId || !email) break

            if (isFirstInvoice(invoice)) {
              await cio.trackSubscriptionStarted(userId, {
                planName,
                amount: amountFromCents(invoice.amount_paid),
                billingCycle: invoice.lines?.data?.[0]?.price?.recurring?.interval || 'month',
                nextBillingDate: isoFromUnix(invoice.lines?.data?.[0]?.period?.end),
                receiptNumber: invoice.number,
                chargedDate: isoFromUnix(invoice.status_transitions?.paid_at || invoice.created),
              })

              await sendStripeTransactional('TX6', {
                to: email,
                userId,
                customer: subscriptionCustomerPayload({ userId, email, stripeCustomer, planName }),
                trigger: {
                  amount: amountFromCents(invoice.amount_paid),
                  plan_name: planName,
                  receipt_number: invoice.number,
                  charged_date: isoFromUnix(invoice.status_transitions?.paid_at || invoice.created),
                  next_billing_date: isoFromUnix(invoice.lines?.data?.[0]?.period?.end),
                  billing_cycle: invoice.lines?.data?.[0]?.price?.recurring?.interval || 'month',
                },
              })
            } else {
              await cio.identify(userId, {
                next_billing_date: isoFromUnix(invoice.lines?.data?.[0]?.period?.end),
                plan_name: planName,
              })
            }

            break
          }

          case 'invoice.payment_failed': {
            const invoice = event.data.object
            const stripeCustomer = await resolveStripeCustomer(stripeClient, invoice.customer)
            const metadata = mergeMetadata(
              invoice.metadata,
              invoice.subscription_details?.metadata,
              stripeCustomer?.metadata,
            )
            const userId = metadata.user_id || metadata.userId || metadata.foundersnest_user_id || invoice.customer
            const email = invoice.customer_email || stripeCustomer?.email
            const attemptNumber = invoice.attempt_count || 1

            if (!userId || !email) break

            const trigger = {
              attempt_number: attemptNumber,
              failed_amount: amountFromCents(invoice.amount_due || invoice.amount_remaining || invoice.amount_paid),
              failed_date: isoFromUnix(invoice.created),
              failure_reason: invoice.last_finalization_error?.message || invoice.status || 'payment_failed',
              card_brand: invoice.payment_settings?.default_mandate || stripeCustomer?.invoice_settings?.default_payment_method?.card?.brand,
              card_last4: stripeCustomer?.sources?.data?.[0]?.last4,
              next_retry_date: isoFromUnix(invoice.next_payment_attempt),
              retry_days:
                invoice.next_payment_attempt && invoice.created
                  ? Math.max(1, Math.ceil((invoice.next_payment_attempt - invoice.created) / 86400))
                  : undefined,
              suspension_date:
                invoice.next_payment_attempt
                  ? new Date((invoice.next_payment_attempt + 3 * 86400) * 1000).toISOString()
                  : undefined,
              update_payment_url: env('BILLING_PORTAL_URL', 'VITE_APP_URL')
                ? `${env('BILLING_PORTAL_URL', 'VITE_APP_URL')}/settings/billing`
                : undefined,
            }

            await cio.trackPaymentFailed(userId, {
              attemptNumber,
              failedAmount: trigger.failed_amount,
              failedDate: trigger.failed_date,
              failureReason: trigger.failure_reason,
              cardBrand: trigger.card_brand,
              cardLast4: trigger.card_last4,
              nextRetryDate: trigger.next_retry_date,
              retryDays: trigger.retry_days,
              suspensionDate: trigger.suspension_date,
            })

            await sendStripeTransactional(attemptNumber >= 3 ? 'TX8' : 'TX7', {
              to: email,
              userId,
              customer: subscriptionCustomerPayload({
                userId,
                email,
                stripeCustomer,
                planName: planNameFromInvoice(invoice),
              }),
              trigger,
            })

            break
          }

          case 'customer.subscription.deleted': {
            const subscription = event.data.object
            const stripeCustomer = await resolveStripeCustomer(stripeClient, subscription.customer)
            const metadata = mergeMetadata(subscription.metadata, stripeCustomer?.metadata)
            const userId = metadata.user_id || metadata.userId || metadata.foundersnest_user_id || subscription.customer
            const email = stripeCustomer?.email
            const planName =
              subscription.items?.data?.[0]?.price?.nickname ||
              subscription.items?.data?.[0]?.plan?.nickname ||
              subscription.metadata?.plan_name ||
              'Pro Monthly'

            if (!userId || !email) break

            const trigger = {
              cancelled_date: isoFromUnix(subscription.canceled_at || subscription.ended_at || subscription.cancel_at),
              access_end_date: isoFromUnix(subscription.current_period_end),
              final_amount: amountFromCents(subscription.items?.data?.[0]?.price?.unit_amount),
              final_charge_date: isoFromUnix(subscription.current_period_end),
              reactivate_url: env('VITE_APP_URL')
                ? `${env('VITE_APP_URL')}/billing/reactivate`
                : undefined,
            }

            await cio.trackSubscriptionCancelled(userId, {
              cancelledDate: trigger.cancelled_date,
              accessEndDate: trigger.access_end_date,
              finalAmount: trigger.final_amount,
              finalChargeDate: trigger.final_charge_date,
            })

            await sendStripeTransactional('TX9', {
              to: email,
              userId,
              customer: subscriptionCustomerPayload({ userId, email, stripeCustomer, planName }),
              trigger,
            })
            break
          }

          case 'customer.source.updated': {
            const source = event.data.object
            const stripeCustomer = await resolveStripeCustomer(stripeClient, source.customer)
            const metadata = mergeMetadata(source.metadata, stripeCustomer?.metadata)
            const userId = metadata.user_id || metadata.userId || metadata.foundersnest_user_id || source.customer
            const email = stripeCustomer?.email

            if (!userId || !email) break

            const trigger = {
              card_brand: source.brand,
              card_last4: source.last4,
              card_expiry: `${String(source.exp_month).padStart(2, '0')}/${source.exp_year}`,
              updated_at: new Date().toISOString(),
              next_amount: undefined,
              next_billing_date: undefined,
              manage_billing_url: env('VITE_APP_URL')
                ? `${env('VITE_APP_URL')}/settings/billing`
                : undefined,
            }

            await cio.trackPaymentMethodUpdated(userId, {
              cardBrand: trigger.card_brand,
              cardLast4: trigger.card_last4,
              cardExpiry: trigger.card_expiry,
              updatedAt: trigger.updated_at,
              nextAmount: trigger.next_amount,
              nextBillingDate: trigger.next_billing_date,
            })

            await sendStripeTransactional('TX10', {
              to: email,
              userId,
              customer: subscriptionCustomerPayload({
                userId,
                email,
                stripeCustomer,
                planName: stripeCustomer?.metadata?.plan_name,
              }),
              trigger,
            })
            break
          }

          default:
            logger.info('[stripe-webhook] ignored event', event.type)
            break
        }

        res.status(200).json({ received: true })
      } catch (error) {
        logger.error('[stripe-webhook] handler failed', error)
        res.status(500).json({ error: 'Webhook processing failed' })
      }
    },
  )

  return router
}

async function resolveStripeCustomer(stripeClient, customerRef) {
  if (!customerRef || isDeletedCustomer(customerRef)) return null
  if (typeof customerRef === 'object') return customerRef
  return stripeClient.customers.retrieve(customerRef)
}

export default createStripeWebhookRouter
