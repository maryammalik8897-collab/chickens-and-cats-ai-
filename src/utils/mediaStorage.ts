import { GeneratedAsset, GeneratedVideo } from '../types';

const DB_NAME = 'ai-studio-pro-media';
const DB_VERSION = 1;
const IMAGES_STORE = 'images';
const VIDEOS_STORE = 'videos';

export interface MediaRecord {
  id: string;
  createdAtMs: number;
}

export function mergeUniqueMediaById<T extends { id: string }>(
  primary: T[],
  secondary: T[]
): T[] {
  const seen = new Set<string>();
  const result: T[] = [];
  for (const item of primary) {
    if (!seen.has(item.id)) {
      seen.add(item.id);
      result.push(item);
    }
  }
  for (const item of secondary) {
    if (!seen.has(item.id)) {
      seen.add(item.id);
      result.push(item);
    }
  }
  return result;
}

export function isSeedAssetId(id: string): boolean {
  return id.startsWith('seed-');
}

export function isPersistableMediaUrl(url: string): boolean {
  return typeof url === 'string' && url.length > 0 && !url.startsWith('blob:');
}

function openMediaDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(IMAGES_STORE)) {
        db.createObjectStore(IMAGES_STORE, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(VIDEOS_STORE)) {
        db.createObjectStore(VIDEOS_STORE, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Failed to open media database'));
  });
}

async function readStore<T extends MediaRecord>(storeName: string): Promise<T[]> {
  try {
    const db = await openMediaDb();
    return await new Promise<T[]>((resolve) => {
      const tx = db.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const req = store.getAll();
      req.onsuccess = () => {
        const items = (req.result as T[]) || [];
        items.sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
        resolve(items);
      };
      req.onerror = () => resolve([]);
    });
  } catch {
    return [];
  }
}

async function putStoreItem<T extends MediaRecord>(storeName: string, item: T): Promise<void> {
  try {
    const db = await openMediaDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).put(item);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Graceful no-op when storage is unavailable
  }
}

async function deleteStoreItem(storeName: string, id: string): Promise<void> {
  try {
    const db = await openMediaDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Graceful no-op
  }
}

export interface StoredGeneratedAsset extends GeneratedAsset {
  createdAtMs: number;
}

export interface StoredGeneratedVideo extends GeneratedVideo {
  createdAtMs: number;
}

export async function loadSavedImages(): Promise<GeneratedAsset[]> {
  return readStore<StoredGeneratedAsset>(IMAGES_STORE);
}

export async function saveImageAsset(asset: GeneratedAsset): Promise<void> {
  if (!isPersistableMediaUrl(asset.url) || isSeedAssetId(asset.id)) return;
  await putStoreItem<StoredGeneratedAsset>(IMAGES_STORE, {
    ...asset,
    createdAtMs: Date.now(),
  });
}

export async function removeSavedImageAsset(id: string): Promise<void> {
  await deleteStoreItem(IMAGES_STORE, id);
}

export async function loadSavedVideos(): Promise<GeneratedVideo[]> {
  return readStore<StoredGeneratedVideo>(VIDEOS_STORE);
}

export async function saveVideoAsset(video: GeneratedVideo): Promise<void> {
  if (!isPersistableMediaUrl(video.url)) return;
  await putStoreItem<StoredGeneratedVideo>(VIDEOS_STORE, {
    ...video,
    createdAtMs: Date.now(),
  });
}

export async function removeSavedVideoAsset(id: string): Promise<void> {
  await deleteStoreItem(VIDEOS_STORE, id);
}
