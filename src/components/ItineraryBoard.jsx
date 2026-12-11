import { useMemo, useRef } from 'react';
import { useTripActions, useTripState } from '../context/TripProvider.jsx';
import { computeAllDayTotals, sameItems } from '../utils/helpers.js';
import { btn, btnPrimary } from '../utils/styles.js';
import DayColumn from './DayColumn.jsx';

const EMPTY_LIST = [];
const EMPTY_TOTALS = { minutes: 0, cost: 0, count: 0 };

export default function ItineraryBoard({
  visible,
  filtersActive,
  currency,
  onAddActivity,
  onArchive,
  onView,
  onEdit,
  onDelete,
}) {
  const { data } = useTripState();
  const { addDay, renameDay, archiveDay, moveActivity } = useTripActions();

  const activeDays = useMemo(() => data.days.filter((d) => !d.archived), [data.days]);
  const archivedDays = useMemo(() => data.days.filter((d) => d.archived), [data.days]);
  const dayOptions = useMemo(
    () => activeDays.map((d) => ({ id: d.id, title: d.title })),
    [activeDays],
  );
  const dayTotals = useMemo(() => computeAllDayTotals(data.activities), [data.activities]);

  const previousGroups = useRef(new Map());
  const groups = useMemo(() => {
    const byDay = new Map(activeDays.map((d) => [d.id, []]));
    for (const activity of visible) byDay.get(activity.dayId)?.push(activity);
    const stable = new Map();
    for (const [dayId, list] of byDay) {
      const previous = previousGroups.current.get(dayId);
      stable.set(dayId, previous && sameItems(previous, list) ? previous : list);
    }
    previousGroups.current = stable;
    return stable;
  }, [activeDays, visible]);

  const archivedList =
    archivedDays.length > 0 ? (
      <details className="mx-4 mb-6 rounded-md border border-slate-500 p-3 text-sm">
        <summary className="cursor-pointer font-medium">
          Archived days ({archivedDays.length})
        </summary>
        <ul className="mt-2 space-y-2">
          {archivedDays.map((day) => (
            <li key={day.id} className="flex items-center justify-between gap-2">
              <span>{day.title}</span>
              <button type="button" className={btn} onClick={() => archiveDay(day.id, false)}>
                Restore {day.title}
              </button>
            </li>
          ))}
        </ul>
      </details>
    ) : null;

  if (activeDays.length === 0) {
    return (
      <>
        <div className="m-4 rounded-lg border border-dashed border-slate-500 p-8 text-center dark:border-slate-400">
          <p className="mb-3 text-lg font-semibold">No day columns yet</p>
          <p className="mb-4 text-sm">Add a day to start planning your trip.</p>
          <button type="button" className={btnPrimary} onClick={() => addDay()}>
            Add day
          </button>
        </div>
        {archivedList}
      </>
    );
  }

  return (
    <section aria-label="Itinerary board">
      <div className="flex items-start gap-4 overflow-x-auto p-4">
        {activeDays.map((day) => {
          const totals = dayTotals.get(day.id) ?? EMPTY_TOTALS;
          return (
            <DayColumn
              key={day.id}
              day={day}
              activities={groups.get(day.id) ?? EMPTY_LIST}
              totalMinutes={totals.minutes}
              totalCost={totals.cost}
              totalCount={totals.count}
              currency={currency}
              filtersActive={filtersActive}
              dayOptions={dayOptions}
              onRename={renameDay}
              onArchive={onArchive}
              onAddActivity={onAddActivity}
              onView={onView}
              onEdit={onEdit}
              onDelete={onDelete}
              onMove={moveActivity}
            />
          );
        })}
        <button type="button" className={`${btn} shrink-0`} onClick={() => addDay()}>
          Add day
        </button>
      </div>
      {archivedList}
    </section>
  );
}
