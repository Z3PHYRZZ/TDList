import {describe, expect, it, vi} from 'vitest';
import {render, screen} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {TaskRow} from '../components/TaskRow';
import {FilterBar} from '../components/FilterBar';
import type {Task} from '../types';

const task: Task = {
  id: 't1', title: 'Buy milk', notes: '', due_at: Date.UTC(2026, 0, 20, 9), priority: 2, tags: [],
  completed: false, completed_at: null, recurrence: null, created_at: 1, updated_at: 1, sort_order: 0,
};

describe('keyboard and accessible names', () => {
  it('gives every TaskRow icon button an accessible name', () => {
    render(<TaskRow task={task} onToggle={vi.fn()} onEdit={vi.fn()} onDelete={vi.fn()} />);
    expect(screen.getByRole('button', {name: /edit buy milk/i})).toBeInTheDocument();
    expect(screen.getByRole('button', {name: /delete buy milk/i})).toBeInTheDocument();
    expect(screen.getByRole('checkbox', {name: /mark buy milk as complete/i})).toBeInTheDocument();
  });

  it('exposes priority and due date as text, not colour alone', () => {
    render(<TaskRow task={task} onToggle={vi.fn()} onEdit={vi.fn()} onDelete={vi.fn()} />);
    expect(screen.getByText('Med')).toBeInTheDocument();
    expect(screen.getByText(/Jan 20/)).toBeInTheDocument();
  });

  it('activates filter chips by keyboard', async () => {
    const onChange = vi.fn();
    render(<FilterBar filters={{query: '', status: 'all', priority: null, sort: 'created'}} onChange={onChange} />);
    const completed = screen.getByRole('button', {name: 'Completed'});
    completed.focus();
    await userEvent.keyboard('{Enter}');
    expect(onChange).toHaveBeenCalledWith({status: 'completed'});
  });
});
