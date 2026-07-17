# Design Document

## Feature: todo-life-dashboard

---

## Overview

The To-Do Life Dashboard is a single-page, zero-dependency web application built with HTML, CSS, and vanilla JavaScript. It runs entirely in the browser; all user data is persisted through the `localStorage` API. No build step, bundler, or server is required.

The application is composed of four functional widgets arranged in a responsive grid:

1. **Greeting Widget** — shows the user's name, current date/time, and a time-of-day greeting.
2. **Focus Timer** — a Pomodoro-style 25-minute countdown with start, stop, and reset controls.
3. **To-Do Manager** — full task CRUD (add, edit, complete, delete) with duplicate prevention.
4. **Quick Links** — a user-maintained bookmark launcher that opens URLs in new tabs.

A global theme toggle switches between light and dark colour schemes, and the chosen theme is persisted across sessions.

### Design Goals

- **Zero runtime dependencies**: everything ships as static files (`index.html`, `css/style.css`, `js/script.js`).
- **Progressive enhancement**: the HTML skeleton is meaningful without JavaScript; JS layers on interactivity.
- **Predictable state**: a single `AppState` object holds all in-memory data; `localStorage` is the only persistence layer.
- **Accessibility**: all interactive elements have ARIA labels, keyboard support, and sufficient colour contrast in both themes.

---

## Architecture

The application follows a **Model → DOM** rendering pattern (no virtual DOM):

```
┌─────────────────────────────────────────────────────┐
│                      index.html                     │
│   Static skeleton, semantic HTML, CSS custom props  │
└─────────────┬───────────────────────────────────────┘
              │  loads
              ▼
┌─────────────────────────────────────────────────────┐
│                     js/script.js                    │
│                                                     │
│  ┌──────────────┐   ┌──────────────────────────┐   │
│  │  AppState    │   │  StorageService           │   │
│  │  (in-memory) │◄──│  (localStorage adapter)   │   │
│  └──────┬───────┘   └──────────────────────────┘   │
│         │ mutation                                   │
│         ▼                                           │
│  ┌──────────────────────────────────────────────┐  │
│  │            Render Functions                  │  │
│  │  renderGreeting()   renderTimer()             │  │
│  │  renderTasks()      renderLinks()             │  │
│  └──────────────────────────────────────────────┘  │
│         │ DOM writes                                │
│         ▼                                           │
│  ┌──────────────────────────────────────────────┐  │
│  │   Live DOM  (index.html sections)            │  │
│  └──────────────────────────────────────────────┘  │
│                                                     │
│  ┌──────────────────────────────────────────────┐  │
│  │   Event Handlers (delegated on containers)   │  │
│  └──────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────┘
```

### Data Flow

1. On page load, `StorageService.loadAll()` reads from `localStorage` and populates `AppState`.
2. Event handlers mutate `AppState` then call the relevant render function and `StorageService.save(key, value)`.
3. Render functions do a full re-render of their widget's container — no partial DOM patching.
4. The clock tick (`setInterval`, 1 s) updates only the time/greeting DOM nodes (not the full widget).

### Module Organisation (single file)

`js/script.js` is structured into clearly-commented sections:

```
// === CONSTANTS ===
// === HELPERS ===
// === STORAGE SERVICE ===
// === APP STATE ===
// === GREETING WIDGET ===
// === FOCUS TIMER ===
// === TODO MANAGER ===
// === QUICK LINKS ===
// === THEME ===
// === INIT ===
```

---

## Components and Interfaces

### 1. StorageService

A thin adapter around `localStorage` that centralises all reads and writes. It is the only part of the application that touches `localStorage`.

```javascript
StorageService = {
  load(key, fallback),        // returns parsed value or fallback
  save(key, value),           // serialises value to JSON; swallows QuotaExceededError
  loadAll(),                  // returns { tasks, quickLinks, userName, theme }
}
```

- `load(key, fallback)` — wraps `JSON.parse(localStorage.getItem(key))` in a try/catch. On any error, logs a warning and returns `fallback`.
- `save(key, value)` — wraps `localStorage.setItem(key, JSON.stringify(value))` in a try/catch. On `QuotaExceededError` or any other error, dispatches a custom `storage-error` DOM event that widgets listen to for showing error messages.
- Keys used: `tasks`, `quick_links`, `user_name`, `theme` — no others.

### 2. AppState

A plain JavaScript object that is the single source of truth for all in-memory state.

```javascript
AppState = {
  tasks: Task[],          // ordered array of task objects
  quickLinks: Link[],     // ordered array of link objects
  userName: string,       // "" when not set
  theme: "light" | "dark",
  timer: TimerState,      // ephemeral; never persisted
}
```

`AppState` is never exported; all mutations happen through dedicated functions defined in each widget section.

### 3. Greeting Widget

**DOM target**: `#greeting-widget`

**Functions**:
```javascript
initGreeting()         // reads userName, starts clock interval
renderGreeting()       // updates #greeting-text, #date-display
startClock()           // setInterval(updateClock, 1000)
updateClock()          // writes to #time-display; handles unavailable time
getGreetingPrefix(hour) // pure function: hour (0-23) → string prefix
formatDate(date)        // pure function: Date → "Weekday, Month DD, YYYY"
formatTime(date)        // pure function: Date → "HH:MM:SS"
handleNameSubmit(e)    // validates and saves user name
```

**Name validation rules** (enforced before any DOM or storage update):
- Length: 1–50 characters after trimming.
- Empty or whitespace-only → reject.
- Exceeds 50 characters → reject.

### 4. Focus Timer

**DOM target**: `#timer-widget`

**State** (in `AppState.timer`):
```javascript
TimerState = {
  remaining: number,    // seconds remaining (starts at 1500)
  status: "idle" | "running" | "paused" | "done",
  intervalId: number | null,
}
```

**Functions**:
```javascript
initTimer()
renderTimer()          // updates display and button disabled states
startTimer()
stopTimer()
resetTimer()
tickTimer()            // called each second by interval
formatTimerDisplay(seconds) // pure: number → "MM:SS"
```

**Button enable/disable logic** (per requirement 3):

| Status  | Start | Stop | Reset |
|---------|-------|------|-------|
| idle    | ✅    | ❌   | ❌    |
| running | ❌    | ✅   | ✅    |
| paused  | ✅    | ❌   | ✅    |
| done    | ✅    | ❌   | ✅    |

### 5. Todo Manager

**DOM target**: `#todo-widget`

**Functions**:
```javascript
initTodos()
renderTasks()           // full re-render of #task-list
handleAddTask(e)        // validates input; calls addTask()
addTask(description)    // mutates AppState.tasks; saves; re-renders
editTask(id, newText)   // validates; mutates; saves; re-renders
deleteTask(id)          // mutates; saves; re-renders
toggleTask(id)          // flips completion; saves; re-renders
enterEditMode(id)       // replaces display row with input row
exitEditMode(id, save)  // saves or discards; re-renders
isDuplicateTask(text, excludeId?) // pure: checks AppState.tasks
generateId()            // returns Date.now() + random 6-char alphanum
```

**Validation rules**:
- Add: trimmed length 1–200; not a duplicate of an existing incomplete task.
- Edit: trimmed length 1–200; not a duplicate of another existing incomplete task (excluding self).
- Duplicate check: trim + lowercase normalisation.

### 6. Quick Links Manager

**DOM target**: `#links-widget`

**Functions**:
```javascript
initLinks()
renderLinks()
handleAddLink(e)        // validates label + URL; calls addLink()
addLink(label, url)     // normalises URL; checks duplicate; saves; re-renders
deleteLink(id)          // mutates; saves; re-renders
openLink(url)           // rendered as <a target="_blank" rel="noopener noreferrer">
normaliseUrl(url)       // pure: prepends "https://" if no http/https scheme
isDuplicateUrl(url)     // pure: case-insensitive comparison after normalisation
```

### 7. Theme Controller

**Functions**:
```javascript
initTheme()             // reads stored theme, applies before first paint
applyTheme(theme)       // sets data-theme attribute on <html>
toggleTheme()           // flips and persists
```

Theme is applied via a `data-theme="dark"` attribute on `<html>`. All colour tokens are CSS custom properties scoped to `:root` (light) and `[data-theme="dark"]` (dark).

---

## Data Models

### Task

```javascript
{
  id:        string,   // Date.now() + 6-char random alphanum, e.g. "1752825600000_a3Bc9x"
  text:      string,   // 1–200 characters (trimmed at write time)
  completed: boolean,  // default false
}
```

Stored under `localStorage` key `tasks` as a JSON array.

### Link

```javascript
{
  id:    string,   // same generation scheme as Task.id
  label: string,   // 1–30 characters
  url:   string,   // 1–2048 characters; always http:// or https:// after normalisation
}
```

Stored under `localStorage` key `quick_links` as a JSON array.

### Persisted Keys Summary

| Key           | Type          | Default  | Written by           |
|---------------|---------------|----------|----------------------|
| `tasks`       | JSON array    | `[]`     | Todo Manager         |
| `quick_links` | JSON array    | `[]`     | Quick Links Manager  |
| `user_name`   | JSON string   | `""`     | Greeting Widget      |
| `theme`       | JSON string   | `"light"`| Theme Controller     |

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

The following properties cover the pure-function and data-transformation logic in this application. UI rendering, side-effect operations (DOM writes, `localStorage` writes), and browser event handling are tested via example-based and integration tests instead.

**Property Reflection Notes:**
- Requirements 1.4–1.7 all test the same `getGreetingPrefix(hour)` function and are consolidated into Property 1.
- Requirements 4.5 and 5.6 both exercise `isDuplicateTask`; they are consolidated into Property 6.
- Requirements 8.2, 12.2, 15.2, 15.3 all concern data serialisation fidelity; they are consolidated into Property 7.
- Requirements 2.3/2.4 and 4.4/4.6 each test a single validator function; they are kept as distinct properties (Property 9 and Property 10) because the length limits differ.
- Requirement 7.3 (toggle round-trip) and Requirement 11.2 (link anchor attributes) are each unique and are added as Properties 11 and 12.

---

### Property 1: Greeting prefix total coverage

*For any* integer hour in the range 0–23, `getGreetingPrefix(hour)` SHALL return exactly one of "Good Morning", "Good Afternoon", "Good Evening", or "Good Night" — no other value and never null or undefined.

**Validates: Requirements 1.4, 1.5, 1.6, 1.7**

---

### Property 2: Time format correctness

*For any* valid `Date` object, `formatTime(date)` SHALL return a string matching the pattern `HH:MM:SS` where HH ∈ [00–23], MM ∈ [00–59], SS ∈ [00–59], each zero-padded to exactly two digits, and the decoded values match the date's actual hours, minutes, and seconds.

**Validates: Requirements 1.2**

---

### Property 3: Date format correctness

*For any* valid `Date` object, `formatDate(date)` SHALL return a string in the form "Weekday, Month DD, YYYY" where Weekday and Month are valid English calendar words, DD is a zero-padded two-digit day, and YYYY is a four-digit year matching the date.

**Validates: Requirements 1.1**

---

### Property 4: Timer display format and value correctness

*For any* integer number of seconds in the range 0–1500, `formatTimerDisplay(seconds)` SHALL return a string matching `MM:SS` where MM and SS are zero-padded to two digits and (MM × 60 + SS) equals the input seconds exactly.

**Validates: Requirements 3.1, 3.3**

---

### Property 5: URL normalisation idempotence

*For any* string used as a URL, `normaliseUrl(normaliseUrl(url))` SHALL equal `normaliseUrl(url)` — applying the function a second time never changes the result.

**Validates: Requirements 9.4**

---

### Property 6: Duplicate detection consistency

*For any* task list and any candidate task text, if `isDuplicateTask(text, list)` returns `true` then no incomplete task can be added with that text; if it returns `false` then adding an unrelated task (with a different normalised text) does not change the result. The same consistency holds for `isDuplicateUrl(url, list)` over the links list.

**Validates: Requirements 4.5, 5.6, 9.5**

---

### Property 7: Storage serialisation round-trip

*For any* application state containing a tasks array, a quickLinks array, a userName string, and a theme string, serialising each value to JSON and immediately deserialising it SHALL produce a value deeply equal to the original, preserving all field names, types, and nested structures.

**Validates: Requirements 8.2, 12.2, 15.2, 15.3**

---

### Property 8: Generated ID uniqueness

*For any* sequence of N calls to `generateId()` within a single session, all N returned identifiers SHALL be distinct (no two equal).

**Validates: Requirements 15.4**

---

### Property 9: User name validation boundary

*For any* string, `validateUserName(string)` SHALL return `true` if and only if the string's trimmed length is in the inclusive range [1, 50]; it SHALL return `false` for all other inputs including empty strings and strings whose trimmed length exceeds 50.

**Validates: Requirements 2.1, 2.3, 2.4**

---

### Property 10: Task text validation boundary

*For any* string, `validateTaskText(string)` SHALL return `true` if and only if the string's trimmed length is in the inclusive range [1, 200]; it SHALL return `false` for all other inputs including whitespace-only strings and strings whose trimmed length exceeds 200.

**Validates: Requirements 4.1, 4.4, 4.6, 5.4, 5.5**

---

### Property 11: Completion toggle round-trip

*For any* task in the list, toggling its completion state twice in succession SHALL leave the task in its original completion state — toggle is its own inverse.

**Validates: Requirements 7.2, 7.3**

---

### Property 12: Link anchor security attributes

*For any* link rendered into the DOM, the resulting anchor element SHALL have both `target="_blank"` and `rel="noopener noreferrer"` as attributes, regardless of the link's label or URL content.

**Validates: Requirements 11.2**

---

## Error Handling

### localStorage Unavailability

`StorageService.save()` wraps every write in a try/catch. On failure it dispatches a custom `storage-error` event on `document`. Each widget registers a listener for this event and shows a dismissable inline error banner ("Could not save. Storage may be full or unavailable.").

The in-memory `AppState` is never rolled back on a save failure — the user can continue working in the session; data may not be persisted.

On `StorageService.load()` failures, the fallback value is used silently (no user-visible error, since the app simply starts fresh).

### Invalid Stored Data

At load time, `StorageService.loadAll()` validates each key:
- `tasks` and `quick_links` must be arrays; otherwise `[]` is used.
- `user_name` must be a string; otherwise `""` is used.
- `theme` must be `"light"` or `"dark"`; otherwise `"light"` is used.

No uncaught exception is thrown regardless of what is in `localStorage`.

### Timer Edge Cases

- If `startTimer()` is called while `status === "running"`, it is a no-op (the Start button is disabled in this state anyway).
- `tickTimer()` guards against `remaining` going below 0.

### Link Edge Cases

- Links with an empty or missing `url` are rendered with a visual error indicator and their anchor `href` is set to `"#"` with a `click` handler that returns `false` — no new tab is opened.

### Time Unavailability

`updateClock()` wraps `new Date()` in a try/catch. If the date object is invalid (`isNaN(date.getTime())`), the time display is set to "Time unavailable" and the greeting prefix is hidden.

---

## Testing Strategy

### Overview

The application is tested at two levels:

1. **Unit tests** — pure functions that have no side effects (formatters, validators, ID generation, duplicate detection).
2. **Property-based tests** — universal properties across many generated inputs for the same pure functions.
3. **Integration / example-based tests** — DOM interactions, `localStorage` reads/writes, timer behaviour, and event-driven flows are tested with concrete examples using a DOM testing library.

### Test Environment

- **Test runner**: [Vitest](https://vitest.dev/) (zero-config, browser-environment support via `jsdom`).
- **Property-based testing library**: [fast-check](https://fast-check.dev/) — a mature JavaScript PBT library that generates random inputs and shrinks counterexamples.
- **DOM testing**: [@testing-library/dom](https://testing-library.com/docs/dom-testing-library/intro/) for integration tests.

### Unit Tests (example-based)

| Area | Tests |
|------|-------|
| `getGreetingPrefix` | specific hours at boundaries (0, 5, 11, 12, 16, 17, 20, 21, 23) |
| `formatTime` | midnight, noon, 23:59:59 |
| `formatDate` | known dates with expected output |
| `formatTimerDisplay` | 0, 60, 1500 seconds |
| `normaliseUrl` | already-https, http, no-scheme, mixed-case scheme |
| `isDuplicateTask` | exact match, case-insensitive, whitespace, no match |
| `validateUserName` | empty, 1 char, 50 chars, 51 chars, whitespace-only |
| `validateTaskText` | empty, 1 char, 200 chars, 201 chars, whitespace-only |
| Timer state machine | all valid transitions, disabled button states |
| StorageService fallbacks | invalid JSON, wrong type, absent key |

### Property-Based Tests

Each property-based test uses `fast-check` with a minimum of **100 iterations** per property.

| Property | Generator | Assertion |
|----------|-----------|-----------|
| P1: Greeting prefix total coverage | `fc.integer({ min: 0, max: 23 })` | result ∈ {"Good Morning", "Good Afternoon", "Good Evening", "Good Night"} |
| P2: Time format correctness | `fc.date()` | output matches `/^\d{2}:\d{2}:\d{2}$/`; parts decode to original h/m/s |
| P3: Date format correctness | `fc.date()` | output matches weekday+month+day+year pattern; year matches |
| P4: Timer display format and value | `fc.integer({ min: 0, max: 1500 })` | output matches `/^\d{2}:\d{2}$/`; MM*60+SS === input |
| P5: URL normalisation idempotence | `fc.webUrl()` + `fc.string()` | `normaliseUrl(normaliseUrl(u)) === normaliseUrl(u)` |
| P6: Duplicate detection consistency | `fc.array(taskRecord)` + `fc.string()` | result stable across unrelated list mutations; same for URL |
| P7: Storage serialisation round-trip | `fc.record({ tasks: fc.array(taskRecord), quickLinks: fc.array(linkRecord), userName: fc.string(), theme: fc.constantFrom("light","dark") })` | deep equality after JSON.stringify → JSON.parse |
| P8: Generated ID uniqueness | repeat `generateId()` 200 times | `new Set(ids).size === 200` |
| P9: User name validation boundary | `fc.string()` | `validateUserName(s) === (s.trim().length >= 1 && s.trim().length <= 50)` |
| P10: Task text validation boundary | `fc.string()` | `validateTaskText(s) === (s.trim().length >= 1 && s.trim().length <= 200)` |
| P11: Completion toggle round-trip | `fc.record({ id: fc.string(), text: fc.string(), completed: fc.boolean() })` | `toggleTask(toggleTask(task)).completed === task.completed` |
| P12: Link anchor security attributes | `fc.record({ label: fc.string(), url: fc.webUrl() })` | rendered anchor has `target="_blank"` and `rel="noopener noreferrer"` |

Tag format for each property-based test:
```
// Feature: todo-life-dashboard, Property N: <property_text>
```

### Integration Tests (example-based)

Integration tests run in a `jsdom` environment and test complete user flows:

- Adding a task → verifying DOM update + `localStorage` write.
- Adding a duplicate task → verifying rejection message appears.
- Editing a task → verifying updated text in DOM and storage.
- Deleting the last task → verifying empty-state message.
- Toggling a task complete → verifying strikethrough class and storage.
- Adding a link → verifying anchor attributes (`target="_blank"`, `rel="noopener noreferrer"`).
- Theme toggle → verifying `data-theme` attribute change and storage write.
- Page load with pre-populated `localStorage` → verifying all widgets restore state.
- Timer: start → tick × 3 → stop → resume → reset cycle.
- Timer: tick to 00:00 → verifying completion indicator shown for ≥ 3 s.
- `localStorage` unavailable (mock throws) → verifying error banner appears, no uncaught exception.

### Accessibility Smoke Tests

- All interactive elements have accessible names (via `aria-label` or visible text).
- Colour contrast meets WCAG 2.1 AA in both light and dark themes (verified via manual audit or automated tooling such as axe-core).
- All form submissions work via keyboard alone (Enter key, Tab navigation).

---
