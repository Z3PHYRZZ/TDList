import {useState} from 'react';
import {useTimers, type TimersControls} from '../hooks/useTimers';
import {formatTimer, type TimerItem} from '../lib/timers';
import {Pause, Play, Plus, RotateCcw, TrashBin} from './icons';

const PRESET_MINUTES = [5, 10, 15, 25, 45, 60];
const R = 54;
const CIRC = 2 * Math.PI * R;

function TimerCard({item, index, controls}: {
  item: TimerItem;
  index: number;
  controls: TimersControls;
}) {
  const [minutesInput, setMinutesInput] = useState(String(Math.round(item.durationMs / 60000)));
  const progress = item.durationMs > 0 ? item.remainingMs / item.durationMs : 0;
  const applyCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const mins = Number(minutesInput);
    if (Number.isFinite(mins) && mins > 0) controls.adjustTimer(item.id, mins * 60000);
  };

  return (
    <section className="td-timer-card" aria-label={item.name || `Timer ${index + 1}`}>
      <div className="td-timer-card__head">
        <input
          className="td-timer-card__name"
          aria-label={`Name for timer ${index + 1}`}
          value={item.name}
          maxLength={40}
          onChange={e => controls.renameTimer(item.id, e.target.value)}
        />
        <button type="button" className="td-row__action" aria-label={`Remove ${item.name || `timer ${index + 1}`}`}
          onClick={() => controls.removeTimer(item.id)}>
          <TrashBin size={16} />
        </button>
      </div>
      <div className="td-pomo__ring">
        <svg viewBox="0 0 128 128" width="128" height="128" aria-hidden="true">
          <circle cx="64" cy="64" r={R} className="td-pomo__track" />
          <circle cx="64" cy="64" r={R} className="td-pomo__arc"
            strokeDasharray={CIRC} strokeDashoffset={CIRC * (1 - progress)} strokeLinecap="round" />
        </svg>
        <div className="td-pomo__time" role="timer" aria-label={`${item.name} remaining`}>{formatTimer(item.remainingMs)}</div>
      </div>
      <div className="td-pomo__controls">
        <button type="button" className="td-primary" onClick={() => controls.toggleTimer(item.id)}
          aria-label={`${item.running ? 'Pause' : 'Start'} ${item.name}`}>
          {item.running ? <Pause size={16} /> : <Play size={16} />} {item.running ? 'Pause' : 'Start'}
        </button>
        <button type="button" className="td-chip" onClick={() => controls.resetTimer(item.id)} aria-label="Reset timer">
          <RotateCcw size={15} /> Reset
        </button>
      </div>
      <div className="td-timer-adjust">
        <span className="td-timer-adjust__label">Adjust timer</span>
        <div className="td-timer-presets">
          {PRESET_MINUTES.map(m => (
            <button key={m} type="button" className="td-chip" data-active={item.durationMs === m * 60000 || undefined}
              aria-label={`Set ${item.name} to ${m} minutes`}
              onClick={() => { controls.adjustTimer(item.id, m * 60000); setMinutesInput(String(m)); }}>{m}m</button>
          ))}
        </div>
        <form className="td-timer-custom" onSubmit={applyCustom}>
          <label className="td-select">
            <input type="number" min={1} max={1440} aria-label={`Custom minutes for ${item.name}`}
              value={minutesInput} onChange={e => setMinutesInput(e.target.value)} required />
          </label>
          <button type="submit" className="td-chip">Set</button>
          <span className="td-timer-adjust__unit">min</span>
        </form>
      </div>
    </section>
  );
}

export function TimersPanel({onTimerFinished}: {onTimerFinished: (label: string) => void}) {
  const controls = useTimers(onTimerFinished);
  return (
    <div className="td-timers">
      <div className="td-timers__bar">
        <span className="td-muted">{controls.timers.length} {controls.timers.length === 1 ? 'timer' : 'timers'} · run as many at once as you need</span>
        <button type="button" className="td-primary" aria-label="Add timer" onClick={() => controls.addTimer()}>
          <Plus size={16} /> Add timer
        </button>
      </div>
      {controls.timers.length === 0 ? (
        <div className="td-empty">
          <strong>No timers running</strong>
          <span>Add a timer to start focusing.</span>
          <button type="button" className="td-primary" onClick={() => controls.addTimer()}><Plus size={16} /> Add timer</button>
        </div>
      ) : (
        <div className="td-timers__grid">
          {controls.timers.map((item, i) => (
            <TimerCard key={item.id} item={item} index={i} controls={controls} />
          ))}
        </div>
      )}
    </div>
  );
}
