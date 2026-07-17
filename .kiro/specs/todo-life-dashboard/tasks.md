# Implementation Plan: To-Do Life Dashboard

## Overview

Build a zero-dependency, single-page dashboard using vanilla HTML, CSS, and JavaScript.
All state is held in a single `AppState` object and persisted via `localStorage`.
Implementation proceeds bottom-up: infrastructure first, then each widget, then styling, then tests.

## Tasks

- [x] 1. Scaffold project structure and static HTML skeleton
  - Create `index.html` with semantic sectioning: `<header>`, `<main>`, `<section id="greeting-widget">`, `<section id="timer-widget">`, `<section id="todo-widget">`, `<section id="links-widget">`
  - Add `<link rel="stylesheet" href="css/style.css">` and `<script src="js/script.js" defer></script>` in `<head>`
  - Add inline `<script>` block in `<head>` (before stylesheet) to apply stored theme before first paint (calls `applyTheme` synchronously)
  - Create empty `css/style.css` and `js/script.js` files
  - _Requirements: 13.6, 13.7, 14.1, 14.2_

- [x] 2. Implement StorageService and AppState initialisation in `js/script.js`
  - [x] 2.1 Write StorageService (`load`, `save`, `loadAll`) with full try/catch error handling
    - `load(key, fallback)` — JSON.parse wrapped in try/catch; returns fallback on any error
    - `save(key, value)` — JSON.stringify + localStorage.setItem; on error dispatches `storage-error` custom DOM event
    - `loadAll()` — calls `load` for all four keys and validates types; returns `{ tasks, quickLinks, userName, theme }` with correct defaults
    - Keys: `tasks` → `[]`, `quick_links` → `[]`, `user_name` → `""`, `theme` → `"light"`
    - _Requirements: 13.9, 15.1, 15.2, 15.3_
  - [x] 2.2 Declare `AppState` object and `initApp()` bootstrap function
    - `AppState` fields: `tasks`, `quickLinks`, `userName`, `theme`, `timer`
    - `initApp()` calls `StorageService.loadAll()` then initialises each widget in order; all state loaded before any widget accepts input
    - _Requirements: 15.5_
  - [ ]* 2.3 Write unit tests for StorageService fallback behaviour
    - Test: invalid JSON under `tasks` → returns `[]`
    - Test: non-array under `quick_links` → returns `[]`
    - Test: non-string under `user_name` → returns `""`
    - Test: absent or unrecognised `theme` → returns `"light"`
    - Test: `save()` with mocked failing `setItem` → dispatches `storage-error` event, no uncaught exception
    - _Requirements: 15.2, 15.3, 13.9_

- [x] 3. Implement Theme Controller
  - [x] 3.1 Write `applyTheme(theme)`, `initTheme()`, and `toggleTheme()` in `js/script.js`
    - `applyTheme(theme)` sets `document.documentElement.dataset.theme` to `"dark"` or removes the attribute for `"light"`
    - `initTheme()` reads `AppState.theme` and calls `applyTheme`; wires click handler to theme-toggle button
    - `toggleTheme()` flips `AppState.theme`, calls `applyTheme`, calls `StorageService.save("theme", ...)`
    - Inline `<script>` in `<head>` independently reads `localStorage.getItem("theme")` and calls `applyTheme` before any CSS or JS loads
    - _Requirements: 13.1, 13.2, 13.5, 13.6, 13.7, 13.8, 13.9_
  - [ ]* 3.2 Write unit tests for theme persistence and default behaviour
    - Test: unknown stored value → defaults to `"light"`
    - Test: stored `"dark"` → `data-theme="dark"` applied
    - Test: `toggleTheme()` from `"light"` → `"dark"` and vice-versa
    - _Requirements: 13.8, 13.9_

- [x] 4. Implement Greeting Widget helper functions
  - [x] 4.1 Write pure helper functions: `getGreetingPrefix(hour)`, `formatDate(date)`, `formatTime(date)`, `validateUserName(str)`
    - `getGreetingPrefix`: hour 5–11 → "Good Morning"; 12–16 → "Good Afternoon"; 17–20 → "Good Evening"; 0–4, 21–23 → "Good Night"
    - `formatDate`: returns "Weekday, Month DD, YYYY" using `toLocaleDateString` or manual array lookup
    - `formatTime`: returns zero-padded "HH:MM:SS"
    - `validateUserName(str)`: returns `true` iff `str.trim().length` is in [1, 50]
    - _Requirements: 1.1, 1.2, 1.4, 1.5, 1.6, 1.7, 2.1, 2.3, 2.4_
  - [ ]* 4.2 Write property test — Property 1: Greeting prefix total coverage
    - **Property 1: For any integer hour 0–23, `getGreetingPrefix(hour)` returns exactly one of the four valid prefixes**
    - **Validates: Requirements 1.4, 1.5, 1.6, 1.7**
    - `// Feature: todo-life-dashboard, Property 1: Greeting prefix total coverage`
    - Generator: `fc.integer({ min: 0, max: 23 })`
    - _Requirements: 1.4, 1.5, 1.6, 1.7_
  - [ ]* 4.3 Write property test — Property 2: Time format correctness
    - **Property 2: For any valid Date, `formatTime(date)` returns a string matching HH:MM:SS with correct decoded values**
    - **Validates: Requirements 1.2**
    - `// Feature: todo-life-dashboard, Property 2: Time format correctness`
    - Generator: `fc.date()`
    - _Requirements: 1.2_
  - [ ]* 4.4 Write property test — Property 3: Date format correctness
    - **Property 3: For any valid Date, `formatDate(date)` returns a string in "Weekday, Month DD, YYYY" form with correct year**
    - **Validates: Requirements 1.1**
    - `// Feature: todo-life-dashboard, Property 3: Date format correctness`
    - Generator: `fc.date()`
    - _Requirements: 1.1_
  - [ ]* 4.5 Write property test — Property 9: User name validation boundary
    - **Property 9: `validateUserName(s)` returns true iff trimmed length is in [1, 50]**
    - **Validates: Requirements 2.1, 2.3, 2.4**
    - `// Feature: todo-life-dashboard, Property 9: User name validation boundary`
    - Generator: `fc.string()`
    - _Requirements: 2.1, 2.3, 2.4_

- [x] 5. Implement Greeting Widget — DOM and interactivity
  - [x] 5.1 Write `initGreeting()`, `renderGreeting()`, `startClock()`, `updateClock()`, and `handleNameSubmit(e)`
    - `initGreeting()` pre-populates name input from `AppState.userName` and calls `renderGreeting()` + `startClock()`
    - `renderGreeting()` writes greeting text and date to their DOM targets
    - `startClock()` sets up `setInterval(updateClock, 1000)`; `updateClock()` writes to `#time-display`; wraps `new Date()` in try/catch; displays "Time unavailable" if date is invalid
    - `handleNameSubmit(e)` validates with `validateUserName`; on success saves to `AppState.userName`, calls `StorageService.save("user_name", ...)`, and calls `renderGreeting()`; on failure preserves existing name and does not update storage
    - Initial render completes within 1 second of page load; name restored within 500 ms
    - _Requirements: 1.1, 1.2, 1.3, 1.8, 1.9, 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7_
  - [ ]* 5.2 Write unit tests for Greeting Widget boundaries
    - Test: `handleNameSubmit` with empty string → rejects, no storage write
    - Test: `handleNameSubmit` with 51-char string → rejects, no storage write
    - Test: `handleNameSubmit` with valid 1-char string → saves and renders `"[prefix], A!"`
    - Test: no saved name → renders `"[prefix]!"` without name
    - _Requirements: 2.2, 2.3, 2.4, 2.5_

- [x] 6. Implement Focus Timer
  - [x] 6.1 Write `formatTimerDisplay(seconds)` pure function
    - Returns zero-padded "MM:SS" for any integer 0–1500
    - _Requirements: 3.1, 3.3_
  - [ ]* 6.2 Write property test — Property 4: Timer display format and value correctness
    - **Property 4: For any integer 0–1500, `formatTimerDisplay(seconds)` returns MM:SS where MM*60+SS equals input**
    - **Validates: Requirements 3.1, 3.3**
    - `// Feature: todo-life-dashboard, Property 4: Timer display format and value correctness`
    - Generator: `fc.integer({ min: 0, max: 1500 })`
    - _Requirements: 3.1, 3.3_
  - [x] 6.3 Write `initTimer()`, `renderTimer()`, `startTimer()`, `stopTimer()`, `resetTimer()`, and `tickTimer()`
    - `AppState.timer`: `{ remaining: 1500, status: "idle", intervalId: null }`
    - `startTimer()`: no-op if status is `"running"`; sets interval, sets status to `"running"`
    - `stopTimer()`: clears interval, sets status to `"paused"`
    - `resetTimer()`: clears interval, resets remaining to 1500, sets status to `"idle"`
    - `tickTimer()`: decrements remaining; if 0, clears interval, sets status to `"done"`, shows completion indicator for ≥ 3 s
    - `renderTimer()`: updates MM:SS display and button disabled states per the state-machine table in the design
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8, 3.9, 3.10_
  - [ ]* 6.4 Write unit tests for timer state machine transitions
    - Test: idle → start → running (Start disabled, Stop/Reset enabled)
    - Test: running → stop → paused (Stop disabled, Start/Reset enabled)
    - Test: paused → start → running (resumed from current remaining)
    - Test: running → reset → idle (display 25:00, Stop/Reset disabled)
    - Test: tick to 0 → done (completion indicator shown, Start re-enabled)
    - _Requirements: 3.1–3.10_

- [x] 7. Checkpoint — ensure timer and greeting work end-to-end
  - Ensure all tests written so far pass, ask the user if questions arise.

- [x] 8. Implement Todo Manager helper functions
  - [x] 8.1 Write `generateId()`, `validateTaskText(str)`, and `isDuplicateTask(text, excludeId?)` pure functions
    - `generateId()`: returns `Date.now() + "_" + 6-char alphanumeric random string`
    - `validateTaskText(str)`: returns `true` iff `str.trim().length` is in [1, 200]
    - `isDuplicateTask(text, excludeId?)`: checks `AppState.tasks` for any incomplete task (excluding `excludeId`) whose lowercased trimmed text equals the candidate
    - _Requirements: 4.1, 4.4, 4.5, 4.6, 5.4, 5.5, 5.6, 15.4_
  - [ ]* 8.2 Write property test — Property 8: Generated ID uniqueness
    - **Property 8: Any sequence of 200 calls to `generateId()` produces 200 distinct values**
    - **Validates: Requirements 15.4**
    - `// Feature: todo-life-dashboard, Property 8: Generated ID uniqueness`
    - _Requirements: 15.4_
  - [ ]* 8.3 Write property test — Property 10: Task text validation boundary
    - **Property 10: `validateTaskText(s)` returns true iff trimmed length is in [1, 200]**
    - **Validates: Requirements 4.1, 4.4, 4.6, 5.4, 5.5**
    - `// Feature: todo-life-dashboard, Property 10: Task text validation boundary`
    - Generator: `fc.string()`
    - _Requirements: 4.1, 4.4, 4.6, 5.4, 5.5_
  - [ ]* 8.4 Write property test — Property 6: Duplicate detection consistency
    - **Property 6: If `isDuplicateTask(text, list)` returns true, adding that text is rejected; adding an unrelated text does not change the result**
    - **Validates: Requirements 4.5, 5.6**
    - `// Feature: todo-life-dashboard, Property 6: Duplicate detection consistency`
    - Generator: `fc.array(taskRecord)` + `fc.string()`
    - _Requirements: 4.5, 5.6_
  - [ ]* 8.5 Write property test — Property 11: Completion toggle round-trip
    - **Property 11: Toggling a task's completion state twice returns it to the original state**
    - **Validates: Requirements 7.2, 7.3**
    - `// Feature: todo-life-dashboard, Property 11: Completion toggle round-trip`
    - Generator: `fc.record({ id: fc.string(), text: fc.string(), completed: fc.boolean() })`
    - _Requirements: 7.2, 7.3_
  - [ ]* 8.6 Write property test — Property 7: Storage serialisation round-trip
    - **Property 7: Serialising and immediately deserialising any AppState produces a deeply equal value**
    - **Validates: Requirements 8.2, 12.2, 15.2, 15.3**
    - `// Feature: todo-life-dashboard, Property 7: Storage serialisation round-trip`
    - Generator: `fc.record({ tasks: fc.array(taskRecord), quickLinks: fc.array(linkRecord), userName: fc.string(), theme: fc.constantFrom("light","dark") })`
    - _Requirements: 8.2, 12.2, 15.2, 15.3_

- [x] 9. Implement Todo Manager — CRUD and DOM rendering
  - [x] 9.1 Write `initTodos()`, `renderTasks()`, `handleAddTask(e)`, `addTask(description)`, and `deleteTask(id)`
    - `renderTasks()`: full re-render of `#task-list`; shows empty-state message when `AppState.tasks` is empty
    - `handleAddTask(e)`: validates with `validateTaskText` and `isDuplicateTask`; shows inline validation messages on failure without clearing input; clears input on success
    - `addTask(description)`: generates ID, appends to `AppState.tasks`, calls `StorageService.save`, calls `renderTasks`
    - `deleteTask(id)`: removes from `AppState.tasks`; if save fails, dispatches `storage-error` and retains task in memory; calls `renderTasks`
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 6.1, 6.2, 6.3, 6.4, 6.5, 8.1, 8.3_
  - [x] 9.2 Write `toggleTask(id)`, `enterEditMode(id)`, `exitEditMode(id, save)`, and `editTask(id, newText)`
    - `toggleTask(id)`: flips `completed`; if save fails, reverts and dispatches `storage-error`; calls `renderTasks` within 100 ms
    - `enterEditMode(id)`: replaces display row with `<input>` pre-filled with current text; closes any other open edit mode; sets focus
    - `exitEditMode(id, save)`: if save=true validates text and duplicate; saves and re-renders; if save=false re-renders with original text
    - Edit cancel via Escape key and Cancel control must both call `exitEditMode(id, false)`
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 5.8, 7.1, 7.2, 7.3, 7.4, 7.5, 8.3_
  - [ ]* 9.3 Write unit tests for Todo Manager validation and state
    - Test: add empty task → rejection + inline message, input not cleared
    - Test: add duplicate task (case-insensitive) → rejection message
    - Test: add 201-char task → rejection
    - Test: delete last task → empty-state message rendered
    - Test: `localStorage` write fails on toggle → completion state reverted in DOM
    - _Requirements: 4.4, 4.5, 4.6, 6.5, 7.5_

- [-] 10. Checkpoint — ensure todo CRUD works end-to-end
  - Ensure all tests written so far pass, ask the user if questions arise.

- [x] 11. Implement Quick Links Manager helper functions and CRUD
  - [x] 11.1 Write `normaliseUrl(url)`, `isDuplicateUrl(url)`, `validateLinkLabel(str)` pure functions
    - `normaliseUrl(url)`: if URL does not start with `http://` or `https://` (case-insensitive), prepend `https://`; second call must not change the result
    - `isDuplicateUrl(url)`: normalises then does case-insensitive match against `AppState.quickLinks`
    - `validateLinkLabel(str)`: returns `true` iff `str.trim().length` is in [1, 30]
    - _Requirements: 9.3, 9.4, 9.5_
  - [ ]* 11.2 Write property test — Property 5: URL normalisation idempotence
    - **Property 5: `normaliseUrl(normaliseUrl(url))` equals `normaliseUrl(url)` for any string**
    - **Validates: Requirements 9.4**
    - `// Feature: todo-life-dashboard, Property 5: URL normalisation idempotence`
    - Generator: `fc.webUrl()` and `fc.string()` (mixed)
    - _Requirements: 9.4_
  - [x] 11.3 Write `initLinks()`, `renderLinks()`, `handleAddLink(e)`, `addLink(label, url)`, and `deleteLink(id)`
    - `renderLinks()`: full re-render of `#links-list`; shows empty-state message when list is empty
    - `handleAddLink(e)`: validates label with `validateLinkLabel` and URL non-empty; shows inline messages adjacent to invalid fields; normalises URL; checks duplicate; appends link
    - `addLink(label, url)`: generates ID, appends to `AppState.quickLinks`, calls `StorageService.save`, calls `renderLinks`; if save fails, retains list unchanged
    - `deleteLink(id)`: removes from list; if save fails, retains and dispatches `storage-error`
    - Each link rendered as `<a target="_blank" rel="noopener noreferrer">`; links with empty/missing URL render error indicator, `href="#"`, click returns false
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5, 9.6, 9.7, 10.1, 10.2, 10.3, 10.4, 10.5, 11.1, 11.2, 11.3, 12.1, 12.3, 12.4_
  - [ ]* 11.4 Write property test — Property 12: Link anchor security attributes
    - **Property 12: Every rendered anchor has `target="_blank"` and `rel="noopener noreferrer"` regardless of label or URL**
    - **Validates: Requirements 11.2**
    - `// Feature: todo-life-dashboard, Property 12: Link anchor security attributes`
    - Generator: `fc.record({ label: fc.string(), url: fc.webUrl() })`
    - _Requirements: 11.2_
  - [ ]* 11.5 Write unit tests for Quick Links validation
    - Test: add link with empty label → rejection with inline message
    - Test: add link with label > 30 chars → rejection
    - Test: add link with no scheme → URL saved with `https://` prepended
    - Test: add duplicate URL (case-insensitive) → rejection
    - Test: delete last link → empty-state message
    - _Requirements: 9.3, 9.4, 9.5, 10.5_

- [ ] 12. Implement CSS custom properties and light/dark theming in `css/style.css`
  - [x] 12.1 Define CSS custom property tokens on `:root` (light theme defaults) and `[data-theme="dark"]` override block
    - Tokens: `--color-bg`, `--color-surface`, `--color-text`, `--color-text-muted`, `--color-border`, `--color-primary`, `--color-danger`, `--color-success`
    - Theme switch must complete within 200 ms (CSS transitions on colour properties, e.g., `transition: background-color 0.15s, color 0.15s`)
    - All components must consume tokens — no hard-coded colour values
    - _Requirements: 13.2, 13.3, 13.4_
  - [-] 12.2 Style all four widget cards using token-based colours, borders, and surfaces
    - Apply `background: var(--color-surface)`, `color: var(--color-text)`, `border: 1px solid var(--color-border)` to widget containers
    - Style input fields, buttons, and anchors using the same tokens
    - _Requirements: 13.3, 13.4_

- [ ] 13. Implement responsive CSS layout in `css/style.css`
  - [-] 13.1 Write mobile-first base layout (single column, fluid units, min touch targets)
    - `body` uses CSS Grid or Flexbox column layout by default
    - All font sizes use `rem`; spacing uses `rem` or `%`; no fixed `px` widths wider than the viewport
    - Interactive elements: `min-height: 44px; min-width: 44px` for all buttons and inputs on narrow viewports
    - No horizontal overflow at 320 px width
    - _Requirements: 14.1, 14.3, 14.4, 14.6_
  - [~] 13.2 Write desktop breakpoint layout (≥ 768 px, 2+ column grid)
    - `@media (min-width: 768px)` block switches body to a multi-column grid placing widgets side-by-side
    - Layout reflows within 100 ms on viewport resize (pure CSS — no JS resize listener needed)
    - _Requirements: 14.2, 14.5_

- [ ] 14. Implement accessibility attributes across HTML and JS-rendered DOM
  - [~] 14.1 Add ARIA labels, roles, and keyboard support to all interactive elements in `index.html` and `js/script.js`
    - Theme toggle button: `aria-label="Toggle dark mode"` (or dynamic label reflecting current state)
    - Timer buttons: `aria-label="Start timer"`, `aria-label="Stop timer"`, `aria-label="Reset timer"`
    - Completion toggle checkboxes: `aria-label="Mark task complete"` / `"Mark task incomplete"` (dynamic)
    - Edit and Delete task buttons: `aria-label="Edit task: [text]"`, `aria-label="Delete task: [text]"`
    - Delete link buttons: `aria-label="Delete link: [label]"`
    - Ensure Enter key submits name form, add-task form, and add-link form
    - Ensure Escape key exits task edit mode
    - _Requirements: (accessibility — cross-cutting)_
  - [ ]* 14.2 Write accessibility smoke tests
    - Test: all interactive elements in rendered DOM have non-empty accessible names (via `aria-label` or visible text content)
    - Test: pressing Enter on the task input adds a task
    - Test: pressing Escape while in edit mode cancels the edit
    - _Requirements: (accessibility — cross-cutting)_

- [~] 15. Checkpoint — ensure full application wires together
  - Ensure all tests written so far pass; manually verify theme toggle, clock tick, add/edit/delete task, add/delete link, and timer start/stop/reset. Ask the user if questions arise.

- [ ] 16. Set up Vitest + fast-check + @testing-library/dom test environment
  - [~] 16.1 Create `package.json` with Vitest, fast-check, and @testing-library/dom as devDependencies; configure Vitest to use jsdom environment
    - `package.json` `"test"` script: `"vitest --run"`
    - `vitest.config.js` (or inline config): `environment: "jsdom"`, `globals: true`
    - Create `tests/` directory with `unit.test.js`, `property.test.js`, and `integration.test.js`
    - _Requirements: (test infrastructure)_

- [ ] 17. Write all remaining integration tests in `tests/integration.test.js`
  - [ ]* 17.1 Write integration test: add task → DOM update and localStorage write
    - Load `initApp()` with mocked localStorage; fire add-task form submit; assert task appears in `#task-list` and `localStorage.setItem` called with correct JSON
    - _Requirements: 4.2, 4.7, 8.1, 8.3_
  - [ ]* 17.2 Write integration test: add duplicate task → rejection message appears
    - Pre-populate `AppState.tasks`; submit same text; assert error message visible and task list unchanged
    - _Requirements: 4.5_
  - [ ]* 17.3 Write integration test: edit task → updated text in DOM and storage
    - Enter edit mode; change text; confirm; assert DOM and storage reflect new text
    - _Requirements: 5.1, 5.4, 5.8_
  - [ ]* 17.4 Write integration test: delete last task → empty-state message
    - Add one task then delete it; assert `#task-list` shows empty-state message
    - _Requirements: 6.5_
  - [ ]* 17.5 Write integration test: toggle task complete → strikethrough class and storage
    - Click completion toggle; assert task has strikethrough styling and storage updated; toggle again → reverts
    - _Requirements: 7.2, 7.3, 7.4_
  - [ ]* 17.6 Write integration test: add link → anchor has security attributes
    - Submit add-link form; assert rendered anchor has `target="_blank"` and `rel="noopener noreferrer"`
    - _Requirements: 11.2_
  - [ ]* 17.7 Write integration test: theme toggle → data-theme attribute and storage
    - Click toggle; assert `document.documentElement.dataset.theme === "dark"`; assert storage updated
    - _Requirements: 13.2, 13.5_
  - [ ]* 17.8 Write integration test: page load with pre-populated localStorage restores all widget state
    - Set localStorage with tasks, quickLinks, userName, theme; call `initApp()`; assert all widgets render saved data
    - _Requirements: 2.7, 8.1, 12.1, 13.6_
  - [ ]* 17.9 Write integration test: timer start → tick × 3 → stop → resume → reset cycle
    - Use fake timers; assert display updates correctly at each step and button states match state machine
    - _Requirements: 3.2, 3.3, 3.4, 3.9_
  - [ ]* 17.10 Write integration test: timer ticks to 00:00 → completion indicator shown
    - Advance fake timer to 1500 ticks; assert completion indicator visible; assert it remains visible for ≥ 3 s
    - _Requirements: 3.6_
  - [ ]* 17.11 Write integration test: localStorage unavailable → error banner appears, no uncaught exception
    - Mock `localStorage.setItem` to throw; mutate a task; assert `storage-error` banner visible and no uncaught exception
    - _Requirements: 6.4, 7.5, 9.7, 10.4, 13.9_

- [~] 18. Final checkpoint — full test suite passes
  - Run `npm test` (Vitest --run); ensure all unit, property, and integration tests pass. Ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP build
- Each task references specific requirements for traceability
- All 12 correctness properties defined in the design document have corresponding property-based test sub-tasks
- Checkpoints (tasks 7, 10, 15, 18) are natural integration points to verify accumulated work before moving on
- The test environment (task 16) must be set up before executing any test sub-task
- `package.json` is only needed for the test suite — the app itself has zero runtime dependencies and runs as static files

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["2.1", "2.2"] },
    { "id": 2, "tasks": ["2.3", "3.1", "4.1"] },
    { "id": 3, "tasks": ["3.2", "4.2", "4.3", "4.4", "4.5", "6.1"] },
    { "id": 4, "tasks": ["5.1", "6.2", "6.3", "8.1"] },
    { "id": 5, "tasks": ["5.2", "6.4", "8.2", "8.3", "8.4", "8.5", "8.6"] },
    { "id": 6, "tasks": ["9.1", "11.1", "12.1"] },
    { "id": 7, "tasks": ["9.2", "9.3", "11.2", "11.3", "12.2"] },
    { "id": 8, "tasks": ["11.4", "11.5", "13.1"] },
    { "id": 9, "tasks": ["13.2", "14.1"] },
    { "id": 10, "tasks": ["14.2", "16.1"] },
    { "id": 11, "tasks": ["17.1", "17.2", "17.3", "17.4", "17.5", "17.6", "17.7", "17.8", "17.9", "17.10", "17.11"] }
  ]
}
```
