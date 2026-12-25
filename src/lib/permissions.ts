import {ensureNotificationPermission} from './notifications';

const ONBOARDING_KEY = 'tdlist.permissions.onboarded.v1';

/**
 * Requests the runtime notification permission once on first use so reminders
 * and timer alarms work without a per-task prompt. File and microphone access
 * are granted through the webview file picker and MediaRecorder, which ask
 * only when the user first attaches a photo/video/file or records voice.
 */
export async function ensureFirstRunPermissions(): Promise<boolean> {
  if (permissionsOnboarded()) return false;
  localStorage.setItem(ONBOARDING_KEY, '1');
  return ensureNotificationPermission();
}

/** True when the first-run permission batch has already been requested. */
export function permissionsOnboarded(): boolean {
  return localStorage.getItem(ONBOARDING_KEY) === '1';
}
