import { useState } from 'react';
import { useTripActions, useTripState } from '../context/TripProvider.jsx';
import { mockConfig } from '../mocks/handlers.js';
import { CATEGORY_TAGS, CURRENCIES } from '../utils/helpers.js';
import { btn, btnPrimary, inputCls } from '../utils/styles.js';

export default function Toolbar({
  filters,
  onFiltersChange,
  currency,
  onCurrencyChange,
  theme,
  onToggleTheme,
  onQuickAdd,
  conflictHidden,
  onReopenConflict,
}) {
  const { canUndo, canRedo, pending } = useTripState();
  const { addDay, undo, redo, seedDemo, syncNow } = useTripActions();
  const [networkMode, setNetworkMode] = useState(mockConfig.mode);

  const toggleTag = (tag) =>
    onFiltersChange((f) => ({
      ...f,
      tags: f.tags.includes(tag) ? f.tags.filter((t) => t !== tag) : [...f.tags, tag],
    }));
  const hasFilters = filters.q.trim() !== '' || filters.tags.length > 0;

  return (
    <div className="space-y-3 border-b border-slate-300 bg-slate-100 px-4 py-3 text-sm dark:border-slate-700 dark:bg-slate-900">
      <div className="flex flex-wrap items-end gap-3">
        <div role="search" className="min-w-56 flex-1">
          <label className="block">
            <span className="mb-1 block font-medium">Search activities</span>
            <input
              type="search"
              value={filters.q}
              placeholder="Search by title or notes"
              onChange={(event) => onFiltersChange((f) => ({ ...f, q: event.target.value }))}
              className={inputCls}
            />
          </label>
        </div>
        <button type="button" className={btnPrimary} onClick={onQuickAdd}>
          Add activity (Ctrl/Cmd + N)
        </button>
        <button type="button" className={btn} onClick={() => addDay()}>
          Add day
        </button>
        <button type="button" className={btn} onClick={undo} disabled={!canUndo}>
          Undo
        </button>
        <button type="button" className={btn} onClick={redo} disabled={!canRedo}>
          Redo
        </button>
      </div>

      <fieldset>
        <legend className="mb-1 font-medium">Filter by category</legend>
        <div className="flex flex-wrap items-center gap-2">
          {CATEGORY_TAGS.map((tag) => {
            const active = filters.tags.includes(tag);
            return (
              <button
                key={tag}
                type="button"
                aria-pressed={active}
                onClick={() => toggleTag(tag)}
                className={`rounded-full border px-3 py-1 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700 dark:focus-visible:outline-indigo-300 ${
                  active
                    ? 'border-indigo-700 bg-indigo-700 text-white dark:border-indigo-600 dark:bg-indigo-600'
                    : 'border-slate-500 bg-white text-slate-900 hover:bg-slate-200 dark:border-slate-400 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700'
                }`}
              >
                {active ? `${tag} (on)` : tag}
              </button>
            );
          })}
          {hasFilters && (
            <button
              type="button"
              className={btn}
              onClick={() => onFiltersChange({ q: '', tags: [] })}
            >
              Clear filters
            </button>
          )}
        </div>
      </fieldset>

      <div className="flex flex-wrap items-end gap-3">
        <label className="block">
          <span className="mb-1 block font-medium">Display currency</span>
          <select
            value={currency}
            onChange={(e) => onCurrencyChange(e.target.value)}
            className={inputCls}
          >
            {Object.keys(CURRENCIES).map((code) => (
              <option key={code} value={code}>
                {code}
              </option>
            ))}
          </select>
        </label>
        <button type="button" className={btn} onClick={onToggleTheme}>
          {theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
        </button>
        <label className="block">
          <span className="mb-1 block font-medium">Simulated network</span>
          <select
            value={networkMode}
            onChange={(event) => {
              mockConfig.mode = event.target.value;
              setNetworkMode(event.target.value);
            }}
            className={inputCls}
          >
            <option value="ok">Normal</option>
            <option value="500">Fail with HTTP 500</option>
            <option value="409">Conflict (HTTP 409)</option>
          </select>
        </label>
        <button type="button" className={btn} onClick={seedDemo}>
          Load 500+ demo activities
        </button>
        <div className="flex items-center gap-2">
          <p>
            {pending.length === 0
              ? 'Sync: all changes saved'
              : `Sync: ${pending.length} change${pending.length === 1 ? '' : 's'} waiting`}
          </p>
          {pending.length > 0 && (
            <button type="button" className={btn} onClick={syncNow}>
              Sync now
            </button>
          )}
          {conflictHidden && (
            <button type="button" className={btnPrimary} onClick={onReopenConflict}>
              Resolve sync conflict
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
