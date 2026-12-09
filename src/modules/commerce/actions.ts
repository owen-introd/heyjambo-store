import type { CommerceCartLine, CommerceReducerAction, CommerceState } from './types'

function mergeCartLine(cart: CommerceCartLine[], nextLine: CommerceCartLine): CommerceCartLine[] {
  const existing = cart.find((line) => line.variantId === nextLine.variantId)
  if (!existing) {
    return [...cart, nextLine]
  }

  return cart.map((line) =>
    line.variantId === nextLine.variantId
      ? { ...line, quantity: line.quantity + nextLine.quantity }
      : line,
  )
}

export function commerceReducer(state: CommerceState, action: CommerceReducerAction): CommerceState {
  switch (action.type) {
    case 'set_tab':
      return { ...state, activeTab: action.tab }
    case 'set_category':
      return { ...state, selectedCategory: action.category }
    case 'set_search':
      return { ...state, searchQuery: action.value }
    case 'hydrate_cart':
      return { ...state, cart: action.cart }
    case 'open_product':
      return { ...state, selectedProduct: action.product, productModalOpen: true }
    case 'close_product':
      return { ...state, productModalOpen: false, selectedProduct: null }
    case 'open_checkout':
      return { ...state, checkoutOpen: true }
    case 'close_checkout':
      return { ...state, checkoutOpen: false }
    case 'add_to_cart':
      return {
        ...state,
        cart: mergeCartLine(state.cart, action.line),
        checkoutOpen: true,
      }
    case 'remove_from_cart':
      return {
        ...state,
        cart: state.cart.filter((line) => line.variantId !== action.variantId),
      }
    case 'set_quantity':
      return {
        ...state,
        cart: state.cart
          .map((line) =>
            line.variantId === action.variantId
              ? { ...line, quantity: Math.max(1, Math.trunc(action.quantity || 1)) }
              : line,
          )
          .filter((line) => line.quantity > 0),
      }
    case 'clear_cart':
      return { ...state, cart: [], checkoutOpen: false }
    default:
      return state
  }
}
