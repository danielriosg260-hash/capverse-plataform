import AsyncStorage from "@react-native-async-storage/async-storage";
import type { StateStorage } from "zustand/middleware";

let activeAccountScope: string | null = null;

export function setActiveAccountScope(userId: string | null): void {
  activeAccountScope = userId;
}

function scopedKey(key: string, scope: string): string {
  return `${key}::account:${encodeURIComponent(scope)}`;
}

export const accountScopedStorage: StateStorage = {
  async getItem(key) {
    const scope = activeAccountScope;
    if (!scope) return null;

    const keyForScope = scopedKey(key, scope);
    const saved = await AsyncStorage.getItem(keyForScope);
    if (saved !== null) return saved;

    if (scope !== "guest") return null;
    const legacy = await AsyncStorage.getItem(key);
    if (legacy !== null) await AsyncStorage.setItem(keyForScope, legacy);
    return legacy;
  },
  async setItem(key, value) {
    const scope = activeAccountScope;
    if (scope) await AsyncStorage.setItem(scopedKey(key, scope), value);
  },
  async removeItem(key) {
    const scope = activeAccountScope;
    if (scope) await AsyncStorage.removeItem(scopedKey(key, scope));
  },
};
