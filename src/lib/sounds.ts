import {loadSettings} from './settings';

export interface SoundOption { id: string; label: string }

export const ALARM_SOUNDS: SoundOption[] = [
  {id: 'chime', label: 'Bright Chime'},
  {id: 'classic-bell', label: 'Classic Bell'},
  {id: 'digital', label: 'Digital Beep'},
  {id: 'marimba', label: 'Soft Marimba'},
  {id: 'buzzer', label: 'Strong Buzzer'},
  {id: 'none', label: 'Silent (no sound)'},
];

export const NOTIFICATION_SOUNDS: SoundOption[] = [
  {id: 'soft-ping', label: 'Soft Ping'},
  {id: 'glass-ding', label: 'Glass Ding'},
  {id: 'pop', label: 'Bubble Pop'},
  {id: 'tri-tone', label: 'Tri-tone'},
  {id: 'chime', label: 'Gentle Chime'},
  {id: 'none', label: 'Silent (no sound)'},
];

let ctx: AudioContext | null = null;

function audioCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor = window.AudioContext ?? (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
  if (!Ctor) return null;
  if (!ctx) ctx = new Ctor();
  if (ctx.state === 'suspended') void ctx.resume().catch(() => {});
  return ctx;
}

interface Note { freq: number; start: number; dur: number; type?: OscillatorType; gain?: number }

const RECIPES: Record<string, Note[]> = {
  chime: [
    {freq: 880, start: 0, dur: 0.35, gain: 0.25}, {freq: 1108.7, start: 0.18, dur: 0.35, gain: 0.25},
    {freq: 1318.5, start: 0.36, dur: 0.55, gain: 0.25},
  ],
  'classic-bell': [
    {freq: 1046.5, start: 0, dur: 0.5, gain: 0.3}, {freq: 2093, start: 0, dur: 0.25, type: 'triangle', gain: 0.12},
    {freq: 1046.5, start: 0.45, dur: 0.6, gain: 0.3}, {freq: 2093, start: 0.45, dur: 0.25, type: 'triangle', gain: 0.12},
  ],
  digital: [
    {freq: 1500, start: 0, dur: 0.12, type: 'square', gain: 0.1}, {freq: 1500, start: 0.2, dur: 0.12, type: 'square', gain: 0.1},
    {freq: 1800, start: 0.4, dur: 0.2, type: 'square', gain: 0.1},
  ],
  marimba: [
    {freq: 523.25, start: 0, dur: 0.28, type: 'triangle', gain: 0.3}, {freq: 659.25, start: 0.14, dur: 0.28, type: 'triangle', gain: 0.3},
    {freq: 783.99, start: 0.28, dur: 0.45, type: 'triangle', gain: 0.3},
  ],
  buzzer: [
    {freq: 330, start: 0, dur: 0.3, type: 'sawtooth', gain: 0.15}, {freq: 330, start: 0.38, dur: 0.3, type: 'sawtooth', gain: 0.15},
    {freq: 440, start: 0.76, dur: 0.45, type: 'sawtooth', gain: 0.15},
  ],
  'soft-ping': [{freq: 1174.66, start: 0, dur: 0.3, gain: 0.22}],
  'glass-ding': [{freq: 1567.98, start: 0, dur: 0.45, gain: 0.2}, {freq: 3135.96, start: 0, dur: 0.18, gain: 0.06}],
  pop: [{freq: 420, start: 0, dur: 0.08, type: 'sine', gain: 0.3}, {freq: 840, start: 0.05, dur: 0.1, type: 'sine', gain: 0.2}],
  'tri-tone': [{freq: 587.33, start: 0, dur: 0.2, gain: 0.2}, {freq: 493.88, start: 0.16, dur: 0.2, gain: 0.2}, {freq: 440, start: 0.32, dur: 0.3, gain: 0.2}],
};

export function playSound(soundId: string): void {
  if (!soundId || soundId === 'none') return;
  const notes = RECIPES[soundId] ?? RECIPES.chime;
  try {
    const audio = audioCtx();
    if (!audio) return;
    const base = audio.currentTime + 0.02;
    for (const n of notes) {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = n.type ?? 'sine';
      osc.frequency.setValueAtTime(n.freq, base + n.start);
      gain.gain.setValueAtTime(0.0001, base + n.start);
      gain.gain.exponentialRampToValueAtTime(n.gain ?? 0.2, base + n.start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, base + n.start + n.dur);
      osc.connect(gain);
      gain.connect(audio.destination);
      osc.start(base + n.start);
      osc.stop(base + n.start + n.dur + 0.02);
    }
  } catch { /* audio unavailable */ }
}

export function playAlarmSound(): void { playSound(loadSettings().alarmSound); }
export function playNotificationSound(): void { playSound(loadSettings().notificationSound); }
