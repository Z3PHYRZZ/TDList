import {useEffect, useRef, useState} from 'react';
import {useThemeMode} from '../App';
import {animateShellIntro, animateViewChange} from '../motion/animeAnimations';
import {appRepo} from '../data/appRepo';
import {saveAttachmentFile} from '../lib/attachmentStore';
import {ensureNotificationPermission, fireTaskReminder, initNotificationClickRouting, notifyTimerFinished, subscribeInAppAlerts, type InAppAlert} from '../lib/notifications';
import {playAlarmSound} from '../lib/sounds';
import {useTasks} from '../hooks/useTasks';
import {applyFilters, useFilters} from '../hooks/useFilters';
import {MobileNav, Sidebar} from '../components/Sidebar';
import {FilterBar} from '../components/FilterBar';
import {TaskEditor} from '../components/TaskEditor';
import {AnimatedTaskList} from '../components/AnimatedTaskList';
import {Dialog} from '@animate-ui/react/primitives/radix-ui/dialog';
import {CalendarView} from './CalendarView';
import {TimersPanel} from '../components/TimersPanel';
import {FilesView} from '../components/FilesView';
import {SettingsModal} from '../components/SettingsModal';
import {TaskCompletePrompt} from '../components/TaskCompletePrompt';
import type {PendingFile} from '../components/AttachmentPicker';
import {EmptyState} from '../components/EmptyState';
import {ensureFirstRunPermissions} from '../lib/permissions';
import {Plus, Settings, X} from '../components/icons';
import type {CreateTaskInput, Task, UpdateTaskInput, View} from '../types';

const REMINDED_KEY = 'tdlist.reminded.v1';

function readReminded(): Record<string, number> {
  try { return JSON.parse(localStorage.getItem(REMINDED_KEY) ?? '{}') as Record<string, number>; } catch { return {}; }
}

export function ListView() {
  const {tasks, loading, error, reload, create, update, remove, toggle} = useTasks(appRepo);
  const filters = useFilters();
  const [view, setView] = useState<View>('list');
  const {mode: theme, setMode: setTheme} = useThemeMode();
  const [editing, setEditing] = useState<Task | null>(null);
  const [defaultDueAt, setDefaultDueAt] = useState<number | undefined>(undefined);
  const [editorSeq, setEditorSeq] = useState(0);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [showEditor, setShowEditor] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [promptTaskId, setPromptTaskId] = useState<string | null>(null);
  const [alerts, setAlerts] = useState<InAppAlert[]>([]);
  const [refreshToken, setRefreshToken] = useState(0);
  const appRef = useRef<HTMLDivElement>(null);
  const viewBodyRef = useRef<HTMLDivElement>(null);
  const prevViewRef = useRef(view);
  const tasksRef = useRef(tasks);
  tasksRef.current = tasks;

  useEffect(() => {
    const el = appRef.current;
    if (!el) return;
    return animateShellIntro(el);
  }, []);

  useEffect(() => {
    if (prevViewRef.current === view) return;
    prevViewRef.current = view;
    const el = viewBodyRef.current;
    if (!el) return;
    return animateViewChange(el);
  }, [view]);

  // OS notification tap -> open completion prompt for that task.
  useEffect(() => initNotificationClickRouting(taskId => setPromptTaskId(taskId)), []);
  // Request notification permission once on first launch so reminders work without a per-task prompt.
  useEffect(() => { void ensureFirstRunPermissions(); }, []);

  // In-app reminder cards emitted by notification service.
  useEffect(() => subscribeInAppAlerts(alert => {
    setAlerts(prev => [...prev.slice(-3), alert]);
  }), []);

  // Foreground reminder poller: catches due reminders while the app is open, once per remind_at.
  useEffect(() => {
    const check = () => {
      const now = Date.now();
      const fired = readReminded();
      for (const t of tasksRef.current) {
        const ra = t.remind_at ?? null;
        if (ra === null || t.completed || ra > now || fired[t.id] === ra) continue;
        fired[t.id] = ra;
        try { localStorage.setItem(REMINDED_KEY, JSON.stringify(fired)); } catch { /* ignore */ }
        fireTaskReminder(t);
      }
    };
    const timer = window.setInterval(check, 8000);
    const onVis = () => { if (!document.hidden) check(); };
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('focus', onVis);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('focus', onVis);
    };
  }, []);

  useEffect(() => {
    if (!showEditor) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        setShowEditor(false);
      }
    };
    document.addEventListener('keydown', onKeyDown, true);
    return () => document.removeEventListener('keydown', onKeyDown, true);
  }, [showEditor]);

  const visible = applyFilters(tasks, filters.filters);
  const promptTask = promptTaskId ? tasks.find(t => t.id === promptTaskId) ?? null : null;

  const openNew = (dueAt?: number) => {
    setEditing(null);
    setDefaultDueAt(dueAt);
    setEditorSeq(s => s + 1);
    setShowEditor(true);
  };
  const openEdit = (t: Task) => { setEditing(t); setDefaultDueAt(undefined); setEditorSeq(s => s + 1); setShowEditor(true); };

  const save = async (input: CreateTaskInput | UpdateTaskInput, pendingFiles: PendingFile[]): Promise<boolean> => {
    let savedTask: Task | null = null;
    if (editing) {
      const {id: _id, ...patch} = input as UpdateTaskInput;
      savedTask = await update(editing.id, patch);
    } else {
      savedTask = await create(input as CreateTaskInput);
    }
    if (!savedTask) return false;
    try {
      for (const pf of pendingFiles) await saveAttachmentFile(savedTask.id, pf.file);
    } catch (e) {
      setSaveError(`Task saved, but an attachment failed: ${e instanceof Error ? e.message : String(e)}`);
    }
    if (savedTask.remind_at && !savedTask.completed) {
      void ensureNotificationPermission();
    }
    setRefreshToken(t => t + 1);
    await reload();
    setShowEditor(false);
    setEditing(null);
    return true;
  };

  const handleTimerFinished = (label: string) => {
    playAlarmSound();
    notifyTimerFinished(label);
  };

  return (
    <div ref={appRef} className="td-app">
      <Sidebar active={view} onChange={setView} onSettings={() => setShowSettings(true)} />
      <main className="td-main">
        <header className="td-topbar">
          <div className="td-topbar__leading">
            <div>
              <h1>{view === 'list' ? 'Tasks' : view === 'calendar' ? 'Calendar' : view === 'pomodoro' ? 'Focus' : 'Files'}</h1>
              <span className="td-count">{tasks.filter(t => !t.completed).length} open</span>
            </div>
          </div>
          <div className="td-topbar__actions">
            <button type="button" className="td-settings-btn" aria-label="Settings" onClick={() => setShowSettings(true)}>
              <Settings size={18} />
            </button>
            <button className="td-primary" onClick={() => openNew()}><Plus size={16} /> New task</button>
          </div>
        </header>
        {view === 'list' && (
          <FilterBar filters={filters.filters} onChange={patch =>
            Object.entries(patch).forEach(([k, v]) => {
              const setters: Record<string, (v: never) => void> = {
                query: filters.setQuery as never, status: filters.setStatus as never,
                priority: filters.setPriority as never, sort: filters.setSort as never,
              };
              setters[k]?.(v as never);
            })} />
        )}
        <div ref={viewBodyRef} className="td-view-body">
          {(error || saveError) && <div className="td-error" role="alert">{saveError ?? error}</div>}
          {(view === 'list' || view === 'calendar') && (
            <div className="td-tabs" role="group" aria-label="Task view">
              <button type="button" className="td-chip" data-active={view === 'list' || undefined}
                aria-pressed={view === 'list'} onClick={() => setView('list')}>List</button>
              <button type="button" className="td-chip" data-active={view === 'calendar' || undefined}
                aria-pressed={view === 'calendar'} onClick={() => setView('calendar')}>Calendar</button>
            </div>
          )}
          {view === 'pomodoro' && <TimersPanel onTimerFinished={handleTimerFinished} />}
          {view === 'attachments' && <FilesView tasks={tasks} onEditTask={openEdit} refreshToken={refreshToken} />}
          {view === 'calendar' && (
            <CalendarView tasks={tasks} onReschedule={(id, dueAt) => void update(id, {due_at: dueAt})}
              onToggle={toggle} onEdit={openEdit} onAddForDay={dueAt => openNew(dueAt)} />
          )}
          {view === 'list' && (
            loading ? <div className="td-loading">Loading…</div>
              : visible.length === 0 ? <EmptyState onCreate={() => openNew()} />
              : <AnimatedTaskList tasks={visible} onToggle={toggle} onEdit={openEdit} onDelete={remove} />
          )}
        </div>
      </main>
      <MobileNav active={view} onChange={setView} />

      {alerts.length > 0 && (
        <div className="td-alerts" role="region" aria-label="Notifications">
          {alerts.map(a => (
            <div key={a.id} className="td-alert">
              {a.taskId ? (
                <button type="button" className="td-alert__open" onClick={() => {
                  setPromptTaskId(a.taskId!);
                  setAlerts(prev => prev.filter(x => x.id !== a.id));
                }}>
                  <strong>{a.title}</strong>
                  <span>{a.body} · Tap to review</span>
                </button>
              ) : (
                <div className="td-alert__info"><strong>{a.title}</strong><span>{a.body}</span></div>
              )}
              <button type="button" className="td-row__action" aria-label="Dismiss notification"
                onClick={() => setAlerts(prev => prev.filter(x => x.id !== a.id))}>
                <X size={14} />
              </button>
            </div>
          ))}
        </div>
      )}

      <Dialog.Root open={showEditor} onOpenChange={setShowEditor}>
        <Dialog.Portal>
          <Dialog.Overlay className="td-overlay" />
          <Dialog.Content className="td-dialog" aria-label={editing ? 'Edit task' : 'New task'}>
            <TaskEditor key={editing?.id ?? `new-${editorSeq}`}
              initial={editing ?? undefined} defaultDueAt={defaultDueAt}
              onSave={save} onCancel={() => setShowEditor(false)} />
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      <SettingsModal open={showSettings} onOpenChange={setShowSettings} theme={theme}
        onThemeChange={setTheme} testTask={tasks.find(t => !t.completed)} onImported={() => {
          void reload();
          setRefreshToken(t => t + 1);
        }} />

      <TaskCompletePrompt task={promptTask} onClose={() => setPromptTaskId(null)}
        onComplete={async id => {
          await update(id, {completed: true});
          setRefreshToken(t => t + 1);
        }} />
    </div>
  );
}
