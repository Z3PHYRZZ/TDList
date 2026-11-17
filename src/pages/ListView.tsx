import {useState} from 'react';
import {taskRepo} from '../data/taskRepo';
import {useTasks} from '../hooks/useTasks';
import {applyFilters, useFilters} from '../hooks/useFilters';
import {Sidebar, type View} from '../components/Sidebar';
import {FilterBar} from '../components/FilterBar';
import {TaskList} from '../components/TaskList';
import {TaskEditor} from '../components/TaskEditor';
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
      <Sidebar active={view} onChange={setView} theme={theme} onTheme={toggleTheme} />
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
        {loading ? <div className="td-loading">Loading…</div>
          : visible.length === 0 ? <EmptyState onCreate={openNew} />
          : <TaskList tasks={visible} onToggle={toggle} onEdit={openEdit} onDelete={remove} />}
        {view !== 'list' && <div className="td-placeholder">{view} view — coming in the extras phase</div>}
      </main>
      {showEditor && <div className="td-modal" role="dialog" aria-modal="true" aria-label={editing ? 'Edit task' : 'New task'}>
        <TaskEditor initial={editing ?? undefined} onSave={save} onCancel={() => setShowEditor(false)} />
      </div>}
    </div>
  );
}
