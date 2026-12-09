import crypto from 'node:crypto'

import express from 'express'
import Redis from 'ioredis'

import transactionalIds from '../../transactional_ids.json' with { type: 'json' }
import { cio, sendTransactionalMessage, triggerCampaignById } from '../services/customerio.js'

function env(...keys) {
  for (const key of keys) {
    const value = process.env[key]
    if (value !== undefined && value !== null && `${value}`.trim()) {
      return `${value}`.trim()
    }
  }

  return ''
}

function isoDate(value) {
  if (!value) return undefined
  const timestamp = new Date(value).toISOString()
  return Number.isNaN(new Date(value).getTime()) ? undefined : timestamp
}

function amountString(value) {
  if (value === null || value === undefined || value === '') return undefined
  return `${value}`
}

function firstName(fullName, fallback = 'Founder') {
  return `${fullName || fallback}`.trim().split(/\s+/)[0]
}

function buildCustomerPayload(userId, email, fullName, extras = {}) {
  return {
    id: userId,
    email,
    name: fullName,
    first_name: firstName(fullName),
    ...extras,
  }
}

function buildRedisClient(redis) {
  if (redis) return redis

  const redisUrl = env('REDIS_URL', 'VALKEY_URL')
  if (!redisUrl) return null
  return new Redis(redisUrl)
}

async function sendShopifyTransactional(prefix, { to, userId, customer, trigger }) {
  const transactionalMessageId = transactionalIds[prefix]
  if (!transactionalMessageId || !to || !userId) return null

  return sendTransactionalMessage({
    transactionalMessageId,
    to,
    identifiers: { id: userId },
    messageData: {
      customer,
      trigger,
      order: trigger,
    },
    messageCategory: 'strictly_transactional',
    allowUnsubscribedTransactional: true,
    consentOwner: 'commerce',
  })
}

function checkoutKey(checkout) {
  return `shopify_checkout:${checkout.token || checkout.id}`
}

export function mapShopifyItemsToCIO(lineItems = []) {
  return lineItems.map((item) => ({
    name: item.title,
    sku: item.sku,
    quantity: item.quantity,
    price: amountString(item.price || item.price_set?.shop_money?.amount),
    variant_title: item.variant_title,
    vendor: item.vendor,
    product_id: item.product_id,
  }))
}

export function createShopifyWebhookRouter({
  redis,
  logger = console,
} = {}) {
  const webhookSecret = env('SHOPIFY_WEBHOOK_SECRET')
  if (!webhookSecret) {
    throw new Error('Missing SHOPIFY_WEBHOOK_SECRET')
  }

  const redisClient = buildRedisClient(redis)
  const router = express.Router()

  router.post(
    '/',
    express.raw({ type: 'application/json' }),
    async (req, res) => {
      try {
        if (!isValidShopifyHmac(req.body, req.headers['x-shopify-hmac-sha256'], webhookSecret)) {
          res.status(401).send('Invalid Shopify HMAC')
          return
        }

        const topic = `${req.headers['x-shopify-topic'] || ''}`.toLowerCase()
        const payload = JSON.parse(req.body.toString('utf8'))

        switch (topic) {
          case 'orders/create':
            await handleOrderCreated(payload)
            break
          case 'fulfillments/create':
            await handleFulfillmentCreated(payload)
            break
          case 'fulfillments/update':
            await handleFulfillmentUpdated(payload)
            break
          case 'refunds/create':
            await handleRefundCreated(payload)
            break
          case 'checkouts/create':
            await handleCheckoutCreated(payload)
            break
          case 'checkouts/update':
            await handleCheckoutUpdated(payload)
            break
          default:
            logger.info('[shopify-webhook] ignored topic', topic)
            break
        }

        res.status(200).json({ received: true })
      } catch (error) {
        logger.error('[shopify-webhook] handler failed', error)
        res.status(500).json({ error: 'Webhook processing failed' })
      }
    },
  )

  async function handleOrderCreated(order) {
    const userId = resolveShopifyUserId(order)
    const email = order.email || order.customer?.email
    if (!userId || !email) return

    const items = mapShopifyItemsToCIO(order.line_items)
    const trigger = {
      order_number: order.name || order.order_number,
      items,
      subtotal: amountString(order.subtotal_price),
      shipping: amountString(order.total_shipping_price_set?.shop_money?.amount || order.total_shipping_price_set?.presentment_money?.amount || order.shipping_lines?.[0]?.price),
      total: amountString(order.total_price),
      shipping_name: `${order.shipping_address?.first_name || ''} ${order.shipping_address?.last_name || ''}`.trim(),
      shipping_address: [order.shipping_address?.address1, order.shipping_address?.address2].filter(Boolean).join(', '),
      shipping_city: order.shipping_address?.city,
      shipping_state: order.shipping_address?.province_code || order.shipping_address?.province,
      shipping_zip: order.shipping_address?.zip,
      estimated_delivery: order.note_attributes?.find((attribute) => attribute.name === 'estimated_delivery')?.value,
      status_url: order.order_status_url,
    }

    await cio.trackOrderPlaced(userId, trigger)
    await sendShopifyTransactional('U1', {
      to: email,
      userId,
      customer: buildCustomerPayload(userId, email, `${order.customer?.first_name || ''} ${order.customer?.last_name || ''}`.trim()),
      trigger,
    })
  }

  async function handleFulfillmentCreated(fulfillment) {
    const userId = resolveShopifyUserId(fulfillment)
    const email = fulfillment.email || fulfillment.order?.email || fulfillment.order?.customer?.email
    if (!userId || !email) return

    const trigger = {
      order_number: fulfillment.order?.name || fulfillment.order_id,
      carrier: fulfillment.tracking_company,
      tracking_number: fulfillment.tracking_number || fulfillment.tracking_numbers?.[0],
      tracking_url: fulfillment.tracking_url || fulfillment.tracking_urls?.[0],
      estimated_delivery: fulfillment.estimated_delivery_at,
      shipped_date: isoDate(fulfillment.created_at),
    }

    await cio.trackOrderShipped(userId, trigger)
    await sendShopifyTransactional('U2', {
      to: email,
      userId,
      customer: buildCustomerPayload(
        userId,
        email,
        `${fulfillment.order?.customer?.first_name || ''} ${fulfillment.order?.customer?.last_name || ''}`.trim(),
      ),
      trigger,
    })
  }

  async function handleFulfillmentUpdated(fulfillment) {
    if (`${fulfillment.shipment_status || ''}`.toLowerCase() !== 'delivered') return

    const userId = resolveShopifyUserId(fulfillment)
    const email = fulfillment.email || fulfillment.order?.email || fulfillment.order?.customer?.email
    if (!userId || !email) return

    const trigger = {
      order_number: fulfillment.order?.name || fulfillment.order_id,
      delivered_date: isoDate(fulfillment.updated_at),
      shipping_address: [
        fulfillment.order?.shipping_address?.address1,
        fulfillment.order?.shipping_address?.address2,
        fulfillment.order?.shipping_address?.city,
      ]
        .filter(Boolean)
        .join(', '),
      review_url: env('FOUNDERS_UNIFORM_REVIEW_URL') || 'https://foundersuniform.com/reviews',
      items: mapShopifyItemsToCIO(fulfillment.line_items || fulfillment.order?.line_items),
    }

    await cio.trackOrderDelivered(userId, trigger)
    await sendShopifyTransactional('U3', {
      to: email,
      userId,
      customer: buildCustomerPayload(
        userId,
        email,
        `${fulfillment.order?.customer?.first_name || ''} ${fulfillment.order?.customer?.last_name || ''}`.trim(),
      ),
      trigger,
    })
  }

  async function handleRefundCreated(refund) {
    const userId = resolveShopifyUserId(refund)
    const email = refund.order?.email || refund.order?.customer?.email
    if (!userId || !email) return

    const trigger = {
      order_number: refund.order?.name || refund.order_id,
      refund_amount: amountString(refund.transactions?.[0]?.amount || refund.order_adjustments?.[0]?.amount),
      refunded_date: isoDate(refund.created_at),
      items: mapShopifyItemsToCIO(refund.refund_line_items?.map((entry) => entry.line_item) || []),
    }

    await sendShopifyTransactional('U4', {
      to: email,
      userId,
      customer: buildCustomerPayload(
        userId,
        email,
        `${refund.order?.customer?.first_name || ''} ${refund.order?.customer?.last_name || ''}`.trim(),
      ),
      trigger,
    })
  }

  async function handleCheckoutCreated(checkout) {
    if (!redisClient) {
      logger.warn('[shopify-webhook] checkout/create skipped Redis persistence because REDIS_URL is missing')
      return
    }

    const record = {
      userId: resolveShopifyUserId(checkout),
      email: checkout.email || checkout.customer?.email,
      items: mapShopifyItemsToCIO(checkout.line_items),
      cartValue: amountString(checkout.total_price),
      recoveryUrl: checkout.abandoned_checkout_url,
      lowStockItem: checkout.line_items?.[0]?.title,
      updatedAt: checkout.updated_at,
    }

    await redisClient.set(checkoutKey(checkout), JSON.stringify(record), 'EX', 3600)
  }

  async function handleCheckoutUpdated(checkout) {
    if (checkout.completed_at) return

    const updatedAt = new Date(checkout.updated_at).getTime()
    if (!Number.isFinite(updatedAt) || Date.now() - updatedAt < 3600_000) return

    const userId = resolveShopifyUserId(checkout)
    const email = checkout.email || checkout.customer?.email
    if (!userId || !email) return

    let persisted = null
    if (redisClient) {
      const cached = await redisClient.get(checkoutKey(checkout))
      persisted = cached ? JSON.parse(cached) : null
    }

    const payload = {
      cartItems: persisted?.items || mapShopifyItemsToCIO(checkout.line_items),
      cartValue: persisted?.cartValue || amountString(checkout.total_price),
      recoveryUrl: persisted?.recoveryUrl || checkout.abandoned_checkout_url,
      lowStockItem: persisted?.lowStockItem || checkout.line_items?.[0]?.title,
      hoursRemaining: 24,
    }

    await cio.trackCartAbandoned(userId, payload)

    const campaignId = env('CIO_CAMPAIGN_UNIFORM_CART_ABANDONED_ID')
    if (campaignId) {
      await triggerCampaignById(campaignId, userId, {
        email,
        ...payload,
      })
    } else {
      logger.warn('[shopify-webhook] missing CIO_CAMPAIGN_UNIFORM_CART_ABANDONED_ID, skipped U5 campaign trigger')
    }
  }

  return router
}

function resolveShopifyUserId(resource) {
  return (
    resource?.note_attributes?.find?.((attribute) => attribute.name === 'user_id')?.value ||
    resource?.customer?.id ||
    resource?.customer?.email ||
    resource?.email ||
    resource?.admin_graphql_api_id ||
    resource?.id
  )
}

function isValidShopifyHmac(rawBody, headerValue, secret) {
  const computed = crypto.createHmac('sha256', secret).update(rawBody).digest('base64')
  const received = `${headerValue || ''}`
  if (!received) return false

  const expectedBuffer = Buffer.from(computed)
  const receivedBuffer = Buffer.from(received)
  if (expectedBuffer.length !== receivedBuffer.length) {
    return false
  }

  return crypto.timingSafeEqual(expectedBuffer, receivedBuffer)
}

export default createShopifyWebhookRouter
