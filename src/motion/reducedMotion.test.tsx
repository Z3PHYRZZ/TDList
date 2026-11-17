import {describe, expect, it, vi, beforeEach} from 'vitest';
import {render, screen, waitFor} from '@testing-library/react';
import {AnimatedTaskList} from '../components/AnimatedTaskList';
import type {Task} from '../types';

const task = (id: string): Task => ({
  id, title: `Task ${id}`, notes: '', due_at: null, priority: 0, tags: [],
  completed: false, completed_at: null, recurrence: null,
  created_at: 1, updated_at: 1, sort_order: 0,
});

describe('AnimatedTaskList reduced motion', () => {
  beforeEach(() => {
    vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({
      matches: true, // prefers-reduced-motion: reduce
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));
  });

  it('renders all rows immediately with no animation attributes', async () => {
    render(<AnimatedTaskList tasks={[task('a'), task('b')]} onToggle={vi.fn()} onEdit={vi.fn()} onDelete={vi.fn()} />);
    expect(screen.getByText('Task a')).toBeInTheDocument();
    expect(screen.getByText('Task b')).toBeInTheDocument();
    // Plain list: no motion wrapper injecting style/transform on the rows.
    expect(document.querySelector('.td-row')?.getAttribute('style')).toBeNull();
  });

  it('removing a task updates the list with no stuck exit ghost', async () => {
    const {rerender} = render(<AnimatedTaskList tasks={[task('a'), task('b')]} onToggle={vi.fn()} onEdit={vi.fn()} onDelete={vi.fn()} />);
    rerender(<AnimatedTaskList tasks={[task('b')]} onToggle={vi.fn()} onEdit={vi.fn()} onDelete={vi.fn()} />);
    await waitFor(() => expect(screen.queryByText('Task a')).not.toBeInTheDocument());
    expect(screen.getByText('Task b')).toBeInTheDocument();
  });
});
