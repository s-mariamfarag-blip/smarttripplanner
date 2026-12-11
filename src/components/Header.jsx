import { useEffect, useMemo } from 'react';
import { useTripActions, useTripState } from '../context/TripProvider.jsx';
import { computeTripStats, formatDuration, formatMoney } from '../utils/helpers.js';
import { validateBudget, validateTitle } from '../utils/validators.js';
import InlineEditor from './InlineEditor.jsx';

export default function Header({ currency }) {
  const { data } = useTripState();
  const { setTripMeta, announce } = useTripActions();

  const stats = useMemo(
    () => computeTripStats(data.days, data.activities),
    [data.days, data.activities],
  );
  const budget = data.trip.budget;
  const overBudget = budget > 0 && stats.spend > budget;
  const percent = budget > 0 ? Math.min(100, Math.round((stats.spend / budget) * 100)) : 0;

  useEffect(() => {
    if (overBudget) announce('Warning: planned spend is over the trip budget.');
  }, [overBudget, announce]);

  return (
    <header className="border-b border-slate-300 bg-white px-4 py-4 dark:border-slate-700 dark:bg-slate-900">
      <h1 className="text-2xl font-bold">
        <InlineEditor
          value={data.trip.name}
          label="Trip name"
          validate={validateTitle}
          onSave={(name) => setTripMeta({ name })}
        />
      </h1>
      <div className="mt-3 grid gap-3 text-sm sm:grid-cols-3">
        <div>
          <p className="font-medium">Planned spend</p>
          <p>
            {formatMoney(stats.spend, currency)} of{' '}
            <InlineEditor
              value={budget}
              type="number"
              label="Trip budget in L.E."
              validate={validateBudget}
              format={(value) => formatMoney(value, currency)}
              onSave={(value) => setTripMeta({ budget: value })}
            />
          </p>
          <div
            role="progressbar"
            aria-label="Budget used"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
            className="mt-1 h-2 w-full overflow-hidden rounded bg-slate-300 dark:bg-slate-700"
          >
            <div
              className={`h-full ${overBudget ? 'bg-red-700 dark:bg-red-400' : 'bg-emerald-700 dark:bg-emerald-400'}`}
              style={{ width: `${percent}%` }}
            />
          </div>
          {overBudget && (
            <p className="mt-1 font-semibold text-red-800 dark:text-red-300">
              Over budget by {formatMoney(stats.spend - budget, currency)}
            </p>
          )}
        </div>
        <div>
          <p className="font-medium">Scheduled activities</p>
          <p>{stats.scheduledCount}</p>
        </div>
        <div>
          <p className="font-medium">Scheduled time</p>
          <p>{formatDuration(stats.scheduledMinutes)}</p>
        </div>
      </div>
    </header>
  );
}
