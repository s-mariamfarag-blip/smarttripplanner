import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from 'react';
import Toast from '../components/Toast.jsx';
import { sendMutation } from '../services/api.js';
import { loadTrip, saveTrip } from '../services/storage.js';
import {
  applySyncOps,
  createSampleTrip,
  diffData,
  focusCardLater,
  generateSeed,
  newId,
} from '../utils/helpers.js';
import { initialState, tripReducer } from './tripReducer.js';

const TripStateContext = createContext(null);
const TripActionsContext = createContext(null);

export function useTripState() {
  const value = useContext(TripStateContext);
  if (!value) throw new Error('useTripState must be used inside <TripProvider>');
  return value;
}

export function useTripActions() {
  const value = useContext(TripActionsContext);
  if (!value) throw new Error('useTripActions must be used inside <TripProvider>');
  return value;
}

const SYNC_INTERVAL_MS = 45000;
const MAX_SYNC_OPS = 50;

export function TripProvider({ children }) {
  const [state, dispatch] = useReducer(tripReducer, initialState);

  const stateRef = useRef(initialState);
  const snapshots = useRef(new Map());
  const flushing = useRef(false);

  const [toasts, setToasts] = useState([]);
  const [liveMessage, setLiveMessage] = useState('');

  const send = useCallback((action) => {
    stateRef.current = tripReducer(stateRef.current, action);
    dispatch(action);
  }, []);

  const notify = useCallback((message, type = 'info') => {
    setToasts((list) => [...list, { id: newId(), type, message }].slice(-4));
  }, []);
  const dismissToast = useCallback(
    (id) => setToasts((list) => list.filter((t) => t.id !== id)),
    [],
  );
  const announce = useCallback((message) => setLiveMessage(message), []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [saved] = await Promise.all([loadTrip(), new Promise((r) => setTimeout(r, 350))]);
      if (cancelled) return;
      send({
        type: 'HYDRATE',
        data: saved?.data ?? createSampleTrip(),
        pending: saved?.pending ?? [],
      });
    })();
    return () => {
      cancelled = true;
    };
  }, [send]);

  useEffect(() => {
    if (!state.hydrated) return undefined;
    const snapshot = { data: state.present, pending: state.pending };
    const timer = setTimeout(async () => {
      const ok = await saveTrip(snapshot);
      if (!ok) notify('Could not save on this device. Storage may be full.', 'error');
    }, 300);
    const saveNow = () => saveTrip(snapshot);
    window.addEventListener('pagehide', saveNow);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('pagehide', saveNow);
    };
  }, [state.hydrated, state.present, state.pending, notify]);

  const flush = useCallback(async () => {
    if (flushing.current || !navigator.onLine) return;
    flushing.current = true;
    try {
      while (stateRef.current.pending.length > 0 && !stateRef.current.conflict) {
        const mutation = stateRef.current.pending[0];
        const result = await sendMutation(mutation);

        if (result.ok) {
          const nextMutation = stateRef.current.pending[1];
          if (nextMutation) {
            const nextBase = snapshots.current.get(nextMutation.id);
            if (nextBase)
              send({
                type: 'QUEUE_SET_ROLLBACK_BASE',
                id: nextMutation.id,
                rollbackBase: nextBase,
              });
          }
          send({ type: 'QUEUE_REMOVE', id: mutation.id });
          snapshots.current.delete(mutation.id);
          continue;
        }

        if (result.status === 409) {
          const server = result.data.server;
          const local = mutation.ops.find(
            (op) =>
              op.type === 'upsert' &&
              op.entityType === result.data.entityType &&
              op.entity.id === server?.id,
          )?.entity;
          if (!server || !local) {
            send({ type: 'QUEUE_REMOVE', id: mutation.id });
            continue;
          }
          send({
            type: 'CONFLICT_OPEN',
            conflict: {
              mutationId: mutation.id,
              entityType: result.data.entityType,
              local,
              server,
            },
          });
          break;
        }

        if (result.status >= 500) {
          const snapshot = snapshots.current.get(mutation.id) ?? mutation.rollbackBase;
          if (snapshot) {
            const later = stateRef.current.pending.slice(1);
            let rebased = snapshot;
            const nextSnapshots = new Map();
            for (const queued of later) {
              nextSnapshots.set(queued.id, rebased);
              rebased = applySyncOps(rebased, queued.ops);
            }
            snapshots.current.clear();
            for (const [id, value] of nextSnapshots) snapshots.current.set(id, value);
            send({ type: 'ROLLBACK_REBASE', failedId: mutation.id, data: rebased });
            notify(
              `Sync failed with HTTP ${result.status}. The failed change was reverted; later edits were kept.`,
              'error',
            );
          } else {
            send({ type: 'QUEUE_REMOVE', id: mutation.id });
            notify('A change saved earlier could not be synced and was discarded.', 'error');
          }
          break;
        }

        break;
      }
    } finally {
      flushing.current = false;
    }
  }, [send, notify]);

  useEffect(() => {
    if (state.hydrated) flush();
  }, [state.hydrated, flush]);

  useEffect(() => {
    const onOnline = () => {
      announce('Back online. Syncing your changes.');
      flush();
    };
    const onOffline = () => {
      announce('You are offline. Changes are saved on this device and will sync later.');
    };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    const timer = setInterval(flush, SYNC_INTERVAL_MS);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      clearInterval(timer);
    };
  }, [flush, announce]);

  const mutate = useCallback(
    (action, { sync = true } = {}) => {
      const before = stateRef.current;
      send({ ...action, now: Date.now() });
      const after = stateRef.current;
      if (!sync || after.present === before.present) return;

      const ops = diffData(before.present, after.present);
      if (ops.length === 0 || ops.length > MAX_SYNC_OPS) return;

      const mutation = {
        id: newId(),
        ops,
        ...(before.pending.length === 0 ? { rollbackBase: before.present } : {}),
      };
      snapshots.current.set(mutation.id, before.present);
      send({ type: 'QUEUE_ADD', mutation });
      flush();
    },
    [send, flush],
  );

  const actions = useMemo(
    () => ({
      addDay: (title) => {
        const count = stateRef.current.present.days.filter((d) => !d.isUnscheduled).length;
        const name = title?.trim() || `Day ${count + 1}`;
        mutate({ type: 'ADD_DAY', id: newId(), title: name });
        announce(`Added ${name}`);
      },
      renameDay: (id, title) => mutate({ type: 'RENAME_DAY', id, title }),
      archiveDay: (id, archived) => {
        mutate({ type: 'SET_DAY_ARCHIVED', id, archived });
        announce(archived ? 'Day archived' : 'Day restored');
      },
      addActivity: (fields) => {
        mutate({ type: 'ADD_ACTIVITY', activity: { id: newId(), ...fields } });
        announce(`Added activity ${fields.title}`);
      },
      updateActivity: (id, changes) => {
        mutate({ type: 'UPDATE_ACTIVITY', id, changes });
        announce('Activity updated');
      },
      deleteActivity: (id) => {
        mutate({ type: 'DELETE_ACTIVITY', id });
        announce('Activity deleted');
      },
      moveActivity: (id, target) => {
        const data = stateRef.current.present;
        const item = data.activities.find((a) => a.id === id);
        if (!item) return;
        if (target.shift) {
          mutate({ type: 'SHIFT_ACTIVITY', id, dir: target.shift });
          announce(`Moved ${item.title} ${target.shift} within its day`);
        } else {
          mutate({
            type: 'MOVE_ACTIVITY',
            id,
            dayId: target.dayId,
            beforeId: target.beforeId ?? null,
          });
          const day = data.days.find((d) => d.id === target.dayId);
          announce(`Moved ${item.title} to ${day?.title ?? 'another day'}`);
        }
        if (target.focus) focusCardLater(id);
      },
      setTripMeta: (changes) => mutate({ type: 'SET_TRIP_META', changes }),
      undo: () => {
        if (stateRef.current.past.length === 0) return;
        mutate({ type: 'UNDO' });
        announce('Undid last change');
      },
      redo: () => {
        if (stateRef.current.future.length === 0) return;
        mutate({ type: 'REDO' });
        announce('Redid change');
      },
      seedDemo: () => {
        send({ type: 'QUEUE_CLEAR' });
        snapshots.current.clear();
        mutate({ type: 'REPLACE_ALL', data: generateSeed(520) }, { sync: false });
        announce('Loaded 520 demo activities');
      },
      resolveConflict: (choice) => {
        const { conflict } = stateRef.current;
        if (!conflict) return;
        if (choice === 'server') {
          send({ type: 'APPLY_SERVER', entityType: conflict.entityType, entity: conflict.server });
          send({ type: 'QUEUE_REMOVE', id: conflict.mutationId });
          snapshots.current.delete(conflict.mutationId);
          notify('Server version applied.', 'info');
        } else {
          send({ type: 'QUEUE_FORCE', id: conflict.mutationId });
          notify('Keeping your version and re-sending it.', 'info');
        }
        send({ type: 'CONFLICT_CLOSE' });
        flush();
      },
      syncNow: flush,
      notify,
      announce,
    }),
    [mutate, send, flush, notify, announce],
  );

  const stateValue = useMemo(
    () => ({
      hydrated: state.hydrated,
      data: state.present,
      pending: state.pending,
      conflict: state.conflict,
      canUndo: state.past.length > 0,
      canRedo: state.future.length > 0,
    }),
    [state],
  );

  return (
    <TripStateContext.Provider value={stateValue}>
      <TripActionsContext.Provider value={actions}>
        {children}
        <Toast toasts={toasts} onDismiss={dismissToast} />
        <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
          {liveMessage}
        </div>
      </TripActionsContext.Provider>
    </TripStateContext.Provider>
  );
}
