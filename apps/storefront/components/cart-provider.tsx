'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { Product } from '@/lib/products'
import {
  addLineItem,
  createCart,
  getCart,
  removeLineItem,
  storeReady,
  updateLineItem,
  type StoreCart,
  type StoreLineItem,
} from '@/lib/store-client'

export const CART_STORAGE_KEY = 'indikart-cart-id'

type CartContextValue = {
  cart: StoreCart | null
  items: StoreLineItem[]
  count: number
  loading: boolean
  add: (product: Product) => Promise<void>
  addVariant: (variantId: string, quantity?: number) => Promise<void>
  setQty: (lineId: string, qty: number) => Promise<void>
  remove: (lineId: string) => Promise<void>
  clear: () => Promise<void>
  reset: () => void
}

const CartContext = createContext<CartContextValue | null>(null)

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<StoreCart | null>(null)
  const [loading, setLoading] = useState(true)

  // Resume the backend cart saved in this browser.
  useEffect(() => {
    const id = localStorage.getItem(CART_STORAGE_KEY)
    if (!id || !storeReady) {
      setLoading(false)
      return
    }
    getCart(id)
      .then(setCart)
      .catch(() => localStorage.removeItem(CART_STORAGE_KEY))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    if (cart) localStorage.setItem(CART_STORAGE_KEY, cart.id)
  }, [cart])

  const ensureCart = useCallback(async (): Promise<StoreCart> => {
    if (cart) return cart
    const savedId = localStorage.getItem(CART_STORAGE_KEY)
    if (savedId) {
      const saved = await getCart(savedId).catch(() => null)
      if (saved) return saved
      localStorage.removeItem(CART_STORAGE_KEY)
    }
    return createCart()
  }, [cart])

  const addVariant = useCallback(
    async (variantId: string, quantity = 1) => {
      if (!variantId) throw new Error('This product is not available to order yet.')
      const active = await ensureCart()
      setCart(await addLineItem(active.id, variantId, Math.max(1, Math.floor(quantity) || 1)))
    },
    [ensureCart]
  )

  const add = useCallback(
    async (product: Product) => {
      if (!product.variantId) throw new Error('This product is not available to order yet.')
      await addVariant(product.variantId, Math.max(1, product.moq ?? 1))
    },
    [addVariant]
  )

  const setQty = useCallback(
    async (lineId: string, qty: number) => {
      if (!cart) return
      setCart(
        qty <= 0
          ? await removeLineItem(cart.id, lineId)
          : await updateLineItem(cart.id, lineId, qty)
      )
    },
    [cart]
  )

  const remove = useCallback(
    async (lineId: string) => {
      if (!cart) return
      setCart(await removeLineItem(cart.id, lineId))
    },
    [cart]
  )

  const clear = useCallback(async () => {
    if (!cart) return
    let next = cart
    for (const item of cart.items) {
      next = await removeLineItem(cart.id, item.id)
    }
    setCart(next)
  }, [cart])

  const reset = useCallback(() => {
    localStorage.removeItem(CART_STORAGE_KEY)
    setCart(null)
  }, [])

  const value = useMemo(
    () => ({
      cart,
      items: cart?.items ?? [],
      count: (cart?.items ?? []).reduce((n, i) => n + i.quantity, 0),
      loading,
      add,
      addVariant,
      setQty,
      remove,
      clear,
      reset,
    }),
    [cart, loading, add, addVariant, setQty, remove, clear, reset]
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used inside CartProvider')
  return ctx
}
