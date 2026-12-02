import type { LabDesign } from "./design";

const database = "capverse-custom-lab";
const store = "designs";
async function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(database, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(store, { keyPath: "id" });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
async function run<T>(mode: IDBTransactionMode, action: (object: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const transaction = db.transaction(store, mode);
      const request = action(transaction.objectStore(store));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = () => reject(transaction.error ?? request.error ?? new Error("Almacenamiento interrumpido"));
      transaction.onerror = () => reject(transaction.error ?? request.error);
    });
  } finally { db.close(); }
}
export const listDesigns = () => run<LabDesign[]>("readonly", (object) => object.getAll());
export const getDesign = (id: string) => run<LabDesign | undefined>("readonly", (object) => object.get(id));
export const putDesign = (design: LabDesign) => run("readwrite", (object) => object.put(design));
export const deleteDesign = (id: string) => run("readwrite", (object) => object.delete(id));
export function copyDesign(design: LabDesign) {
  const date = new Date().toISOString();
  return { ...design, id: crypto.randomUUID(), name: design.name.slice(0, 52) + " (copia)", created: date, updated: date };
}
export function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

// Compare inside the same IndexedDB transaction; a local save during a cloud read must survive recovery.
export async function putDesignIfNewer(design: LabDesign): Promise<boolean> {
  const db = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(store, "readwrite");
      const object = tx.objectStore(store);
      let replaced = false;
      const request = object.get(design.id);
      request.onsuccess = () => {
        const local = request.result as LabDesign | undefined;
        if (!local || Date.parse(local.updated) < Date.parse(design.updated)) {
          object.put(design); replaced = true;
        }
      };
      tx.oncomplete = () => resolve(replaced);
      tx.onabort = () => reject(tx.error ?? new Error("Almacenamiento interrumpido"));
      tx.onerror = () => reject(tx.error);
    });
  } finally { db.close(); }
}
