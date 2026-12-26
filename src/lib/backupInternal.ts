import type {Attachment} from '../types';
export type BackupAttachment = Attachment & {data_b64?: string};

export function bytesToB64(bytes: Uint8Array): string {
  let bin = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(bin);
}

export function b64ToBlob(b64: string, mime: string): Blob {
  const bin = atob(b64);
  const buf = new ArrayBuffer(bin.length);
  const view = new Uint8Array(buf);
  for (let i = 0; i < bin.length; i++) view[i] = bin.charCodeAt(i);
  return new Blob([buf], {type: mime});
}

/** Rewrites attachment ids, task ids, and stored paths for the importing device. */
export function remapAttachments(
  attachments: BackupAttachment[],
  taskIds: Map<string, string>,
  taskOf: (att: Attachment) => string,
): Array<BackupAttachment & {newId: string; newPath: string}> {
  const out: Array<BackupAttachment & {newId: string; newPath: string}> = [];
  for (const att of attachments) {
    const targetTaskId = taskIds.get(taskOf(att));
    if (!targetTaskId) continue;
    const newId = crypto.randomUUID();
    const ext = /\.([a-z0-9]{1,8})$/i.exec(att.name)?.[1] ?? '';
    const newPath = `attachments/${targetTaskId}/${newId}${ext ? `.${ext}` : ''}`;
    out.push({
      ...att,
      task_id: targetTaskId,
      path: newPath,
      newId,
      newPath,
    });
  }
  return out;
}
