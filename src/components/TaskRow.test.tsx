import {describe, expect, it, vi} from 'vitest';
import {render, screen} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {TaskRow} from './TaskRow';
import type {Task} from '../types';

const base: Task = {
  id: 't1', title: 'Buy milk', notes: 'from the store', due_at: Date.UTC(2026, 0, 20, 9, 0),
  priority: 2, tags: ['home'], completed: false, completed_at: null, recurrence: null,
  created_at: 1, updated_at: 1, sort_order: 0,
};

describe('TaskRow', () => {
  it('renders title, due date, and priority marker', () => {
    render(<TaskRow task={base} onToggle={vi.fn()} onEdit={vi.fn()} onDelete={vi.fn()} />);
    expect(screen.getByText('Buy milk')).toBeInTheDocument();
    expect(screen.getByText(/Jan 20/)).toBeInTheDocument();
    expect(screen.getByText(/Med/)).toBeInTheDocument();
  });

  it('reflects completed state through the checkbox accessible name', () => {
    render(<TaskRow task={{...base, completed: true}} onToggle={vi.fn()} onEdit={vi.fn()} onDelete={vi.fn()} />);
    expect(screen.getByRole('checkbox', {name: /mark buy milk as incomplete/i})).toBeChecked();
  });

  it('calls onToggle with the task id when the checkbox is clicked', async () => {
    const onToggle = vi.fn();
    render(<TaskRow task={base} onToggle={onToggle} onEdit={vi.fn()} onDelete={vi.fn()} />);
    await userEvent.click(screen.getByRole('checkbox', {name: /mark buy milk as complete/i}));
    expect(onToggle).toHaveBeenCalledWith('t1');
  });
});
