import {
  Importance, Schedule, cancel, createChannel, isPermissionGranted, onAction, requestPermission, sendNotification,
} from '@tauri-apps/plugin-notification';
import type {Task} from '../types';
import {isTauriRuntime} from '../data/taskRepo';
import {loadSettings} from './settings';
import {playNotificationSound} from './sounds';

export interface InAppAlert {
  id: string;
  taskId?: string;
  title: string;
  body: string;
  createdAt: number;
}

type ClickCallback = (taskId: string) => void;
let clickCallback: ClickCallback | null = null;
const inAppListeners = new Set<(alert: InAppAlert) => void>();
let channelReady = false;

function emitInApp(alert: InAppAlert): void {
  for (const listener of inAppListeners) listener(alert);
}

export function subscribeInAppAlerts(cb: (alert: InAppAlert) => void): () => void {
  inAppListeners.add(cb);
  return () => { inAppListeners.delete(cb); };
}

export function numericNotifId(taskId: string): number {
  let h = 2166136261;
  for (let i = 0; i < taskId.length; i++) {
    h ^= taskId.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) % 2000000000 + 1;
}

export async function ensureNotificationPermission(): Promise<boolean> {
  try {
    if (isTauriRuntime()) {
      let granted = await isPermissionGranted();
      if (!granted) {
        const perm = await requestPermission();
        granted = perm === 'granted';
      }
      if (granted && !channelReady) {
        channelReady = true;
        try {
          await createChannel({id: 'reminders', name: 'Task reminders', description: 'Task due reminders', importance: Importance.High});
        } catch { /* channel creation unsupported on desktop */ }
      }
      return granted;
    }
    if (typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'granted') return true;
      const p = await Notification.requestPermission();
      return p === 'granted';
    }
  } catch { /* permission API unavailable */ }
  return false;
}

export async function notificationPermissionState(): Promise<string> {
  try {
    if (isTauriRuntime()) return (await isPermissionGranted()) ? 'granted' : 'default';
    if ('Notification' in window) return Notification.permission;
  } catch { /* ignore */ }
  return 'unsupported';
}

/** Listen for OS notification taps so the user is asked to complete or keep the task. */
export function initNotificationClickRouting(onTaskClick: (taskId: string) => void): () => void {
  clickCallback = onTaskClick;
  let disposed = false;
  let unregister: (() => void) | null = null;
  if (isTauriRuntime()) {
    onAction(event => {
      const taskId = event.notification?.extra?.['taskId'];
      if (typeof taskId === 'string') clickCallback?.(taskId);
    }).then(listener => {
      if (disposed) void listener.unregister();
      else unregister = () => { void listener.unregister(); };
    }).catch(() => {});
  }
  return () => {
    disposed = true;
    unregister?.();
    if (clickCallback === onTaskClick) clickCallback = null;
  };
}

function triggerClickCallback(taskId: string): void {
  clickCallback?.(taskId);
}

export function cancelScheduledReminder(taskId: string): void {
  if (!isTauriRuntime()) return;
  cancel([numericNotifId(taskId)]).catch(() => {});
}

/** Schedule future reminder on device (for when app is backgrounded) and cancel stale schedules. */
export async function syncScheduledReminder(task: Task): Promise<void> {
  if (!isTauriRuntime() || !task.remind_at) {
    cancelScheduledReminder(task.id);
    return;
  }
  try {
    if (!loadSettings().notificationsEnabled || task.completed) {
      cancelScheduledReminder(task.id);
      return;
    }
    const granted = await ensureNotificationPermission();
    if (!granted) return;
    cancel([numericNotifId(task.id)]).catch(() => {});
    if (task.remind_at > Date.now() + 5000) {
      await sendNotification({
        id: numericNotifId(task.id),
        title: `Reminder: ${task.title}`,
        body: task.notes || 'Tap to mark complete or keep open',
        channelId: 'reminders',
        extra: {taskId: task.id},
        schedule: Schedule.at(new Date(task.remind_at), false, true),
      });
    }
  } catch { /* exact alarm scheduling denied — foreground poller still fires */ }
}

/** Fire a reminder right now (in-app card always, OS notification when permitted). */
export function fireTaskReminder(task: Task): void {
  const settings = loadSettings();
  emitInApp({
    id: `rem-${task.id}-${Date.now()}`,
    taskId: task.id,
    title: task.title,
    body: task.notes || 'Task reminder',
    createdAt: Date.now(),
  });
  if (!settings.notificationsEnabled) return;
  playNotificationSound();
  const body = task.notes ? `${task.notes.slice(0, 90)} · Tap to complete` : 'Tap to complete this task';
  if (isTauriRuntime()) {
    void ensureNotificationPermission().then(granted => {
      if (!granted) return;
      sendNotification({
        id: numericNotifId(task.id),
        title: `Reminder: ${task.title}`,
        body,
        channelId: 'reminders',
        extra: {taskId: task.id},
      });
    }).catch(() => {});
    return;
  }
  if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
    try {
      const n = new Notification(`Reminder: ${task.title}`, {body, tag: task.id});
      n.onclick = () => {
        window.focus();
        triggerClickCallback(task.id);
        n.close();
      };
    } catch { /* constructor blocked */ }
  }
}

export function notifyTimerFinished(label: string): void {
  emitInApp({id: `timer-${Date.now()}`, title: `Timer finished: ${label}`, body: 'Time is up.', createdAt: Date.now()});
  if (!loadSettings().notificationsEnabled) return;
  if (isTauriRuntime()) {
    void ensureNotificationPermission().then(granted => {
      if (granted) sendNotification({title: 'Timer finished', body: `${label} is done.`, channelId: 'reminders'});
    }).catch(() => {});
  } else if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
    try { new Notification('Timer finished', {body: `${label} is done.`}); } catch { /* ignore */ }
  }
}
