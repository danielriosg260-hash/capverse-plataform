import AsyncStorage from "@react-native-async-storage/async-storage";
import type { PendingOrder } from "@/features/commerce/order-service";

const keyFor = (owner: string) =>
  `capverse:pending-order:${encodeURIComponent(owner)}`;

/**
 * Pending checkout data is keyed by owner, not by the active account scope, so
 * switching accounts can never replay another user's request id.
 */
export const pendingOrderStore = {
  async read(owner: string): Promise<unknown> {
    if (!owner) return null;
    const raw = await AsyncStorage.getItem(keyFor(owner));
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  },

  async write(owner: string, pending: PendingOrder): Promise<void> {
    if (!owner) throw new Error("Order owner is required");
    await AsyncStorage.setItem(keyFor(owner), JSON.stringify(pending));
  },

  async clear(owner: string): Promise<void> {
    if (!owner) return;
    await AsyncStorage.removeItem(keyFor(owner));
  },
};
