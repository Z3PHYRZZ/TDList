import {appDataDir} from '@tauri-apps/api/path';
import {mkdir, readFile, writeFile} from '@tauri-apps/plugin-fs';
import type {Attachment} from '../types';
import {appRepo} from '../data/appRepo';
import {isTauriRuntime} from '../data/taskRepo';

const DB_NAME = 'tdlist-attachment-blobs';
const STORE = 'blobs';

// Fallback blob map when IndexedDB is unavailable (e.g. jsdom).
const memoryBlobs = new Map<string, Blob>();

function openBlobDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') { reject(new Error('no idb')); return; }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function putBrowserBlob(id: string, blob: Blob): Promise<void> {
  memoryBlobs.set(id, blob);
  try {
    const db = await openBlobDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).put(blob, id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch { /* memory fallback already set */ }
}

async function getBrowserBlob(id: string): Promise<Blob | undefined> {
  try {
    const db = await openBlobDb();
    const found = await new Promise<Blob | undefined>((resolve, reject) => {
      const req = db.transaction(STORE, 'readonly').objectStore(STORE).get(id);
      req.onsuccess = () => resolve(req.result as Blob | undefined);
      req.onerror = () => reject(req.error);
    });
    db.close();
    if (found) return found;
  } catch { /* fall through */ }
  return memoryBlobs.get(id);
}

async function deleteBrowserBlob(id: string): Promise<void> {
  memoryBlobs.delete(id);
  try {
    const db = await openBlobDb();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
    db.close();
  } catch { /* ignore */ }
}

function extensionFor(file: File): string {
  const m = /\.([a-z0-9]{1,8})$/i.exec(file.name);
  if (m) return m[1].toLowerCase();
  const map: Record<string, string> = {
    'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif',
    'video/mp4': 'mp4', 'video/webm': 'webm', 'video/quicktime': 'mov',
    'audio/webm': 'webm', 'audio/ogg': 'ogg', 'audio/mpeg': 'mp3', 'audio/mp4': 'm4a', 'audio/wav': 'wav',
  };
  return map[file.type] ?? '';
}

/** Save a picked or recorded File for a task and return its stored metadata row. */
export async function saveAttachmentFile(taskId: string, file: File): Promise<Attachment> {
  const id = crypto.randomUUID();
  const ext = extensionFor(file);
  const storedName = ext ? `${id}.${ext}` : id;
  const relPath = `attachments/${taskId}/${storedName}`;
  const mime = file.type || (file.name.endsWith('.webm') ? 'audio/webm' : null);
  if (isTauriRuntime()) {
    const base = await appDataDir();
    await mkdir(`${base}/attachments/${taskId}`, {recursive: true});
    await writeFile(`${base}/${relPath}`, new Uint8Array(await file.arrayBuffer()));
    return appRepo.addAttachment({
      id, task_id: taskId, name: file.name || storedName, path: relPath, mime, size: file.size,
    });
  }
  await putBrowserBlob(id, file);
  return appRepo.addAttachment({
    id, task_id: taskId, name: file.name || storedName, path: relPath, mime, size: file.size,
  });
}

const urlCache = new Map<string, string>();

/** Object URL usable in <img>, <video>, <audio> or download links in both Tauri and browser. */
export async function getAttachmentUrl(att: Attachment): Promise<string> {
  const cached = urlCache.get(att.id);
  if (cached) return cached;
  let blob: Blob;
  if (isTauriRuntime()) {
    const base = await appDataDir();
    const bytes = await readFile(`${base}/${att.path}`);
    blob = new Blob([new Uint8Array(bytes)], {type: att.mime ?? 'application/octet-stream'});
  } else {
    const stored = await getBrowserBlob(att.id);
    if (!stored) throw new Error('Attachment data not found on this device');
    blob = stored.type ? stored : new Blob([stored], {type: att.mime ?? 'application/octet-stream'});
  }
  const url = URL.createObjectURL(blob);
  urlCache.set(att.id, url);
  return url;
}

export async function removeStoredAttachment(att: Attachment): Promise<void> {
  await appRepo.removeAttachment(att.id);
  const cached = urlCache.get(att.id);
  if (cached) { URL.revokeObjectURL(cached); urlCache.delete(att.id); }
  if (!isTauriRuntime()) await deleteBrowserBlob(att.id);
}

export function fmtSize(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}
