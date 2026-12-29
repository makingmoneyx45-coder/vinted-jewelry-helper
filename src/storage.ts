import type { JewelryItem } from "./model";

const DATABASE_NAME = "glimmer-jewelry";
const DATABASE_VERSION = 1;
const STORE_NAME = "items";

function openDatabase(): Promise<IDBDatabase> {
  if (!("indexedDB" in window)) {
    return Promise.reject(new Error("This browser does not support local item storage."));
  }

  return new Promise((resolve, reject) => {
    const request = window.indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(STORE_NAME, { keyPath: "id" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Could not open local item storage."));
  });
}

function runTransaction<T>(
  operation: (store: IDBObjectStore) => IDBRequest<T>,
  mode: IDBTransactionMode,
): Promise<T> {
  return openDatabase().then(
    (database) =>
      new Promise<T>((resolve, reject) => {
        const transaction = database.transaction(STORE_NAME, mode);
        const request = operation(transaction.objectStore(STORE_NAME));
        let result: { value: T } | undefined;
        request.onsuccess = () => {
          result = { value: request.result };
        };
        request.onerror = () => reject(request.error ?? new Error("Local storage operation failed."));
        transaction.oncomplete = () => {
          database.close();
          if (!result) {
            reject(new Error("Local storage operation completed without a result."));
            return;
          }
          resolve(result.value);
        };
        transaction.onerror = () => {
          database.close();
          reject(transaction.error ?? new Error("Local storage transaction failed."));
        };
        transaction.onabort = () => {
          database.close();
          reject(transaction.error ?? new Error("Local storage transaction was interrupted."));
        };
      }),
  );
}

export function loadItems(): Promise<JewelryItem[]> {
  return runTransaction<JewelryItem[]>((store) => store.getAll(), "readonly");
}

export function saveItem(item: JewelryItem): Promise<IDBValidKey> {
  return runTransaction<IDBValidKey>((store) => store.put(item), "readwrite");
}

export function deleteItem(id: string): Promise<void> {
  return runTransaction<undefined>((store) => store.delete(id), "readwrite").then(() => undefined);
}
