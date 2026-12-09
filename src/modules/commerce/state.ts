import type { CommerceState } from './types'

export function createInitialCommerceState(): CommerceState {
  return {
    activeTab: 'store',
    selectedCategory: 'All',
    searchQuery: '',
    cart: [],
    selectedProduct: null,
    productModalOpen: false,
    checkoutOpen: false,
  }
}
