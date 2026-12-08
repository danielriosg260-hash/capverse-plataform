import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { findVariant } from "@/features/catalogue/caps";
import { accountScopedStorage } from "@/store/account-storage";

type Cart = Record<string, number>;

const emptyCart: Cart = {};
const MAX_QUANTITY = 10;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === "object" && !Array.isArray(value);

function sanitizeCart(value: unknown): Cart {
  if (!isRecord(value)) return emptyCart;
  const entries = Object.entries(value).filter(([sku, quantity]) => {
    return Boolean(findVariant(sku)) && Number.isInteger(quantity) && Number(quantity) >= 1;
  });
  return Object.fromEntries(
    entries.map(([sku, quantity]) => [sku, Math.min(MAX_QUANTITY, Number(quantity))]),
  );
}

function sanitizeFavorites(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter((id): id is string => typeof id === "string"))];
}

interface CommerceState {
  cart: Cart;
  favorites: string[];
  addToCart: (sku: string, quantity?: number) => void;
  setQuantity: (sku: string, quantity: number) => void;
  removeFromCart: (sku: string) => void;
  clearCart: () => void;
  setCart: (cart: Cart) => void;
  resetAccountData: () => void;
  toggleFavorite: (productId: string) => boolean;
  isFavorite: (productId: string) => boolean;
  clearFavorites: () => void;
}

export const useCommerceStore = create<CommerceState>()(
  persist(
    (set, get) => ({
      cart: emptyCart,
      favorites: [],
      addToCart: (sku, quantity = 1) => {
        if (!findVariant(sku)) return;
        set((state) => ({
          cart: {
            ...state.cart,
            [sku]: Math.min(MAX_QUANTITY, (state.cart[sku] ?? 0) + quantity),
          },
        }));
      },
      setQuantity: (sku, quantity) => {
        if (!findVariant(sku)) return;
        set((state) => {
          const next = { ...state.cart };
          const clamped = Math.max(0, Math.min(MAX_QUANTITY, Math.round(quantity)));
          if (clamped === 0) delete next[sku];
          else next[sku] = clamped;
          return { cart: next };
        });
      },
      removeFromCart: (sku) => {
        set((state) => {
          const next = { ...state.cart };
          delete next[sku];
          return { cart: next };
        });
      },
      clearCart: () => set({ cart: emptyCart }),
      setCart: (cart) => set({ cart: sanitizeCart(cart) }),
      resetAccountData: () => set({ cart: emptyCart, favorites: [] }),
      toggleFavorite: (productId) => {
        const exists = get().favorites.includes(productId);
        set((state) => ({
          favorites: exists
            ? state.favorites.filter((id) => id !== productId)
            : [...state.favorites, productId],
        }));
        return !exists;
      },
      isFavorite: (productId) => get().favorites.includes(productId),
      clearFavorites: () => set({ favorites: [] }),
    }),
    {
      name: "capverse-commerce-v1",
      version: 1,
      storage: createJSONStorage(() => accountScopedStorage),
      partialize: (state) => ({ cart: state.cart, favorites: state.favorites }),
      merge: (persisted, current) => {
        const source = isRecord(persisted) ? persisted : {};
        return {
          ...current,
          cart: sanitizeCart(source.cart),
          favorites: sanitizeFavorites(source.favorites),
        };
      },
      skipHydration: true,
    },
  ),
);

export const cartCount = (cart: Cart) => Object.values(cart).reduce((total, amount) => total + amount, 0);
