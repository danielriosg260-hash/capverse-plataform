import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

/**
 * SecureStore supports small values on Android (historically ~2 KB).
 * Supabase sessions can exceed that, so values are chunked and re-assembled.
 * Web has no SecureStore: the browser storage fallback keeps Expo Web usable.
 */
const CHUNK_SIZE = 1800;
const COUNT_SUFFIX = ".__chunks";
const CHUNK_SEPARATOR = ".__part.";

function safeKey(key: string): string {
  return key.replace(/[^A-Za-z0-9._-]/g, "_");
}

let queue: Promise<unknown> = Promise.resolve();

function serial<T>(task: () => Promise<T>): Promise<T> {
  const next = queue.then(task, task);
  queue = next.then(
    () => undefined,
    () => undefined,
  );
  return next;
}

const webFallback = {
  async getItem(key: string): Promise<string | null> {
    try {
      return globalThis.localStorage?.getItem(key) ?? null;
    } catch {
      return null;
    }
  },
  async setItem(key: string, value: string): Promise<void> {
    try {
      globalThis.localStorage?.setItem(key, value);
    } catch {
      /* Private browsing can reject storage. */
    }
  },
  async removeItem(key: string): Promise<void> {
    try {
      globalThis.localStorage?.removeItem(key);
    } catch {
      /* Ignore unavailable storage. */
    }
  },
};

async function rawGet(key: string): Promise<string | null> {
  if (Platform.OS === "web") return webFallback.getItem(key);
  try {
    return await SecureStore.getItemAsync(safeKey(key));
  } catch {
    return null;
  }
}

async function rawSet(key: string, value: string): Promise<void> {
  if (Platform.OS === "web") {
    await webFallback.setItem(key, value);
    return;
  }
  await SecureStore.setItemAsync(safeKey(key), value, {
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });
}

async function rawRemove(key: string): Promise<void> {
  if (Platform.OS === "web") {
    await webFallback.removeItem(key);
    return;
  }
  try {
    await SecureStore.deleteItemAsync(safeKey(key));
  } catch {
    /* Deleting a missing key is safe. */
  }
}

async function readChunkCount(key: string): Promise<number> {
  const raw = await rawGet(`${safeKey(key)}${COUNT_SUFFIX}`);
  const count = raw ? Number.parseInt(raw, 10) : 0;
  return Number.isFinite(count) && count > 0 ? count : 0;
}

export const secureStorage = {
  getItem(key: string): Promise<string | null> {
    return serial(async () => {
      const count = await readChunkCount(key);
      if (count <= 1) {
        const single = await rawGet(key);
        if (single !== null || count === 0) return single;
      }
      const chunks: string[] = [];
      for (let index = 0; index < count; index += 1) {
        const chunk = await rawGet(`${safeKey(key)}${CHUNK_SEPARATOR}${index}`);
        if (chunk === null) return null;
        chunks.push(chunk);
      }
      return chunks.join("");
    });
  },

  setItem(key: string, value: string): Promise<void> {
    return serial(async () => {
      const previousCount = await readChunkCount(key);
      if (value.length <= CHUNK_SIZE) {
        await rawSet(key, value);
        await rawSet(`${safeKey(key)}${COUNT_SUFFIX}`, "1");
        for (let index = 0; index < previousCount; index += 1) {
          await rawRemove(`${safeKey(key)}${CHUNK_SEPARATOR}${index}`);
        }
        return;
      }
      const chunks: string[] = [];
      for (let offset = 0; offset < value.length; offset += CHUNK_SIZE) {
        chunks.push(value.slice(offset, offset + CHUNK_SIZE));
      }
      for (const [index, chunk] of chunks.entries()) {
        await rawSet(`${safeKey(key)}${CHUNK_SEPARATOR}${index}`, chunk);
      }
      await rawSet(`${safeKey(key)}${COUNT_SUFFIX}`, String(chunks.length));
      await rawRemove(key);
      for (let index = chunks.length; index < previousCount; index += 1) {
        await rawRemove(`${safeKey(key)}${CHUNK_SEPARATOR}${index}`);
      }
    });
  },

  removeItem(key: string): Promise<void> {
    return serial(async () => {
      const count = await readChunkCount(key);
      for (let index = 0; index < count; index += 1) {
        await rawRemove(`${safeKey(key)}${CHUNK_SEPARATOR}${index}`);
      }
      await rawRemove(`${safeKey(key)}${COUNT_SUFFIX}`);
      await rawRemove(key);
    });
  },
};
