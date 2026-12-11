import { useEffect, useId, useRef, useState } from 'react';
import { useFocusTrap } from '../hooks/useFocusTrap.js';
import { CATEGORY_TAGS, formatDuration, formatMoney } from '../utils/helpers.js';
import { btn, btnDanger, btnPrimary, chip, inputCls } from '../utils/styles.js';
import { validateActivity } from '../utils/validators.js';

function toForm(activity, dayId) {
  return {
    title: activity?.title ?? '',
    notes: activity?.notes ?? '',
    duration: String(activity?.duration ?? 60),
    cost: String(activity?.cost ?? 0),
    tags: activity?.tags ?? [],
    dayId: activity?.dayId ?? dayId,
  };
}

function FieldError({ id, message }) {
  if (!message) return null;
  return (
    <span id={id} role="alert" className="mt-1 block text-xs text-red-800 dark:text-red-300">
      {message}
    </span>
  );
}

export default function ActivityDetailModal({
  activity,
  dayId,
  days,
  startEditing,
  currency,
  onSave,
  onClose,
  onDelete,
}) {
  const dialogRef = useRef(null);
  const titleRef = useRef(null);
  const headingId = useId();
  const errorIds = { title: useId(), duration: useId(), cost: useId() };

  const [editing, setEditing] = useState(Boolean(startEditing) || !activity);
  const [form, setForm] = useState(() => toForm(activity, dayId));
  const [errors, setErrors] = useState({});

  useFocusTrap(dialogRef, onClose);

  useEffect(() => {
    if (editing) titleRef.current?.focus();
  }, [editing]);

  const setField = (name) => (event) => setForm((f) => ({ ...f, [name]: event.target.value }));
  const toggleTag = (tag) =>
    setForm((f) => ({
      ...f,
      tags: f.tags.includes(tag) ? f.tags.filter((t) => t !== tag) : [...f.tags, tag],
    }));

  const handleSubmit = (event) => {
    event.preventDefault();
    const found = validateActivity(form);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    onSave({
      title: form.title.trim(),
      notes: form.notes.trim(),
      duration: Number(form.duration),
      cost: Number(form.cost),
      tags: form.tags,
      dayId: form.dayId,
    });
  };

  const dayName = days.find((d) => d.id === (activity?.dayId ?? dayId))?.title ?? 'Unknown day';

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-4">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={headingId}
        tabIndex={-1}
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-lg bg-white p-5 text-slate-900 shadow-xl dark:bg-slate-900 dark:text-slate-100"
      >
        {!editing && activity ? (
          <div>
            <h2 id={headingId} className="text-xl font-bold">
              {activity.title}
            </h2>
            <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
              <dt className="font-medium">Day</dt>
              <dd>{dayName}</dd>
              <dt className="font-medium">Duration</dt>
              <dd>{formatDuration(activity.duration)}</dd>
              <dt className="font-medium">Estimated cost</dt>
              <dd>{formatMoney(activity.cost, currency)}</dd>
              <dt className="font-medium">Tags</dt>
              <dd className="flex flex-wrap gap-1">
                {activity.tags.length === 0
                  ? 'None'
                  : activity.tags.map((t) => (
                      <span key={t} className={chip}>
                        {t}
                      </span>
                    ))}
              </dd>
              <dt className="font-medium">Notes</dt>
              <dd className="whitespace-pre-wrap">{activity.notes || 'No notes yet.'}</dd>
            </dl>
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                className={btnDanger}
                onClick={() => onDelete(activity.id, activity.title)}
              >
                Delete
              </button>
              <button type="button" className={btn} onClick={() => setEditing(true)}>
                Edit
              </button>
              <button type="button" className={btnPrimary} onClick={onClose}>
                Close
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate>
            <h2 id={headingId} className="text-xl font-bold">
              {activity ? 'Edit activity' : 'Add activity'}
            </h2>
            <div className="mt-3 space-y-3 text-sm">
              <label className="block">
                <span className="mb-1 block font-medium">Title</span>
                <input
                  ref={titleRef}
                  type="text"
                  value={form.title}
                  onChange={setField('title')}
                  className={inputCls}
                  aria-invalid={errors.title ? 'true' : 'false'}
                  aria-describedby={errors.title ? errorIds.title : undefined}
                />
                <FieldError id={errorIds.title} message={errors.title} />
              </label>
              <label className="block">
                <span className="mb-1 block font-medium">Day</span>
                <select value={form.dayId} onChange={setField('dayId')} className={inputCls}>
                  {days.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.title}
                    </option>
                  ))}
                </select>
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="mb-1 block font-medium">Duration (minutes)</span>
                  <input
                    type="number"
                    min="0"
                    max="1440"
                    step="5"
                    value={form.duration}
                    onChange={setField('duration')}
                    className={inputCls}
                    aria-invalid={errors.duration ? 'true' : 'false'}
                    aria-describedby={errors.duration ? errorIds.duration : undefined}
                  />
                  <FieldError id={errorIds.duration} message={errors.duration} />
                </label>
                <label className="block">
                  <span className="mb-1 block font-medium">Estimated cost (L.E.)</span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.cost}
                    onChange={setField('cost')}
                    className={inputCls}
                    aria-invalid={errors.cost ? 'true' : 'false'}
                    aria-describedby={errors.cost ? errorIds.cost : undefined}
                  />
                  <FieldError id={errorIds.cost} message={errors.cost} />
                </label>
              </div>
              <fieldset>
                <legend className="mb-1 font-medium">Category tags</legend>
                <div className="flex flex-wrap gap-3">
                  {CATEGORY_TAGS.map((tag) => (
                    <label key={tag} className="inline-flex items-center gap-1">
                      <input
                        type="checkbox"
                        checked={form.tags.includes(tag)}
                        onChange={() => toggleTag(tag)}
                      />
                      {tag}
                    </label>
                  ))}
                </div>
              </fieldset>
              <label className="block">
                <span className="mb-1 block font-medium">Notes</span>
                <textarea
                  rows={3}
                  value={form.notes}
                  onChange={setField('notes')}
                  className={inputCls}
                />
              </label>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                className={btn}
                onClick={() => (activity ? setEditing(false) : onClose())}
              >
                Cancel
              </button>
              <button type="submit" className={btnPrimary}>
                Save activity
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
