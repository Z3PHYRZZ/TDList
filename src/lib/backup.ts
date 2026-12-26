import {appRepo} from '../data/appRepo';
import {isTauriRuntime} from '../data/taskRepo';
import {getAttachmentUrl, putBrowserBlob} from './attachmentStore';
import {appDataDir} from '@tauri-apps/api/path';
import {mkdir, writeFile} from '@tauri-apps/plugin-fs';
import {loadSettings, applySettingsToDom, type AppSettings} from './settings';
import {b64ToBlob, bytesToB64, remapAttachments} from './backupInternal';
import type {Attachment, Task} from '../types';
const BACKUP_VERSION = 1;
export interface BackupFile {
  version: number;
  exported_at: string;
  settings: AppSettings;
  tasks: Task[];
  attachments: Array<Attachment & {data_b64?: string}>;
}
function b64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

/** Builds a full backup: settings, tasks, and attachment bytes. */
export async function buildBackup(): Promise<BackupFile> {
  const tasks = await appRepo.listTasks();
  const attachments = await appRepo.listAllAttachments();
  const withData: Array<Attachment & {data_b64?: string}> = [];
  for (const att of attachments) {
    try {
      const url = await getAttachmentUrl(att);
      const blob = await (await fetch(url)).blob();
      withData.push({...att, data_b64: bytesToB64(new Uint8Array(await blob.arrayBuffer()))});
    } catch {
      withData.push({...att}); // keep metadata even if bytes are missing
    }
  }
  return {
    version: BACKUP_VERSION,
    exported_at: new Date().toISOString(),
    settings: loadSettings(),
    tasks,
    attachments: withData,
  };
}

/** Triggers a download of the backup JSON in both Tauri and browser. */
export async function exportBackup(): Promise<void> {
  const backup = await buildBackup();
  const json = JSON.stringify(backup);
  const blob = new Blob([json], {type: 'application/json'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `tdlist-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export interface ImportSummary {
  tasksAdded: number;
  attachmentsAdded: number;
  settingsApplied: boolean;
}

/** Restores a backup file: settings, tasks, and attachment bytes. */
export async function importBackup(file: File): Promise<ImportSummary> {
  const text = await file.text();
  let parsed: BackupFile;
  try {
    parsed = JSON.parse(text) as BackupFile;
  } catch {
    throw new Error('Not a valid TDList backup file');
  }
  if (!parsed || parsed.version !== BACKUP_VERSION || !Array.isArray(parsed.tasks)) {
    throw new Error('Unsupported backup version');
  }
  const existing = new Map((await appRepo.listTasks()).map(t => [t.id, t]));
  const taskIds = new Map<string, string>();
  let tasksAdded = 0;
  for (const task of parsed.tasks) {
    const found = existing.get(task.id);
    if (found) { taskIds.set(task.id, found.id); continue; }
    const restored = await appRepo.restoreTask({
      title: task.title,
      notes: task.notes,
      priority: task.priority,
      due_at: task.due_at,
      remind_at: task.remind_at,
      tags: task.tags,
      recurrence: task.recurrence,
      completed: task.completed,
    });
    taskIds.set(task.id, restored.id);
    tasksAdded++;
  }
  let attachmentsAdded = 0;
  const remapped = remapAttachments(parsed.attachments ?? [], taskIds, a => a.task_id);
  for (const item of remapped) {
    if (!item.data_b64) continue;
    if (isTauriRuntime()) {
      const base = await appDataDir();
      await mkdir(`${base}/attachments/${item.task_id}`, {recursive: true});
      await writeFile(`${base}/${item.newPath}`, b64ToBytes(item.data_b64));
    } else {
      await putBrowserBlob(item.newId, b64ToBlob(item.data_b64, item.mime ?? 'application/octet-stream'));
    }
    try {
      await appRepo.addAttachment({
        id: item.newId,
        task_id: item.task_id,
        name: item.name,
        path: item.newPath,
        mime: item.mime,
        size: item.size,
      });
      attachmentsAdded++;
    } catch { /* skip duplicate attachment row */ }
  }
  if (parsed.settings) {
    const merged: AppSettings = {...loadSettings(), ...parsed.settings};
    localStorage.setItem('tdlist.settings.v1', JSON.stringify(merged));
    applySettingsToDom(merged);
  }
  return {tasksAdded, attachmentsAdded, settingsApplied: Boolean(parsed.settings)};
}
