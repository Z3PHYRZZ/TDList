import {useState} from 'react';
import {taskRepo} from '../data/taskRepo';
import {useTasks} from '../hooks/useTasks';
import {applyFilters, useFilters} from '../hooks/useFilters';
import {Sidebar, type View} from '../components/Sidebar';
import {FilterBar} from '../components/FilterBar';
import {TaskList} from '../components/TaskList';
import {TaskEditor} from '../components/TaskEditor';
import {AnimatedTaskList} from '../components/AnimatedTaskList';
import {Dialog} from '@animate-ui/react/primitives/radix-ui/dialog';
import {Fade} from '@animate-ui/react/primitives/effects/fade';
import {Tabs, TabsList, TabsTrigger, TabsContents, TabsContent} from '@animate-ui/react/primitives/tabs';
import {CalendarView} from './CalendarView';
import {PomodoroTimer} from '../components/PomodoroTimer';
import {AttachmentList} from '../components/AttachmentList';
import {EmptyState} from '../components/EmptyState';
import {Plus} from '../components/icons';
import type {CreateTaskInput, Task, UpdateTaskInput} from '../types';

export function ListView() {
  const {tasks, loading, error, create, update, remove, toggle} = useTasks(taskRepo);
  const filters = useFilters();
  const [view, setView] = useState<View>('list');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [editing, setEditing] = useState<Task | null>(null);
  const [showEditor, setShowEditor] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const visible = applyFilters(tasks, filters.filters);

  const toggleTheme = () => {
    const next = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    document.documentElement.dataset.theme = next;
  };

  const openNew = () => { setEditing(null); setShowEditor(true); };
  const openEdit = (t: Task) => { setEditing(t); setShowEditor(true); };
  const save = (input: CreateTaskInput | UpdateTaskInput) => {
    if (editing) {
      const {id: _id, ...patch} = input as UpdateTaskInput;
      void update(editing.id, patch);
    } else {
      void create(input as CreateTaskInput);
    }
    setShowEditor(false);
  };

  return (
    <div className="td-app">
      <Sidebar active={view} onChange={setView} theme={theme} onTheme={toggleTheme} mobileOpen={mobileOpen} onMobileToggle={() => setMobileOpen(v => !v)} />
      <main className="td-main">
        <header className="td-topbar">
          <div><h1>Tasks</h1><span className="td-count">{tasks.filter(t => !t.completed).length} open</span></div>
          <button className="td-primary" onClick={openNew}><Plus size={16} /> New task</button>
        </header>
        <FilterBar filters={filters.filters} onChange={patch =>
          Object.entries(patch).forEach(([k, v]) => {
            const setters: Record<string, (v: never) => void> = {
              query: filters.setQuery as never, status: filters.setStatus as never,
              priority: filters.setPriority as never, sort: filters.setSort as never,
            };
            setters[k]?.(v as never);
          })} />
        {error && <div className="td-error" role="alert">{error}</div>}
        {view === 'pomodoro' && (tasks[0]
          ? <PomodoroTimer task={tasks[0]} />
          : <EmptyState onCreate={openNew} />)}
        {view === 'attachments' && (tasks[0]
          ? <AttachmentList taskId={tasks[0].id} />
          : <EmptyState onCreate={openNew} />)}
        {view !== 'pomodoro' && view !== 'attachments' && <Tabs value={view === 'calendar' ? 'calendar' : 'list'}
          onValueChange={(v: string) => setView(v as View)}>
          <TabsList className="td-tabs">
            <TabsTrigger value="list" className="td-chip">List</TabsTrigger>
            <TabsTrigger value="calendar" className="td-chip">Calendar</TabsTrigger>
          </TabsList>
          <TabsContents>
            <TabsContent value="list">
              {loading ? <div className="td-loading">Loading…</div>
                : visible.length === 0 ? <EmptyState onCreate={openNew} />
                : <AnimatedTaskList tasks={visible} onToggle={toggle} onEdit={openEdit} onDelete={remove} />}
            </TabsContent>
            <TabsContent value="calendar">
              <CalendarView tasks={tasks} onReschedule={(id, dueAt) => void update(id, {due_at: dueAt})} />
            </TabsContent>
          </TabsContents>
        </Tabs>}
      </main>
      <Dialog.Root open={showEditor} onOpenChange={setShowEditor}>
        <Dialog.Portal>
          <Dialog.Overlay className="td-overlay" />
          <Dialog.Content className="td-dialog" aria-label={editing ? 'Edit task' : 'New task'}>
            <Fade>
              <TaskEditor initial={editing ?? undefined} onSave={save} onCancel={() => setShowEditor(false)} />
            </Fade>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
