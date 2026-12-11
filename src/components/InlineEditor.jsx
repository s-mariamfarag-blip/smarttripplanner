import { useEffect, useId, useRef, useState } from 'react';
import { inputCls } from '../utils/styles.js';

export default function InlineEditor({
  value,
  onSave,
  label,
  type = 'text',
  validate,
  format,
  className = '',
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const inputRef = useRef(null);
  const finishedRef = useRef(false);
  const errorId = useId();

  useEffect(() => {
    if (editing) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [editing]);

  const start = () => {
    finishedRef.current = false;
    setDraft(String(value));
    setError('');
    setEditing(true);
  };

  const cancel = () => {
    finishedRef.current = true;
    setEditing(false);
    setError('');
  };

  const commit = () => {
    const message = validate ? validate(draft) : '';
    if (message) {
      setError(message);
      inputRef.current?.focus();
      return;
    }
    finishedRef.current = true;
    setEditing(false);
    const next = type === 'number' ? Number(draft) : draft.trim();
    if (next !== value) onSave(next);
  };

  if (!editing) {
    const shown = format ? format(value) : value;
    return (
      <button
        type="button"
        onClick={start}
        aria-label={`${label}: ${shown}. Activate to edit.`}
        className={`rounded px-1 text-left hover:bg-slate-200 focus-visible:outline-2 focus-visible:outline-indigo-700 dark:hover:bg-slate-700 dark:focus-visible:outline-indigo-300 ${className}`}
      >
        {shown}
      </button>
    );
  }

  return (
    <span className="inline-flex flex-col gap-1">
      <input
        ref={inputRef}
        type={type}
        value={draft}
        aria-label={label}
        aria-invalid={error ? 'true' : 'false'}
        aria-describedby={error ? errorId : undefined}
        className={inputCls}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault();
            commit();
          } else if (event.key === 'Escape') {
            event.preventDefault();
            cancel();
          }
        }}
        onBlur={() => {
          if (!finishedRef.current) commit();
        }}
      />
      {error && (
        <span id={errorId} role="alert" className="text-xs text-red-800 dark:text-red-300">
          {error}
        </span>
      )}
    </span>
  );
}
