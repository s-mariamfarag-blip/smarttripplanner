export const CATEGORY_TAGS = ['Transit', 'Food', 'Sightseeing', 'Hotel', 'Shopping', 'Activity'];
export const OVERPACKED_MINUTES = 720;
export const VIRTUALIZE_THRESHOLD = 30;

export const CURRENCIES = {
  'L.E.': { rate: 1, symbol: '' },
  USD: { rate: 0.02, symbol: '$' },
  EUR: { rate: 0.018, symbol: '€' },
};

export function newId() {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = [...bytes].map((b) => b.toString(16).padStart(2, '0'));
  return [
    hex.slice(0, 4).join(''),
    hex.slice(4, 6).join(''),
    hex.slice(6, 8).join(''),
    hex.slice(8, 10).join(''),
    hex.slice(10).join(''),
  ].join('-');
}

export function formatDuration(totalMinutes) {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return `${minutes}m`;
  return minutes === 0 ? `${hours}h` : `${hours}h ${minutes}m`;
}

export function formatMoney(amountInLE, currency) {
  const { rate, symbol } = CURRENCIES[currency] ?? CURRENCIES['L.E.'];
  const text = (amountInLE * rate).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return currency === 'L.E.' ? `${text} L.E.` : `${symbol}${text}`;
}

export function computeAllDayTotals(activities) {
  const totals = new Map();
  for (const activity of activities) {
    const current = totals.get(activity.dayId) ?? { minutes: 0, cost: 0, count: 0 };
    current.minutes += activity.duration;
    current.cost += activity.cost;
    current.count += 1;
    totals.set(activity.dayId, current);
  }
  return totals;
}

export function computeTripStats(days, activities) {
  const visibleDays = new Set(days.filter((d) => !d.archived).map((d) => d.id));
  const ideaDays = new Set(days.filter((d) => d.isUnscheduled).map((d) => d.id));
  let spend = 0;
  let scheduledCount = 0;
  let scheduledMinutes = 0;
  for (const activity of activities) {
    if (!visibleDays.has(activity.dayId) || ideaDays.has(activity.dayId)) continue;
    spend += activity.cost;
    scheduledCount += 1;
    scheduledMinutes += activity.duration;
  }
  return { spend, scheduledCount, scheduledMinutes };
}

export function parseFilters(search) {
  const params = new URLSearchParams(search);
  return {
    q: params.get('q') ?? '',
    tags: params.getAll('tag').filter((tag) => CATEGORY_TAGS.includes(tag)),
  };
}

export function buildQuery({ q, tags }) {
  const params = new URLSearchParams();
  if (q.trim()) params.set('q', q);
  for (const tag of tags) params.append('tag', tag);
  const text = params.toString();
  return text ? `?${text}` : '';
}

export function matchesFilters(activity, { q, tags }) {
  const query = q.trim().toLowerCase();
  if (query) {
    const haystack = `${activity.title} ${activity.notes}`.toLowerCase();
    if (!haystack.includes(query)) return false;
  }
  if (tags.length > 0 && !tags.some((tag) => activity.tags.includes(tag))) return false;
  return true;
}

export function sameItems(a, b) {
  return a.length === b.length && a.every((item, index) => item === b[index]);
}

export function applySyncOps(data, ops) {
  return ops.reduce((current, op) => {
    if (op.entityType === 'trip') {
      return op.type === 'delete' ? current : { ...current, trip: op.entity };
    }
    const key = op.entityType === 'day' ? 'days' : 'activities';
    if (op.type === 'delete') {
      return { ...current, [key]: current[key].filter((entity) => entity.id !== op.id) };
    }
    const exists = current[key].some((entity) => entity.id === op.entity.id);
    return {
      ...current,
      [key]: exists
        ? current[key].map((entity) => (entity.id === op.entity.id ? op.entity : entity))
        : [...current[key], op.entity],
    };
  }, data);
}

export function diffData(prev, next) {
  const ops = [];
  if (prev.trip !== next.trip) ops.push({ type: 'upsert', entityType: 'trip', entity: next.trip });
  for (const [key, entityType] of [
    ['days', 'day'],
    ['activities', 'activity'],
  ]) {
    const before = new Map(prev[key].map((entity) => [entity.id, entity]));
    const nextIds = new Set();
    for (const entity of next[key]) {
      nextIds.add(entity.id);
      if (before.get(entity.id) !== entity) ops.push({ type: 'upsert', entityType, entity });
    }
    for (const entity of prev[key]) {
      if (!nextIds.has(entity.id)) ops.push({ type: 'delete', entityType, id: entity.id });
    }
  }
  return ops;
}

export function focusCardLater(id) {
  requestAnimationFrame(() => {
    document.querySelector(`[data-activity-id="${id}"] [data-card-title]`)?.focus();
  });
}

export function makeDay(title, options = {}) {
  return {
    id: newId(),
    title,
    archived: false,
    isUnscheduled: false,
    version: 1,
    lastModifiedAt: Date.now(),
    ...options,
  };
}

export function makeActivity(fields) {
  return {
    id: newId(),
    notes: '',
    duration: 60,
    cost: 0,
    tags: [],
    version: 1,
    lastModifiedAt: Date.now(),
    ...fields,
  };
}

export function createSampleTrip() {
  const ideas = makeDay('Unscheduled Ideas', { isUnscheduled: true });
  const day1 = makeDay('Day 1: Arrival');
  const day2 = makeDay('Day 2: Pyramids and Museum');
  const day3 = makeDay('Day 3: Alexandria');
  const add = (dayId, title, duration, cost, tags, notes = '') =>
    makeActivity({ dayId, title, duration, cost, tags, notes });

  return {
    trip: {
      name: 'Cairo and Alexandria Getaway',
      budget: 20000,
      version: 1,
      lastModifiedAt: Date.now(),
    },
    days: [ideas, day1, day2, day3],
    activities: [
      add(
        ideas.id,
        'Felucca ride on the Nile',
        90,
        600,
        ['Activity', 'Sightseeing'],
        'Sunset slot is best.',
      ),
      add(ideas.id, 'Khan el-Khalili shopping', 120, 1500, ['Shopping']),
      add(
        day1.id,
        'Airport pickup and transfer',
        90,
        450,
        ['Transit'],
        'Driver holds a name sign.',
      ),
      add(day1.id, 'Hotel check-in', 30, 0, ['Hotel']),
      add(day1.id, 'Dinner at a Zamalek restaurant', 90, 800, ['Food']),
      add(
        day2.id,
        'Giza Pyramids and Sphinx',
        240,
        1200,
        ['Sightseeing'],
        'Go early to avoid heat.',
      ),
      add(day2.id, 'Koshary lunch', 45, 120, ['Food']),
      add(day2.id, 'Egyptian Museum', 180, 700, ['Sightseeing']),
      add(day3.id, 'Train to Alexandria', 150, 350, ['Transit']),
      add(day3.id, 'Bibliotheca Alexandrina', 120, 200, ['Sightseeing']),
      add(day3.id, 'Seafood by the Corniche', 90, 900, ['Food']),
    ],
  };
}

function mulberry32(seed) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PLACES = [
  'Zamalek',
  'Giza',
  'Old Cairo',
  'Alexandria',
  'Luxor',
  'Aswan',
  'Dahab',
  'Siwa',
  'Fayoum',
  'Saqqara',
];
const TEMPLATES = {
  Transit: ['Metro ride to', 'Taxi to', 'Ferry to', 'Train to'],
  Food: ['Lunch in', 'Street food tour in', 'Dinner at', 'Coffee break in'],
  Sightseeing: ['Guided tour of', 'Walk through', 'Museum visit in', 'Photo stop at'],
  Hotel: ['Check in at', 'Check out from', 'Rest at'],
  Shopping: ['Souvenir shopping in', 'Market visit in', 'Spice shopping in'],
  Activity: ['Boat trip near', 'Desert safari from', 'Cooking class in'],
};

export function generateSeed(count = 520) {
  const rand = mulberry32(42);
  const pick = (list) => list[Math.floor(rand() * list.length)];
  const days = [makeDay('Unscheduled Ideas', { isUnscheduled: true })];
  for (let i = 1; i <= 8; i += 1) days.push(makeDay(`Day ${i}: ${pick(PLACES)}`));

  const activities = [];
  for (let i = 0; i < count; i += 1) {
    const day = rand() < 0.08 ? days[0] : days[1 + Math.floor(rand() * 8)];
    const tag = pick(CATEGORY_TAGS);
    const extra = rand() < 0.3 ? [pick(CATEGORY_TAGS)] : [];
    activities.push(
      makeActivity({
        dayId: day.id,
        title: `${pick(TEMPLATES[tag])} ${pick(PLACES)}`,
        notes: `Seeded activity ${i + 1}. Check opening hours before going.`,
        duration: pick([20, 30, 45, 60, 90, 120]),
        cost: Math.round(rand() * 60) * 25,
        tags: [...new Set([tag, ...extra])],
      }),
    );
  }
  return {
    trip: {
      name: 'Seeded trip (500+ activities)',
      budget: 150000,
      version: 1,
      lastModifiedAt: Date.now(),
    },
    days,
    activities,
  };
}
