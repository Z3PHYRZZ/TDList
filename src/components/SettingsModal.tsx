import {useEffect, useState} from 'react';
import {Dialog} from '@animate-ui/react/primitives/radix-ui/dialog';
import type {Task} from '../types';
import {
  FONTS, fontStackFor, loadSettings, saveSettings, type AppSettings, type ThemeMode,
} from '../lib/settings';
import {ALARM_SOUNDS, NOTIFICATION_SOUNDS, playSound} from '../lib/sounds';
import {ensureNotificationPermission, fireTaskReminder, notificationPermissionState} from '../lib/notifications';
import {Bell, Moon, Sun, Volume, X} from './icons';

export function SettingsModal({open, onOpenChange, theme, onThemeChange, testTask}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  theme: ThemeMode;
  onThemeChange: (mode: ThemeMode) => void;
  testTask?: Task;
}) {
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [permState, setPermState] = useState('checking');

  useEffect(() => {
    if (!open) return;
    setSettings(loadSettings());
    void notificationPermissionState().then(setPermState);
  }, [open]);

  const update = (patch: Partial<AppSettings>) => {
    const next = saveSettings(patch);
    setSettings(next);
    if (patch.theme && patch.theme !== theme) onThemeChange(patch.theme);
  };

  const enableNotifications = async () => {
    const granted = await ensureNotificationPermission();
    setPermState(granted ? 'granted' : 'denied');
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="td-overlay" />
        <Dialog.Content className="td-dialog" aria-label="Settings">
          <div className="td-panel td-settings" role="document">
            <div className="td-editor__head">
              <strong>Settings</strong>
              <button type="button" className="td-row__action" aria-label="Close settings" onClick={() => onOpenChange(false)}>
                <X size={16} />
              </button>
            </div>

            <section className="td-settings__section" aria-label="Appearance">
              <h3>Theme</h3>
              <div className="td-segmented">
                <button type="button" className="td-chip" data-active={theme === 'light' || undefined}
                  aria-pressed={theme === 'light'} onClick={() => update({theme: 'light'})}>
                  <Sun size={15} /> Light
                </button>
                <button type="button" className="td-chip" data-active={theme === 'dark' || undefined}
                  aria-pressed={theme === 'dark'} onClick={() => update({theme: 'dark'})}>
                  <Moon size={15} /> Dark
                </button>
              </div>
            </section>

            <section className="td-settings__section" aria-label="Font selection">
              <h3>Font</h3>
              <p className="td-font-preview" style={{fontFamily: fontStackFor(settings.fontId)}}>
                Buy milk and finish report - 0123
              </p>
              <div className="td-font-grid">
                {FONTS.map(f => (
                  <button key={f.id} type="button" className="td-font-btn"
                    data-active={settings.fontId === f.id || undefined}
                    style={{fontFamily: f.stack}}
                    aria-pressed={settings.fontId === f.id}
                    onClick={() => update({fontId: f.id})}>
                    {f.label}
                  </button>
                ))}
              </div>
            </section>

            <section className="td-settings__section" aria-label="Sounds">
              <h3>Sounds</h3>
              <div className="td-sound-row">
                <label className="td-select">
                  <span className="td-editor__label">Alarm sound (timers)</span>
                  <select aria-label="Alarm sound" value={settings.alarmSound}
                    onChange={e => update({alarmSound: e.target.value})}>
                    {ALARM_SOUNDS.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
                  </select>
                </label>
                <button type="button" className="td-chip" aria-label="Preview alarm sound" onClick={() => playSound(settings.alarmSound)}>
                  <Volume size={14} /> Preview
                </button>
              </div>
              <div className="td-sound-row">
                <label className="td-select">
                  <span className="td-editor__label">Notifications sound (task reminders)</span>
                  <select aria-label="Notification sound" value={settings.notificationSound}
                    onChange={e => update({notificationSound: e.target.value})}>
                    {NOTIFICATION_SOUNDS.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
                  </select>
                </label>
                <button type="button" className="td-chip" aria-label="Preview notification sound" onClick={() => playSound(settings.notificationSound)}>
                  <Volume size={14} /> Preview
                </button>
              </div>
            </section>

            <section className="td-settings__section" aria-label="Notifications">
              <h3>Notifications</h3>
              <p className="td-muted">Status: {permState}{permState === 'granted' ? ' (enabled)' : ''}</p>
              <div className="td-settings__actions">
                <button type="button" className="td-chip" onClick={() => void enableNotifications()}>Enable notifications</button>
                <button type="button" className="td-chip" disabled={!testTask} onClick={() => testTask && fireTaskReminder(testTask)}>
                  <Bell size={14} /> Test task reminder
                </button>
              </div>
            </section>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
