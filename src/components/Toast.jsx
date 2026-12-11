import { useEffect } from 'react';
import { btnSmall } from '../utils/styles.js';

function ToastItem({ toast, onDismiss }) {
  useEffect(() => {
    const timer = setTimeout(() => onDismiss(toast.id), 6000);
    return () => clearTimeout(timer);
  }, [toast.id, onDismiss]);

  const isError = toast.type === 'error';
  return (
    <div
      role={isError ? 'alert' : 'status'}
      className={`flex items-start gap-3 rounded-md border px-3 py-2 text-sm shadow-lg ${
        isError
          ? 'border-red-800 bg-red-50 text-red-900 dark:border-red-300 dark:bg-red-950 dark:text-red-100'
          : 'border-slate-500 bg-white text-slate-900 dark:border-slate-400 dark:bg-slate-800 dark:text-slate-100'
      }`}
    >
      <p className="flex-1">{toast.message}</p>
      <button type="button" className={btnSmall} onClick={() => onDismiss(toast.id)}>
        Dismiss
      </button>
    </div>
  );
}

export default function Toast({ toasts, onDismiss }) {
  if (toasts.length === 0) return null;
  return (
    <div className="fixed right-4 bottom-4 z-50 flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2">
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} onDismiss={onDismiss} />
      ))}
    </div>
  );
}
