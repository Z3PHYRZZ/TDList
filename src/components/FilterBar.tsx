import {Search, SlidersHorizontal} from './icons';
import type {Filters, SortMode, StatusFilter} from '../hooks/useFilters';
import type {Priority} from '../types';

export function FilterBar({filters, onChange}: {
  filters: Filters;
  onChange: (patch: Partial<Filters>) => void;
}) {
  return (
    <div className="td-filters">
      <label className="td-search">
        <Search size={16} />
        <input aria-label="Search tasks" placeholder="Search tasks" value={filters.query}
          onChange={e => onChange({query: e.target.value})} />
      </label>
      <div className="td-filters__group" role="group" aria-label="Status">
        {(['all', 'active', 'completed'] as StatusFilter[]).map(s => (
          <button key={s} className="td-chip" data-active={filters.status === s || undefined}
            onClick={() => onChange({status: s})}>{s[0].toUpperCase() + s.slice(1)}</button>
        ))}
      </div>
      <div className="td-filters__row">
        <label className="td-select td-select--sort">
          <span className="td-select__label">Sort</span>
          <SlidersHorizontal size={15} />
          <select aria-label="Sort by" value={filters.sort} onChange={e => onChange({sort: e.target.value as SortMode})}>
            <option value="created">Created</option><option value="due">Due date</option><option value="priority">Priority</option>
          </select>
        </label>
        <label className="td-select td-select--priority">
          <span className="td-select__label">Priority</span>
          <select aria-label="Filter priority" value={filters.priority ?? ''}
            onChange={e => onChange({priority: e.target.value === '' ? null : Number(e.target.value) as Priority})}>
            <option value="">Any priority</option><option value="0">None</option><option value="1">Low</option>
            <option value="2">Med</option><option value="3">High</option>
          </select>
        </label>
      </div>
    </div>
  );
}
