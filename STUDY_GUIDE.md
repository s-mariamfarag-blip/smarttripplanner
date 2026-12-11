# Study guide for the defense (not part of the submission)

Every "Understanding" row is graded by questions. Be able to answer these in your own words.

| Rubric row | Where to look | Be ready to explain |
|---|---|---|
| 1 Setup and lint | package.json, eslint.config.js | Why each script exists. What the jsx-a11y plugin checks. Why msw needs public/mockServiceWorker.js. |
| 2 CRUD and rollups | tripReducer.js, helpers.js (computeAllDayTotals) | Why rollups are derived with useMemo instead of stored. How the 720-minute check works. |
| 2 URL filters | App.jsx (parseFilters / buildQuery effects) | Why replaceState and not pushState. Why filters are not in the reducer. What popstate is. |
| 3 Drag and drop | ActivityCard.jsx, DayColumn.jsx | dragstart, dragover (why preventDefault), drop. dataTransfer. How the MOVE_ACTIVITY reducer inserts before a card. |
| 3 Shortcuts | App.jsx keydown effect | Why the effect returns a cleanup. Why it ignores INPUT / TEXTAREA / SELECT and open dialogs. |
| 4 Reducer and persistence | tripReducer.js, TripProvider.jsx, storage.js | Why a pure reducer. What HYDRATE does. Why saves are debounced. localStorage vs IndexedDB. |
| 5 Hooks and undo/redo | TripProvider.jsx, tripReducer.js | useState vs useReducer vs useRef. The past/present/future pattern. Which effects have cleanups and why. |
| 6 Optimistic UI and sync | TripProvider.jsx (mutate, flush), mocks/handlers.js | The 4 steps of mutate(). What ROLLBACK does. How 409 differs from 500. LWW. Why the queue is persisted. Why stateRef exists. |
| 7 Performance | DayColumn.jsx, ItineraryBoard.jsx, App.jsx | What React.memo compares. Why callbacks must be stable. The windowing math (scrollTop / ITEM_HEIGHT). What React.lazy and Suspense do. |
| 8 Accessibility | useFocusTrap.js, modals, Header.jsx | How the focus trap works. aria-live vs role=alert. Why tag buttons use aria-pressed. How contrast was chosen. |
| 9 Git and docs | git log, docs/ | Commit order below. |

## Suggested commit order (make these yourself, one per step)

1. chore: scaffold Vite React project with Tailwind
2. chore: configure ESLint, Prettier and scripts
3. feat: add helpers, validators and storage service
4. feat: add trip reducer with undo and redo
5. feat: add TripProvider with hydration and persistence
6. feat: add board, day columns and activity cards
7. feat: add activity modal, inline editor and confirm dialog
8. feat: add rollups, overpacked warning and currency display
9. feat: add URL-synced search and tag filters
10. feat: add drag and drop and keyboard moves
11. feat: add keyboard shortcuts
12. feat: add MSW handlers, optimistic updates and rollback
13. feat: add conflict modal and background sync
14. perf: memoization, virtualization and lazy modals
15. a11y: focus traps, aria-live and contrast fixes
16. docs: axe report, profiler analysis, build output and README

## Known limits to be honest about

- The code was written without being able to run npm here, so run `npm install`, `npm run lint`,
  `npm run build` and click through every feature before submitting, and fix anything that shows up.
- Currency rates are fixed demo values.
- Rolling back a failed sync also reverts later queued edits (documented in the README).
