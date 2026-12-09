import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

describe('commerce-hub Shopify storefront queries', () => {
  it('do not request quantityAvailable from Storefront API products', () => {
    const source = readFileSync(
      resolve(process.cwd(), 'supabase/functions/commerce-hub/index.ts'),
      'utf8',
    )

    expect(source).not.toMatch(/query CommerceProducts[\s\S]*quantityAvailable/)
    expect(source).not.toMatch(/query CommerceProduct[\s\S]*quantityAvailable/)
  })
})
