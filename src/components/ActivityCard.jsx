import { memo, useState } from 'react';
import { formatDuration, formatMoney } from '../utils/helpers.js';
import { btnSmall, chip } from '../utils/styles.js';

function ActivityCard({ activity, currency, dayOptions, onView, onEdit, onDelete, onMove }) {
  const [isDragging, setIsDragging] = useState(false);
  const [isOver, setIsOver] = useState(false);

  const handleDragStart = (event) => {
    event.dataTransfer.setData('text/plain', activity.id);
    event.dataTransfer.effectAllowed = 'move';
    setIsDragging(true);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    event.stopPropagation();
    setIsOver(false);
    const draggedId = event.dataTransfer.getData('text/plain');
    if (draggedId && draggedId !== activity.id) {
      onMove(draggedId, { dayId: activity.dayId, beforeId: activity.id });
    }
  };

  return (
    <article
      draggable
      data-activity-id={activity.id}
      aria-label={`${activity.title}, ${formatDuration(activity.duration)}`}
      onDragStart={handleDragStart}
      onDragEnd={() => setIsDragging(false)}
      onDragOver={(event) => {
        event.preventDefault();
        event.dataTransfer.dropEffect = 'move';
        setIsOver(true);
      }}
      onDragLeave={() => setIsOver(false)}
      onDrop={handleDrop}
      className={`flex h-full cursor-grab flex-col gap-1 overflow-hidden rounded-md border bg-white p-2 text-slate-900 dark:bg-slate-800 dark:text-slate-100 ${
        isOver
          ? 'border-indigo-700 border-t-4 dark:border-indigo-300'
          : 'border-slate-400 dark:border-slate-500'
      } ${isDragging ? 'opacity-50' : ''}`}
    >
      <button
        type="button"
        data-card-title
        onClick={() => onView(activity.id)}
        className="truncate rounded text-left font-semibold hover:underline focus-visible:outline-2 focus-visible:outline-indigo-700 dark:focus-visible:outline-indigo-300"
      >
        {activity.title}
      </button>
      <p className="text-sm text-slate-700 dark:text-slate-300">
        {formatDuration(activity.duration)} | {formatMoney(activity.cost, currency)}
      </p>
      <ul className="flex gap-1 overflow-hidden" aria-label="Tags">
        {activity.tags.map((tag) => (
          <li key={tag} className={chip}>
            {tag}
          </li>
        ))}
      </ul>
      <div className="mt-auto flex items-center gap-1">
        <button
          type="button"
          className={btnSmall}
          aria-label={`Move ${activity.title} up`}
          onClick={() => onMove(activity.id, { shift: 'up', focus: true })}
        >
          Up
        </button>
        <button
          type="button"
          className={btnSmall}
          aria-label={`Move ${activity.title} down`}
          onClick={() => onMove(activity.id, { shift: 'down', focus: true })}
        >
          Down
        </button>
        <select
          aria-label={`Move ${activity.title} to another day`}
          value={activity.dayId}
          onChange={(event) =>
            onMove(activity.id, { dayId: event.target.value, beforeId: null, focus: true })
          }
          className={`${btnSmall} w-20`}
        >
          {dayOptions.map((day) => (
            <option key={day.id} value={day.id}>
              {day.title}
            </option>
          ))}
        </select>
        <button
          type="button"
          className={btnSmall}
          aria-label={`Edit ${activity.title}`}
          onClick={() => onEdit(activity.id)}
        >
          Edit
        </button>
        <button
          type="button"
          className={btnSmall}
          aria-label={`Delete ${activity.title}`}
          onClick={() => onDelete(activity.id, activity.title)}
        >
          Delete
        </button>
      </div>
    </article>
  );
}

export default memo(ActivityCard);
