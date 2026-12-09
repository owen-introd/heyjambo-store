import { useEffect, useMemo, useState } from 'react'
import {
  TEMPLATE_NUMBERS,
  createBundleState,
  createIndividualState,
  createProState,
  getCartTemplates,
  getCheckoutState,
  getTemplateCartTotal,
  toggleTemplateInCart,
  type TemplatePlan,
} from '@/lib/templateStore'

type TemplateStoreSnapshot = {
  plan: TemplatePlan
  cart: number[]
}

const STORAGE_KEY = 'foundersnest-template-store:v1'

function readInitialState(): TemplateStoreSnapshot {
  if (typeof window === 'undefined') {
    return { plan: 'individual', cart: [] }
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return { plan: 'individual', cart: [] }
    const parsed = JSON.parse(raw) as Partial<TemplateStoreSnapshot>
    const plan = parsed.plan === 'bundle' || parsed.plan === 'pro' ? parsed.plan : 'individual'
    const cart = Array.isArray(parsed.cart)
      ? parsed.cart.map((value) => Number(value)).filter((value) => TEMPLATE_NUMBERS.includes(value))
      : []
    return { plan, cart }
  } catch {
    return { plan: 'individual', cart: [] }
  }
}

export function useTemplateStore() {
  const [plan, setPlan] = useState<TemplatePlan>(() => readInitialState().plan)
  const [cart, setCart] = useState<number[]>(() => readInitialState().cart)

  useEffect(() => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        plan,
        cart,
      }),
    )
  }, [cart, plan])

  const cartTemplates = useMemo(() => getCartTemplates(cart), [cart])
  const total = useMemo(() => getTemplateCartTotal(plan, cart), [cart, plan])
  const checkout = useMemo(() => getCheckoutState(plan, cart), [cart, plan])

  const toggleTemplate = (templateNumber: number) => {
    const nextState = toggleTemplateInCart(cart, templateNumber, plan)
    setCart(nextState.cart)
    setPlan(nextState.plan)
  }

  const selectBundle = () => {
    const nextState = createBundleState()
    setCart(nextState.cart)
    setPlan(nextState.plan)
  }

  const selectPro = () => {
    const nextState = createProState()
    setCart(nextState.cart)
    setPlan(nextState.plan)
  }

  const selectIndividual = (nextCart = cart) => {
    const nextState = createIndividualState(nextCart)
    setCart(nextState.cart)
    setPlan(nextState.plan)
  }

  return {
    plan,
    cart,
    cartTemplates,
    total,
    checkout,
    isInCart: (templateNumber: number) => cart.includes(templateNumber),
    setPlan,
    setCart,
    toggleTemplate,
    selectBundle,
    selectPro,
    selectIndividual,
  }
}
