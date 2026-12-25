export type ThemeMode = 'light' | 'dark';

export interface AppSettings {
  theme: ThemeMode;
  fontId: string;
  alarmSound: string;
  notificationSound: string;
  notificationsEnabled: boolean;
}

export interface FontOption {
  id: string;
  label: string;
  stack: string;
  google?: string;
}

export const FONTS: FontOption[] = [
  {id: 'figtree', label: 'Figtree', stack: "'Figtree', sans-serif"},
  {id: 'inter', label: 'Inter', stack: "'Inter', 'Figtree', sans-serif", google: 'Inter:wght@400;500;600;700'},
  {id: 'roboto', label: 'Roboto', stack: "'Roboto', Arial, sans-serif", google: 'Roboto:wght@400;500;700'},
  {id: 'open-sans', label: 'Open Sans', stack: "'Open Sans', Arial, sans-serif", google: 'Open+Sans:wght@400;600;700'},
  {id: 'lato', label: 'Lato', stack: "'Lato', Verdana, sans-serif", google: 'Lato:wght@400;700'},
  {id: 'montserrat', label: 'Montserrat', stack: "'Montserrat', 'Trebuchet MS', sans-serif", google: 'Montserrat:wght@400;600;700'},
  {id: 'poppins', label: 'Poppins', stack: "'Poppins', 'Century Gothic', sans-serif", google: 'Poppins:wght@400;600'},
  {id: 'nunito', label: 'Nunito', stack: "'Nunito', 'Trebuchet MS', sans-serif", google: 'Nunito:wght@400;600;700'},
  {id: 'raleway', label: 'Raleway', stack: "'Raleway', Arial, sans-serif", google: 'Raleway:wght@400;600'},
  {id: 'work-sans', label: 'Work Sans', stack: "'Work Sans', Arial, sans-serif", google: 'Work+Sans:wght@400;600'},
  {id: 'dm-sans', label: 'DM Sans', stack: "'DM Sans', Arial, sans-serif", google: 'DM+Sans:wght@400;500;700'},
  {id: 'jakarta', label: 'Plus Jakarta Sans', stack: "'Plus Jakarta Sans', Arial, sans-serif", google: 'Plus+Jakarta+Sans:wght@400;600'},
  {id: 'manrope', label: 'Manrope', stack: "'Manrope', Verdana, sans-serif", google: 'Manrope:wght@400;600'},
  {id: 'rubik', label: 'Rubik', stack: "'Rubik', Arial, sans-serif", google: 'Rubik:wght@400;500'},
  {id: 'ubuntu', label: 'Ubuntu', stack: "'Ubuntu', Tahoma, sans-serif", google: 'Ubuntu:wght@400;500'},
  {id: 'playfair', label: 'Playfair Display', stack: "'Playfair Display', Georgia, serif", google: 'Playfair+Display:wght@400;600'},
  {id: 'merriweather', label: 'Merriweather', stack: "'Merriweather', Georgia, serif", google: 'Merriweather:wght@400;700'},
  {id: 'lora', label: 'Lora', stack: "'Lora', 'Times New Roman', serif", google: 'Lora:wght@400;500'},
  {id: 'georgia', label: 'Georgia', stack: "Georgia, 'Times New Roman', serif"},
  {id: 'jetbrains', label: 'JetBrains Mono', stack: "'JetBrains Mono', Consolas, monospace", google: 'JetBrains+Mono:wght@400;500'},
];

const KEY = 'tdlist.settings.v1';

const DEFAULTS: AppSettings = {
  theme: 'dark',
  fontId: 'figtree',
  alarmSound: 'chime',
  notificationSound: 'soft-ping',
  notificationsEnabled: true,
};

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return {...DEFAULTS};
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {...DEFAULTS, ...parsed};
  } catch {
    return {...DEFAULTS};
  }
}

export function saveSettings(patch: Partial<AppSettings>): AppSettings {
  const next = {...loadSettings(), ...patch};
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* ignore */ }
  applySettingsToDom(next);
  window.dispatchEvent(new CustomEvent('tdlist:settings', {detail: next}));
  return next;
}

function ensureFontStylesheet(font: FontOption): void {
  if (!font.google || typeof document === 'undefined') return;
  const linkId = `tdlist-font-${font.id}`;
  if (document.getElementById(linkId)) return;
  const link = document.createElement('link');
  link.id = linkId;
  link.rel = 'stylesheet';
  link.href = `https://fonts.googleapis.com/css2?family=${font.google}&display=swap`;
  document.head.appendChild(link);
}

export function fontStackFor(fontId: string): string {
  return (FONTS.find(f => f.id === fontId) ?? FONTS[0]).stack;
}

export function applySettingsToDom(settings: AppSettings): void {
  if (typeof document === 'undefined') return;
  const stack = fontStackFor(settings.fontId);
  const font = FONTS.find(f => f.id === settings.fontId) ?? FONTS[0];
  ensureFontStylesheet(font);
  document.documentElement.style.setProperty('--font-family-sans', stack);
  document.documentElement.style.setProperty('--app-font', stack);
  document.body.style.fontFamily = stack;
  document.documentElement.dataset.theme = settings.theme;
}
