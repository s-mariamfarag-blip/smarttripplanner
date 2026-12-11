# Smart Trip and Itinerary Planner

An offline-first trip planner built with React, Vite and Tailwind CSS. It includes day and activity CRUD, live budget/time rollups, URL-synced filters, custom drag and drop, undo/redo, optimistic synchronization through Mock Service Worker (MSW), conflict resolution, background sync, virtualization, lazy-loaded modals and accessibility support.

## Setup

```bash
npm ci                 # reproducible install (uses package-lock.json)
npm run dev            # start the development server
npm run lint           # ESLint; expected: zero errors
npm run build          # production build and code-split chunks
npm run preview        # preview the production build
npm run format         # format source files with Prettier
```

If the service-worker file is absent, run `npx msw init public/` once. The Vite app starts MSW before rendering so `/api/sync` requests are intercepted in the browser.

## Seed the 500+ activity dataset

Open the app and choose **Load 500+ demo activities** in the toolbar. It creates 520 activities across eight days and an Unscheduled Ideas column. The seed operation is intentionally local-only and can be undone with Ctrl/Cmd + Z.

## Test synchronization

- Choose **Normal**, **Fail with HTTP 500**, or **Conflict (409)** in the simulated network control.
- For offline testing, set the browser Network panel to Offline, make edits, then reconnect. Pending operations are retained in local storage and retried on the `online` event or the 45-second timer.
- On HTTP 500, the failed optimistic mutation is rolled back. Later queued operations are replayed on top of the pre-failure state so newer edits are not discarded.
- On HTTP 409, inspect the local/server comparison and choose **Keep My Version** or **Use Server Version**.
- Shortcuts: Ctrl/Cmd + Z (Undo), Ctrl/Cmd + Y (Redo), Ctrl/Cmd + N (quick add). The app ignores shortcuts while focus is in an input, textarea, select, or editable element. Some browsers reserve Ctrl + N for a new window.

## Architecture and engineering trade-offs

**Component hierarchy.** `App` owns the error boundary and trip provider, then composes `Header`, `Toolbar`, and `ItineraryBoard`. `ItineraryBoard` derives filtered activity groups and creates one `DayColumn` for each visible day. Each column renders memoized `ActivityCard` components and owns the scroll position used by virtualization. `ActivityDetailModal` and `ConflictModal` are separate lazy-loaded surfaces. React.lazy and Suspense keep their code out of the initial workspace bundle. `Header` announces budget overruns and other state derived by the workspace. This hierarchy keeps transport, persistence, and server recovery in context; columns and cards receive only the data and callbacks needed for rendering and interaction.

**State and URL synchronization.** The trip reducer is the authority for trips, days, activities, undo/redo history, queued mutations, and conflict state. Every application action passes through it, or through the provider wrapper that adds optimistic queues and server operations. The context supplies both state and stable mutation callbacks, avoiding repeated reducer logic in components. Search text and selected categories remain transient UI state. On initialization, they come from `URLSearchParams`; on change, `history.replaceState` updates the URL without a navigation; and a popstate listener restores them after browser back or forward navigation. This makes filters shareable while keeping filter choices out of trip persistence.

**Optimistic updates and recovery.** Mutations update the visible state before a network response. The provider snapshots the previous trip data, dispatches the optimistic data action, creates a minimal sync operation, and adds it to the pending queue. Mock Service Worker can return success, HTTP 500, or HTTP 409. A 500 response rolls back the failed mutation and replays later queued operations over the state immediately preceding that failure. Consequently, newer edits are not discarded. HTTP 409 opens a local-versus-server comparison modal, where the user keeps the local version or accepts the server version. Network errors preserve the queue for an online event or scheduled retry. localStorage asynchronously persists snapshots and preferences with debounced writes.

**History and performance.** The reducer retains at most 50 undo or redo snapshots. Cards use React.memo and stable callback props. Per-day lists are memoized, search input uses `useDeferredValue`, and virtualized columns replace full lists after the 30-card threshold. This limits layout work and DOM nodes while retaining a fixed-height day. Lazy modals split conflict and detail code into separate chunks. Trade-offs include fixed row heights, limited exact scrolling for unusually large card text, and the front-end-only nature of MSW; it demonstrates offline behavior but is not a production authentication or cross-device synchronization system.

**Persistence and UI debugging challenge.** A debugging session exposed a rollback bug in the optimistic-sync flow: when a request failed while later edits were already queued, restoring the whole earlier snapshot could erase those newer edits. The provider was changed to select the snapshot belonging to the failed mutation, rebuild the trip state from that point, replay each surviving later mutation through the reducer, and clear history entries that might contain rejected optimistic state. This also replaces one broad rollback with ordered recovery. One UI debugging detail required separate care: card remounting after keyboard movement could lose focus. `focusCardLater` schedules focus restoration after React moves the card into another column, preserving keyboard navigation.

**Submission evidence.** The automated axe-core WCAG A/AA audit found zero critical, serious, moderate, or minor violations. Chromium evidence for the 520-card dataset, the Chrome trace, and Vite build output are stored in `docs/artifacts/`.

## Submission checklist

- [x] Run `npm ci`, `npm run lint`, and `npm run build`; resolve all errors.
- [x] Run the accessibility audit on the production preview and save the output in `docs/artifacts/`.
- [x] Record the 500+ activity performance test and complete `docs/performance-analysis.md` using measured values.
- [x] Save screenshots of the production build and performance capture in `docs/artifacts/`.
- [x] Initialize Git and commit the work in small descriptive commits.
- [x] Complete the oral-defense preparation using `STUDY_GUIDE.md`.

## Project structure

See `src/components`, `src/context`, `src/hooks`, `src/mocks`, `src/services` and `src/utils` for the application modules. `docs/` contains the evidence instructions and report templates.
