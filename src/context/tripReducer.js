export const HISTORY_LIMIT = 50;

export const emptyData = {
  trip: { name: 'My Trip', budget: 0, version: 1, lastModifiedAt: 0 },
  days: [],
  activities: [],
};

export const initialState = {
  hydrated: false,
  past: [],
  present: emptyData,
  future: [],
  pending: [],
  conflict: null,
};

const touch = (entity, now, changes = {}) => ({
  ...entity,
  ...changes,
  version: entity.version + 1,
  lastModifiedAt: now,
});

export function applyDataAction(data, action) {
  switch (action.type) {
    case 'SET_TRIP_META':
      return { ...data, trip: touch(data.trip, action.now, action.changes) };

    case 'ADD_DAY':
      return {
        ...data,
        days: [
          ...data.days,
          {
            id: action.id,
            title: action.title,
            archived: false,
            isUnscheduled: false,
            version: 1,
            lastModifiedAt: action.now,
          },
        ],
      };

    case 'RENAME_DAY':
      return {
        ...data,
        days: data.days.map((d) =>
          d.id === action.id ? touch(d, action.now, { title: action.title }) : d,
        ),
      };

    case 'SET_DAY_ARCHIVED':
      return {
        ...data,
        days: data.days.map((d) =>
          d.id === action.id ? touch(d, action.now, { archived: action.archived }) : d,
        ),
      };

    case 'ADD_ACTIVITY':
      return {
        ...data,
        activities: [
          ...data.activities,
          { ...action.activity, version: 1, lastModifiedAt: action.now },
        ],
      };

    case 'UPDATE_ACTIVITY':
      return {
        ...data,
        activities: data.activities.map((a) =>
          a.id === action.id ? touch(a, action.now, action.changes) : a,
        ),
      };

    case 'DELETE_ACTIVITY':
      return { ...data, activities: data.activities.filter((a) => a.id !== action.id) };

    case 'MOVE_ACTIVITY': {
      const item = data.activities.find((a) => a.id === action.id);
      if (!item || action.beforeId === item.id) return data;
      const rest = data.activities.filter((a) => a.id !== item.id);
      const moved = { ...item, dayId: action.dayId };
      let index = action.beforeId ? rest.findIndex((a) => a.id === action.beforeId) : -1;
      if (index === -1) index = rest.length;
      const next = [...rest.slice(0, index), moved, ...rest.slice(index)];
      const samePlace =
        item.dayId === action.dayId && next.every((a, i) => a.id === data.activities[i].id);
      if (samePlace) return data;
      next[index] = touch(moved, action.now);
      return { ...data, activities: next };
    }

    case 'SHIFT_ACTIVITY': {
      const item = data.activities.find((a) => a.id === action.id);
      if (!item) return data;
      const sameDay = data.activities
        .map((activity, index) => ({ activity, index }))
        .filter((entry) => entry.activity.dayId === item.dayId);
      const position = sameDay.findIndex((entry) => entry.activity.id === item.id);
      const neighbour = sameDay[position + (action.dir === 'up' ? -1 : 1)];
      if (!neighbour) return data;
      const list = [...data.activities];
      const from = sameDay[position].index;
      const to = neighbour.index;
      [list[from], list[to]] = [list[to], list[from]];
      list[to] = touch(list[to], action.now);
      return { ...data, activities: list };
    }

    case 'REPLACE_ALL':
      return action.data;

    default:
      return data;
  }
}

function replaceEntity(data, entityType, entity) {
  if (entityType === 'trip') return { ...data, trip: entity };
  const key = entityType === 'day' ? 'days' : 'activities';
  return { ...data, [key]: data[key].map((e) => (e.id === entity.id ? entity : e)) };
}

export function tripReducer(state, action) {
  switch (action.type) {
    case 'HYDRATE':
      return {
        ...state,
        hydrated: true,
        present: action.data ?? state.present,
        pending: action.pending ?? [],
        past: [],
        future: [],
      };

    case 'UNDO': {
      if (state.past.length === 0) return state;
      const previous = state.past[state.past.length - 1];
      return {
        ...state,
        past: state.past.slice(0, -1),
        present: previous,
        future: [state.present, ...state.future],
      };
    }

    case 'REDO': {
      if (state.future.length === 0) return state;
      const [next, ...rest] = state.future;
      return { ...state, past: [...state.past, state.present], present: next, future: rest };
    }

    case 'ROLLBACK': {
      const index = state.past.lastIndexOf(action.snapshot);
      return {
        ...state,
        present: action.snapshot,
        past: index >= 0 ? state.past.slice(0, index) : [],
        future: [],
      };
    }

    case 'ROLLBACK_REBASE':
      return {
        ...state,
        present: action.data,
        pending: state.pending.filter((mutation) => mutation.id !== action.failedId),
        past: [],
        future: [],
      };

    case 'APPLY_SERVER':
      return { ...state, present: replaceEntity(state.present, action.entityType, action.entity) };

    case 'QUEUE_ADD':
      return { ...state, pending: [...state.pending, action.mutation] };
    case 'QUEUE_SET_ROLLBACK_BASE':
      return {
        ...state,
        pending: state.pending.map((mutation) =>
          mutation.id === action.id ? { ...mutation, rollbackBase: action.rollbackBase } : mutation,
        ),
      };
    case 'QUEUE_REMOVE':
      return { ...state, pending: state.pending.filter((m) => m.id !== action.id) };
    case 'QUEUE_FORCE':
      return {
        ...state,
        pending: state.pending.map((m) => (m.id === action.id ? { ...m, force: true } : m)),
      };
    case 'QUEUE_CLEAR':
      return { ...state, pending: [] };

    case 'CONFLICT_OPEN':
      return { ...state, conflict: action.conflict };
    case 'CONFLICT_CLOSE':
      return { ...state, conflict: null };

    default: {
      const next = applyDataAction(state.present, action);
      if (next === state.present) return state;
      return {
        ...state,
        past: [...state.past, state.present].slice(-HISTORY_LIMIT),
        present: next,
        future: [],
      };
    }
  }
}
