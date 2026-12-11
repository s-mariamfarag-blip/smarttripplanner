# Assignment 3 evidence folder

The assignment requires evidence captured from the final application. The actual artifacts generated from the production preview are listed below.

## 1. Accessibility audit

1. Install dependencies and start the app: `npm ci && npm run build && npm run preview`.
2. Open the preview URL (normally `http://localhost:4173`).
3. Seed the 520-activity dataset and inspect the main workspace, dialogs, filters, and keyboard flows.
4. Run axe DevTools in the browser, or run `npx --yes @axe-core/cli http://localhost:4173`.
5. Save the final actual output and capture a final workspace screenshot.

Generated evidence:

- `artifacts/axe-report.json` contains the axe-core 4.10.3 report for Chromium 140.
- `artifacts/accessibility-audit.png` captures the tested workspace.

A clean automated scan is useful evidence, but it does not replace manual keyboard and screen-reader testing.

## 2. 500+ activity performance evidence

1. Open React DevTools Profiler or Chrome DevTools Performance.
2. Start recording, load the 520-activity dataset, scroll a long day column, type in search, and edit one activity.
3. Stop recording and save a screenshot.
4. Complete `performance-analysis.md` with the values visible in the recording.

Generated evidence:

- `artifacts/profiler-500-cards.png` shows the 520-card workspace.
- `artifacts/performance-trace-screenshot.png` summarizes measured Chrome metrics.
- `artifacts/performance-trace.zip` contains the Playwright/Chromium trace.

## 3. Production build evidence

Run `npm run build` and capture the terminal output showing the generated lazy chunks for the activity detail and conflict modals.

Generated evidence:

- `artifacts/build-output.txt` contains the terminal log.
- `artifacts/build-output.png` is the screenshot of that output.

## 4. Git evidence

Initialize and commit the project from its root directory:

```bash
git init
git add .
git commit -m "chore: initialize React trip planner"
```

Continue with small commits for distinct completed features, for example reducer state, offline persistence, optimistic sync, accessibility, and documentation. Push to your own GitHub repository and include its URL in the submission. Never include `.env`, credentials, or private tokens.
