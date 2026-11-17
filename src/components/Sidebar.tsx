import {List, CalendarDays, Timer, Paperclip, Sun, Moon} from './icons';

export type View = 'list' | 'calendar' | 'pomodoro' | 'attachments';

export function Sidebar({active, onChange, theme, onTheme}: {
  active: View;
  onChange: (v: View) => void;
  theme: 'light' | 'dark';
  onTheme: () => void;
}) {
  const items: {id: View; label: string; icon: typeof List}[] = [
    {id: 'list', label: 'Tasks', icon: List},
    {id: 'calendar', label: 'Calendar', icon: CalendarDays},
    {id: 'pomodoro', label: 'Focus', icon: Timer},
    {id: 'attachments', label: 'Files', icon: Paperclip},
  ];
  return (
    <nav className="td-sidebar" aria-label="Main">
      <div className="td-brand">TDList</div>
      {items.map(({id, label, icon: Icon}) => (
        <button key={id} className="td-nav-item" data-active={active === id || undefined}
          aria-current={active === id ? 'page' : undefined} onClick={() => onChange(id)}>
          <Icon size={17} /> <span>{label}</span>
        </button>
      ))}
      <button className="td-nav-item td-nav-item--bottom" onClick={onTheme}
        aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}>
        {theme === 'light' ? <Moon size={17} /> : <Sun size={17} />} <span>Theme</span>
      </button>
    </nav>
  );
}
