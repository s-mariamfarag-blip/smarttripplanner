import { Suspense, lazy, useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react';
import ConfirmDialog from './components/ConfirmDialog.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import Header from './components/Header.jsx';
import ItineraryBoard from './components/ItineraryBoard.jsx';
import Toolbar from './components/Toolbar.jsx';
import { TripProvider, useTripActions, useTripState } from './context/TripProvider.jsx';
import { loadPrefs, savePrefs } from './services/storage.js';
import { buildQuery, matchesFilters, parseFilters } from './utils/helpers.js';

const ActivityDetailModal = lazy(() => import('./components/ActivityDetailModal.jsx'));
const ConflictModal = lazy(() => import('./components/ConflictModal.jsx'));

function LoadingSkeleton() {
  return (
    <div role="status" aria-busy="true" className="p-6">
      <span className="sr-only">Loading your trip</span>
      <div className="mb-6 h-10 w-72 animate-pulse rounded bg-slate-300 dark:bg-slate-700" />
      <div className="flex gap-4 overflow-hidden">
        {[0, 1, 2].map((column) => (
          <div
            key={column}
            className="w-80 shrink-0 space-y-3 rounded-lg bg-slate-200 p-3 dark:bg-slate-900"
          >
            <div className="h-6 w-40 animate-pulse rounded bg-slate-300 dark:bg-slate-700" />
            {[0, 1, 2].map((card) => (
              <div
                key={card}
                className="h-28 animate-pulse rounded bg-slate-300 dark:bg-slate-700"
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function ModalFallback({ message }) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-4">
      <p
        role="status"
        className="rounded-lg bg-white p-5 text-slate-900 dark:bg-slate-900 dark:text-slate-100"
      >
        {message}
      </p>
    </div>
  );
}

function isTypingTarget(target) {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))
  );
}

function Workspace() {
  const { hydrated, data, conflict } = useTripState();
  const actions = useTripActions();

  const [theme, setTheme] = useState(() => {
    const saved = loadPrefs().theme;
    if (saved) return saved;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });
  const [currency, setCurrency] = useState(() => loadPrefs().currency ?? 'L.E.');
  const [filters, setFilters] = useState(() => parseFilters(window.location.search));
  const [activityModal, setActivityModal] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [hiddenConflictId, setHiddenConflictId] = useState(null);
  const deferredQuery = useDeferredValue(filters.q);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    return () => root.classList.remove('dark');
  }, [theme]);

  useEffect(() => {
    savePrefs({ theme, currency });
  }, [theme, currency]);

  useEffect(() => {
    const next = `${window.location.pathname}${buildQuery(filters)}${window.location.hash}`;
    const current = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    if (next !== current) window.history.replaceState(null, '', next);
  }, [filters]);

  useEffect(() => {
    const onPopState = () => setFilters(parseFilters(window.location.search));
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const visible = useMemo(() => {
    const activeDays = new Set(data.days.filter((d) => !d.archived).map((d) => d.id));
    const active = { q: deferredQuery, tags: filters.tags };
    return data.activities.filter((a) => activeDays.has(a.dayId) && matchesFilters(a, active));
  }, [data.days, data.activities, deferredQuery, filters.tags]);

  const filtersActive = deferredQuery.trim() !== '' || filters.tags.length > 0;
  const defaultDayId = useMemo(
    () =>
      (data.days.find((d) => d.isUnscheduled && !d.archived) ?? data.days.find((d) => !d.archived))
        ?.id ?? null,
    [data.days],
  );

  useEffect(() => {
    if (filtersActive) actions.announce(`${visible.length} activities match your filters`);
  }, [filtersActive, visible.length, actions]);

  const openAddForDay = useCallback(
    (dayId) => setActivityModal({ activityId: null, dayId, editing: true }),
    [],
  );
  const openQuickAdd = useCallback(() => {
    if (!defaultDayId) {
      actions.notify('Add a day column first, then add activities.', 'info');
      return;
    }
    openAddForDay(defaultDayId);
  }, [defaultDayId, actions, openAddForDay]);
  const openView = useCallback(
    (id) => setActivityModal({ activityId: id, dayId: null, editing: false }),
    [],
  );
  const openEdit = useCallback(
    (id) => setActivityModal({ activityId: id, dayId: null, editing: true }),
    [],
  );
  const closeActivityModal = useCallback(() => setActivityModal(null), []);

  const requestDeleteActivity = useCallback(
    (id, title) =>
      setConfirm({
        title: 'Delete activity?',
        message: `"${title}" will be removed. You can undo this with Ctrl/Cmd + Z.`,
        confirmLabel: 'Delete',
        onConfirm: () => actions.deleteActivity(id),
      }),
    [actions],
  );
  const requestArchiveDay = useCallback(
    (id, title) =>
      setConfirm({
        title: 'Archive day?',
        message: `"${title}" and its activities will be hidden from the board. You can restore it from the archived list.`,
        confirmLabel: 'Archive',
        onConfirm: () => actions.archiveDay(id, true),
      }),
    [actions],
  );

  const handleSave = useCallback(
    (fields) => {
      if (activityModal?.activityId) actions.updateActivity(activityModal.activityId, fields);
      else actions.addActivity(fields);
      setActivityModal(null);
    },
    [actions, activityModal],
  );

  const handleDeleteFromModal = useCallback(
    (id, title) => {
      setActivityModal(null);
      requestDeleteActivity(id, title);
    },
    [requestDeleteActivity],
  );

  useEffect(() => {
    const onKeyDown = (event) => {
      if (!(event.ctrlKey || event.metaKey)) return;
      if (isTypingTarget(event.target) || document.querySelector('[aria-modal="true"]')) return;
      const key = event.key.toLowerCase();
      if (key === 'z' && !event.shiftKey) {
        event.preventDefault();
        actions.undo();
      } else if (key === 'y' || (key === 'z' && event.shiftKey)) {
        event.preventDefault();
        actions.redo();
      } else if (key === 'n') {
        event.preventDefault();
        openQuickAdd();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [actions, openQuickAdd]);

  const toggleTheme = useCallback(() => setTheme((t) => (t === 'dark' ? 'light' : 'dark')), []);

  if (!hydrated) return <LoadingSkeleton />;

  const modalActivity = activityModal?.activityId
    ? data.activities.find((a) => a.id === activityModal.activityId)
    : null;
  const showActivityModal = activityModal && (!activityModal.activityId || modalActivity);
  const showConflict = conflict && conflict.mutationId !== hiddenConflictId;

  return (
    <div className="min-h-screen">
      <a
        href="#board"
        className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:m-2 focus:rounded focus:bg-white focus:p-2 focus:text-slate-900"
      >
        Skip to the itinerary board
      </a>
      <Header currency={currency} />
      <Toolbar
        filters={filters}
        onFiltersChange={setFilters}
        currency={currency}
        onCurrencyChange={setCurrency}
        theme={theme}
        onToggleTheme={toggleTheme}
        onQuickAdd={openQuickAdd}
        conflictHidden={Boolean(conflict) && !showConflict}
        onReopenConflict={() => setHiddenConflictId(null)}
      />
      <main id="board" tabIndex={-1}>
        <ItineraryBoard
          visible={visible}
          filtersActive={filtersActive}
          currency={currency}
          onAddActivity={openAddForDay}
          onArchive={requestArchiveDay}
          onView={openView}
          onEdit={openEdit}
          onDelete={requestDeleteActivity}
        />
      </main>

      <Suspense fallback={<ModalFallback message="Loading the activity editor..." />}>
        {showActivityModal && (
          <ActivityDetailModal
            key={activityModal.activityId ?? 'new'}
            activity={modalActivity}
            dayId={activityModal.dayId}
            days={data.days.filter((d) => !d.archived)}
            startEditing={activityModal.editing}
            currency={currency}
            onSave={handleSave}
            onClose={closeActivityModal}
            onDelete={handleDeleteFromModal}
          />
        )}
        {showConflict && (
          <ConflictModal
            conflict={conflict}
            days={data.days}
            onResolve={actions.resolveConflict}
            onDefer={() => setHiddenConflictId(conflict.mutationId)}
          />
        )}
      </Suspense>

      {confirm && (
        <ConfirmDialog
          title={confirm.title}
          message={confirm.message}
          confirmLabel={confirm.confirmLabel}
          onCancel={() => setConfirm(null)}
          onConfirm={() => {
            confirm.onConfirm();
            setConfirm(null);
          }}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <TripProvider>
        <Workspace />
      </TripProvider>
    </ErrorBoundary>
  );
}
