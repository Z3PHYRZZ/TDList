import {List, CalendarDays, Timer, Paperclip, Settings} from './icons';
import type {View} from '../types';

const NAV: {id: View; label: string; icon: typeof List}[] = [
  {id: 'list', label: 'Tasks', icon: List},
  {id: 'calendar', label: 'Calendar', icon: CalendarDays},
  {id: 'pomodoro', label: 'Focus', icon: Timer},
  {id: 'attachments', label: 'Files', icon: Paperclip},
];

export function Sidebar({active, onChange, onSettings}: {
  active: View;
  onChange: (v: View) => void;
  onSettings: () => void;
}) {
  return (
    <nav className="td-sidebar" aria-label="Main">
      <div className="td-brand">TDList</div>
      {NAV.map(({id, label, icon: Icon}) => (
        <button key={id} type="button" className="td-nav-item" data-active={active === id || undefined}
          aria-current={active === id ? 'page' : undefined} onClick={() => onChange(id)}>
          <Icon size={17} /> <span>{label}</span>
        </button>
      ))}
      <button type="button" className="td-nav-item td-nav-item--bottom" onClick={onSettings} aria-label="Settings">
        <Settings size={17} /> <span>Settings</span>
      </button>
    </nav>
  );
}

const MOBILE_NAV = NAV.filter(item => item.id !== 'calendar');

export function MobileNav({active, onChange}: {active: View; onChange: (v: View) => void}) {
  const activeId = active === 'calendar' ? 'list' : active;
  return (
    <nav className="td-mobile-nav" aria-label="Mobile">
      {MOBILE_NAV.map(({id, label, icon: Icon}) => (
        <button key={id} type="button" className="td-mobile-nav__item"
          data-active={activeId === id || undefined}
          aria-current={activeId === id ? 'page' : undefined}
          onClick={() => onChange(id)}>
          <Icon size={20} />
          <span>{label}</span>
        </button>
      ))}
    </nav>
  );
}
