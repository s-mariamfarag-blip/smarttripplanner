import { memo, useState } from 'react';
import {
  OVERPACKED_MINUTES,
  VIRTUALIZE_THRESHOLD,
  formatDuration,
  formatMoney,
} from '../utils/helpers.js';
import { btn } from '../utils/styles.js';
import { validateTitle } from '../utils/validators.js';
import ActivityCard from './ActivityCard.jsx';
import InlineEditor from './InlineEditor.jsx';

const ITEM_HEIGHT = 144;
const VIEWPORT_HEIGHT = 576;
const OVERSCAN = 3;

function DayColumn({
  day,
  activities,
  totalMinutes,
  totalCost,
  totalCount,
  currency,
  filtersActive,
  dayOptions,
  onRename,
  onArchive,
  onAddActivity,
  onView,
  onEdit,
  onDelete,
  onMove,
}) {
  const [isOver, setIsOver] = useState(false);
  const [scrollTop, setScrollTop] = useState(0);

  const virtual = activities.length > VIRTUALIZE_THRESHOLD;
  let start = 0;
  let end = activities.length;
  if (virtual) {
    start = Math.max(0, Math.floor(scrollTop / ITEM_HEIGHT) - OVERSCAN);
    end = Math.min(
      activities.length,
      Math.ceil((scrollTop + VIEWPORT_HEIGHT) / ITEM_HEIGHT) + OVERSCAN,
    );
  }
  const visibleSlice = activities.slice(start, end);
  const overpacked = !day.isUnscheduled && totalMinutes > OVERPACKED_MINUTES;

  const list = (
    <ul aria-label={`Activities for ${day.title}`}>
      {virtual && start > 0 && <li aria-hidden="true" style={{ height: start * ITEM_HEIGHT }} />}
      {visibleSlice.map((activity, index) => (
        <li
          key={activity.id}
          style={{ height: ITEM_HEIGHT }}
          className="pb-2"
          aria-setsize={activities.length}
          aria-posinset={start + index + 1}
        >
          <ActivityCard
            activity={activity}
            currency={currency}
            dayOptions={dayOptions}
            onView={onView}
            onEdit={onEdit}
            onDelete={onDelete}
            onMove={onMove}
          />
        </li>
      ))}
      {virtual && end < activities.length && (
        <li aria-hidden="true" style={{ height: (activities.length - end) * ITEM_HEIGHT }} />
      )}
    </ul>
  );

  return (
    <section
      aria-label={day.title}
      onDragOver={(event) => {
        event.preventDefault();
        event.dataTransfer.dropEffect = 'move';
        if (!isOver) setIsOver(true);
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setIsOver(false);
      }}
      onDrop={(event) => {
        event.preventDefault();
        setIsOver(false);
        const draggedId = event.dataTransfer.getData('text/plain');
        if (draggedId) onMove(draggedId, { dayId: day.id, beforeId: null });
      }}
      className={`w-80 shrink-0 rounded-lg border-2 p-3 ${
        isOver
          ? 'border-indigo-700 bg-indigo-50 dark:border-indigo-300 dark:bg-indigo-950'
          : 'border-transparent bg-slate-200 dark:bg-slate-900'
      }`}
    >
      <header className="mb-3">
        <h2 className="text-base font-bold">
          <InlineEditor
            value={day.title}
            label="Day name"
            validate={validateTitle}
            onSave={(title) => onRename(day.id, title)}
          />
        </h2>
        <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">
          {totalCount} {totalCount === 1 ? 'activity' : 'activities'} |{' '}
          {formatDuration(totalMinutes)} | {formatMoney(totalCost, currency)}
        </p>
        {overpacked && (
          <p
            role="status"
            className="mt-1 inline-flex items-center gap-1 rounded border border-amber-800 bg-amber-100 px-2 py-0.5 text-sm font-semibold text-amber-900 dark:border-amber-300 dark:bg-amber-950 dark:text-amber-100"
          >
            <span aria-hidden="true">!</span> Overpacked Day
            <span className="sr-only">: scheduled time is over 12 hours</span>
          </p>
        )}
        <div className="mt-2 flex gap-2">
          <button type="button" className={btn} onClick={() => onAddActivity(day.id)}>
            Add activity
          </button>
          {!day.isUnscheduled && (
            <button type="button" className={btn} onClick={() => onArchive(day.id, day.title)}>
              Archive day
            </button>
          )}
        </div>
      </header>

      {activities.length === 0 ? (
        <p className="rounded-md border border-dashed border-slate-500 p-4 text-center text-sm text-slate-700 dark:border-slate-400 dark:text-slate-300">
          {filtersActive
            ? 'No activities match the current filters.'
            : 'No activities yet. Add one, or drag a card here.'}
        </p>
      ) : virtual ? (
        <div
          role="region"
          aria-label={`${day.title} activity list, scrollable`}
          tabIndex={0}
          className="overflow-y-auto"
          style={{ height: VIEWPORT_HEIGHT }}
          onScroll={(event) => setScrollTop(event.currentTarget.scrollTop)}
        >
          {list}
        </div>
      ) : (
        list
      )}
    </section>
  );
}

export default memo(DayColumn);
