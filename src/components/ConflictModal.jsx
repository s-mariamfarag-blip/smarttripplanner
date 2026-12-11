import { useId, useRef } from 'react';
import { useFocusTrap } from '../hooks/useFocusTrap.js';
import { btn, btnPrimary } from '../utils/styles.js';

const FIELDS = {
  activity: [
    ['title', 'Title'],
    ['cost', 'Estimated cost (L.E.)'],
    ['duration', 'Duration (minutes)'],
    ['dayId', 'Day assignment'],
    ['notes', 'Notes'],
    ['tags', 'Tags'],
  ],
  day: [['title', 'Title']],
  trip: [
    ['name', 'Trip name'],
    ['budget', 'Budget (L.E.)'],
  ],
};

function show(key, value, days) {
  if (value === undefined || value === null || value === '') return '(empty)';
  if (key === 'dayId') return days.find((d) => d.id === value)?.title ?? 'Unknown day';
  if (Array.isArray(value)) return value.length ? value.join(', ') : '(none)';
  return String(value);
}

export default function ConflictModal({ conflict, days, onResolve, onDefer }) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const descId = useId();
  useFocusTrap(dialogRef, onDefer);

  const fields = FIELDS[conflict.entityType] ?? [];
  const rows = fields.map(([key, label]) => ({
    key,
    label,
    mine: show(key, conflict.local[key], days),
    theirs: show(key, conflict.server[key], days),
    differs: JSON.stringify(conflict.local[key]) !== JSON.stringify(conflict.server[key]),
  }));

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-4">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
        tabIndex={-1}
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-lg bg-white p-5 text-slate-900 shadow-xl dark:bg-slate-900 dark:text-slate-100"
      >
        <h2 id={titleId} className="text-lg font-bold">
          Sync conflict
        </h2>
        <p id={descId} className="mt-1 text-sm">
          Someone else changed this {conflict.entityType} on the server. Choose which version to
          keep. Press Escape to decide later; syncing stays paused until you choose.
        </p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <caption className="sr-only">
              Differences between your version and the server version
            </caption>
            <thead>
              <tr className="border-b border-slate-500">
                <th scope="col" className="p-2">
                  Field
                </th>
                <th scope="col" className="p-2">
                  Your version
                </th>
                <th scope="col" className="p-2">
                  Server version
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr
                  key={row.key}
                  className={`border-b border-slate-300 dark:border-slate-600 ${
                    row.differs ? 'bg-amber-100 dark:bg-amber-950' : ''
                  }`}
                >
                  <th scope="row" className="p-2 font-medium">
                    {row.label}
                    {row.differs && (
                      <span className="ml-2 rounded border border-amber-800 px-1 text-xs font-bold text-amber-900 dark:border-amber-300 dark:text-amber-100">
                        Differs
                      </span>
                    )}
                  </th>
                  <td className="p-2">{row.mine}</td>
                  <td className="p-2">{row.theirs}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <button type="button" className={btn} onClick={() => onResolve('server')}>
            Use Server Version
          </button>
          <button type="button" className={btnPrimary} onClick={() => onResolve('mine')}>
            Keep My Version
          </button>
        </div>
      </div>
    </div>
  );
}
