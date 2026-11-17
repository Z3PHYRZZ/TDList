import {AnimatePresence, motion} from 'motion/react';
import {List, CalendarDays, Timer, Paperclip, Sun, Moon, Menu} from './icons';
import {useReducedMotion} from '../motion/useReducedMotion';
import {softSpring} from '../motion/variants';

export type View = 'list' | 'calendar' | 'pomodoro' | 'attachments';

const NAV: {id: View; label: string; icon: typeof List}[] = [
  {id: 'list', label: 'Tasks', icon: List},
  {id: 'calendar', label: 'Calendar', icon: CalendarDays},
  {id: 'pomodoro', label: 'Focus', icon: Timer},
  {id: 'attachments', label: 'Files', icon: Paperclip},
];

function NavItems({active, onChange, theme, onTheme}: {
  active: View;
  onChange: (v: View) => void;
  theme: 'light' | 'dark';
  onTheme: () => void;
}) {
  return <>
    {NAV.map(({id, label, icon: Icon}) => (
      <button key={id} className="td-nav-item" data-active={active === id || undefined}
        aria-current={active === id ? 'page' : undefined} onClick={() => onChange(id)}>
        <Icon size={17} /> <span>{label}</span>
      </button>
    ))}
    <button className="td-nav-item td-nav-item--bottom" onClick={onTheme}
      aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}>
      {theme === 'light' ? <Moon size={17} /> : <Sun size={17} />} <span>Theme</span>
    </button>
  </>;
}

export function Sidebar({active, onChange, theme, onTheme, mobileOpen, onMobileToggle}: {
  active: View;
  onChange: (v: View) => void;
  theme: 'light' | 'dark';
  onTheme: () => void;
  mobileOpen?: boolean;
  onMobileToggle?: () => void;
}) {
  const reduced = useReducedMotion();

  return <>
    {/* Desktop rail — animated width, active-item highlight slides */}
    <motion.nav className="td-sidebar" aria-label="Main" layout={!reduced}
      transition={{layout: softSpring}}>
      <div className="td-brand">TDList</div>
      <NavItems active={active} onChange={onChange} theme={theme} onTheme={onTheme} />
      <button className="td-mobile-toggle" aria-label="Open menu" onClick={onMobileToggle}><Menu size={18} /></button>
    </motion.nav>

    {/* Mobile drawer — slides in from the left, scrim fades */}
    <AnimatePresence>
      {mobileOpen && <>
        <motion.div className="td-drawer-scrim" key="scrim"
          initial={reduced ? false : {opacity: 0}} animate={{opacity: 1}} exit={{opacity: 0}}
          onClick={onMobileToggle} />
        <motion.nav className="td-drawer" key="drawer" aria-label="Mobile menu"
          initial={reduced ? false : {x: '-100%'}} animate={{x: 0}} exit={{x: '-100%'}}
          transition={softSpring}>
          <div className="td-brand">TDList</div>
          <NavItems active={active} onChange={v => { onChange(v); onMobileToggle?.(); }} theme={theme} onTheme={onTheme} />
        </motion.nav>
      </>}
    </AnimatePresence>
  </>;
}
