# Design Document — Life Dashboard

## Overview

The Life Dashboard is a zero-dependency, single-page web application delivered as three plain files. It runs entirely in the browser — including when opened via the `file://` protocol — with no build step, no server, and no network requests after the page loads. All persistent state lives in `localStorage`.

The four widgets (Greeting, Focus Timer, To-Do List, Quick Links) are each self-contained modules written in Vanilla JavaScript. They share a thin persistence layer and a CSS layout grid, but have no cross-widget dependencies at the logic level.

### Goals

- Work offline and via `file://` without modification.
- No external dependencies (no CDN, no npm, no frameworks).
- WCAG AA contrast for all text/background pairings.
- Responsive layout: single-column ≤768 px, multi-column 769 px–1920 px.
- All persistent data survives page reload via `localStorage`.

---

## Architecture

### File Structure

```
project-root/
├── index.html          ← Single HTML entry point
├── css/
│   └── style.css       ← All styles (layout, theme, widget-specific)
└── js/
    └── app.js          ← All JavaScript (modules via IIFE namespaces)
```

The JavaScript file uses the **Immediately Invoked Function Expression (IIFE) module pattern** to create isolated namespaces without ES modules (which require a server for `file://` due to CORS restrictions on `type="module"`).

### Module Boundaries

```
app.js
├── StorageModule       — read/write/safe-parse for localStorage
├── GreetingModule      — time/date display and greeting logic
├── TimerModule         — countdown state machine + Web Audio alert
├── TaskModule          — to-do CRUD, validation, and DOM rendering
└── LinkModule          — quick-links CRUD, validation, and DOM rendering
```

Each module is an IIFE that exposes an `init()` function. The bottom of `app.js` calls all four `init()` functions after `DOMContentLoaded`.

### Initialization Sequence

```mermaid
sequenceDiagram
    participant Browser
    participant app.js
    participant StorageModule
    participant GreetingModule
    participant TimerModule
    participant TaskModule
    participant LinkModule

    Browser->>app.js: DOMContentLoaded
    app.js->>GreetingModule: init()
    GreetingModule-->>Browser: setInterval (1 s tick)
    app.js->>TimerModule: init()
    TimerModule-->>Browser: render idle state (25:00)
    app.js->>TaskModule: init()
    TaskModule->>StorageModule: load("life_dashboard_tasks")
    StorageModule-->>TaskModule: Task[]
    TaskModule-->>Browser: render task list
    app.js->>LinkModule: init()
    LinkModule->>StorageModule: load("life_dashboard_links")
    StorageModule-->>LinkModule: Link[]
    LinkModule-->>Browser: render link buttons
```

---

## Components and Interfaces

### 1. StorageModule

The sole interface to `localStorage`. All other modules must go through this module for persistence.

**Public API:**

```javascript
StorageModule.save(key, data)
// Serializes `data` to JSON and writes to localStorage[key].
// On QuotaExceededError or SecurityError: logs warning, returns false.
// Returns true on success.

StorageModule.load(key)
// Reads localStorage[key], parses JSON, and returns the result.
// Returns null if key is absent.
// Returns null and logs console.error if JSON.parse throws.
```

**Key constants (defined in StorageModule):**

```javascript
const KEYS = {
  TASKS: "life_dashboard_tasks",
  LINKS: "life_dashboard_links"
};
```

---

### 2. GreetingModule

Owns the `#greeting-widget` DOM section. Sets up a `setInterval` on `init()` that fires every 1000 ms.

**Public API:**

```javascript
GreetingModule.init()
// Binds DOM refs, calls tick() immediately, then every 1 s.

GreetingModule.formatTime(date)   // → "HH:MM" (exported for testing)
GreetingModule.formatDate(date)   // → "Day, Month DD YYYY" (exported)
GreetingModule.getGreeting(hour)  // → greeting string (exported)
```

**DOM targets:**

| Selector | Content |
|---|---|
| `#greeting-time` | HH:MM clock |
| `#greeting-date` | Full date string |
| `#greeting-message` | "Good Morning / Afternoon / Evening / Night" |

**Greeting rules (implemented as a pure function):**

| Hour range | Greeting |
|---|---|
| 05 – 11 | "Good Morning" |
| 12 – 17 | "Good Afternoon" |
| 18 – 20 | "Good Evening" |
| 21 – 23, 00 – 04 | "Good Night" |

---

### 3. TimerModule

Owns the `#timer-widget` DOM section. The timer is a state machine with three states.

**State machine:**

```mermaid
stateDiagram-v2
    [*] --> idle : init (1500 s)
    idle --> running : start()
    running --> paused : stop()
    paused --> running : start()
    running --> idle : reset() | tick reaches 0
    paused --> idle : reset()
    idle --> idle : reset() [no-op guard]
```

**Internal state object:**

```javascript
{
  remaining: 1500,      // seconds remaining
  status: "idle",       // "idle" | "running" | "paused"
  intervalId: null      // setInterval handle
}
```

**Public API:**

```javascript
TimerModule.init()
TimerModule.start()
TimerModule.stop()
TimerModule.reset()
TimerModule.formatTime(seconds)   // → "MM:SS" (exported for testing)
```

**Completion handler** (called when `remaining` reaches 0):
1. Clears `intervalId`.
2. Sets `status = "idle"`.
3. Shows `#timer-notification` (hidden by default via CSS `display:none`).
4. Calls `playAlert()`.

**Web Audio alert (`playAlert()`):**

```javascript
function playAlert() {
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.type = "sine";
  osc.frequency.value = 880;       // A5 — clearly audible
  gain.gain.setValueAtTime(0.4, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.5);
  osc.start(ctx.currentTime);
  osc.stop(ctx.currentTime + 1.5);
}
```

This approach creates and discards the `AudioContext` per alert, which is correct for single-use beeps and avoids the "user gesture required" issue because the alert is always triggered by the natural end of a countdown that the user started via a button click (fulfilling the gesture requirement).

**DOM targets:**

| Selector | Content |
|---|---|
| `#timer-display` | MM:SS countdown |
| `#timer-notification` | "Session complete!" banner |
| `#btn-start` | Start button |
| `#btn-stop` | Stop button |
| `#btn-reset` | Reset button |

---

### 4. TaskModule

Owns the `#task-widget` DOM section. Manages an in-memory `tasks` array that mirrors `localStorage`.

**Public API:**

```javascript
TaskModule.init()
TaskModule.addTask(text)           // validates, creates Task, saves, re-renders
TaskModule.deleteTask(id)
TaskModule.toggleTask(id)
TaskModule.startEdit(id)
TaskModule.saveEdit(id, newText)   // validates, updates Task, saves, re-renders
TaskModule.render()                // full re-render from in-memory array
```

**DOM targets:**

| Selector | Content |
|---|---|
| `#task-input` | Text input for new task |
| `#btn-add-task` | Add button |
| `#task-error` | Inline validation message |
| `#task-list` | `<ul>` container for task items |

**Task item DOM structure (generated per task):**

```html
<li data-id="{task.id}">
  <input type="checkbox" class="task-toggle" aria-label="Toggle task">
  <span class="task-text">Task text</span>         <!-- display mode -->
  <!-- OR in edit mode: -->
  <input type="text" class="task-edit-input" value="Task text">
  <button class="btn-save-edit">Save</button>
  <span class="task-edit-error" hidden></span>
  <!-- end edit mode -->
  <button class="btn-edit-task" aria-label="Edit task">✏️</button>
  <button class="btn-delete-task" aria-label="Delete task">🗑️</button>
</li>
```

Event delegation is used on `#task-list` for all button clicks and checkbox changes, keyed on `data-id`.

---

### 5. LinkModule

Owns the `#links-widget` DOM section. Manages an in-memory `links` array.

**Public API:**

```javascript
LinkModule.init()
LinkModule.addLink(label, url)     // validates, normalizes URL, saves, re-renders
LinkModule.deleteLink(id)
LinkModule.render()
```

**DOM targets:**

| Selector | Content |
|---|---|
| `#link-label-input` | Text input for link label |
| `#link-url-input` | Text input for link URL |
| `#btn-add-link` | Add button |
| `#link-error` | Inline validation message |
| `#links-container` | Container for link buttons |

**Link button DOM structure:**

```html
<div class="link-item" data-id="{link.id}">
  <a href="{link.url}" target="_blank" rel="noopener noreferrer"
     class="link-btn">{link.label}</a>
  <button class="btn-delete-link" aria-label="Delete link">✕</button>
</div>
```

**URL normalization logic:**

```javascript
function normalizeUrl(url) {
  const trimmed = url.trim();
  if (/^https?:\/\/.+/.test(trimmed)) return trimmed;
  return "https://" + trimmed;
}
```

**Validation rules:**

1. `label.trim()` must be non-empty.
2. `url.trim()` must be non-empty (after which normalization is applied).
3. Link count must be < 20 before adding.

---

## Data Models

### Task

```javascript
/**
 * @typedef {Object} Task
 * @property {number}  id        - Unique identifier: Date.now() at creation time
 * @property {string}  text      - Trimmed task description (non-empty)
 * @property {boolean} completed - Whether the task has been marked done
 */
```

Example:
```json
{
  "id": 1718438400000,
  "text": "Review pull request",
  "completed": false
}
```

### Link

```javascript
/**
 * @typedef {Object} Link
 * @property {number} id    - Unique identifier: Date.now() at creation time
 * @property {string} label - Display text for the button (non-empty)
 * @property {string} url   - Fully-qualified URL starting with http:// or https://
 */
```

Example:
```json
{
  "id": 1718438401000,
  "label": "GitHub",
  "url": "https://github.com"
}
```

### localStorage Layout

```
localStorage
├── "life_dashboard_tasks"  → JSON string of Task[]
└── "life_dashboard_links"  → JSON string of Link[]
```

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

The following properties are derived from acceptance criteria that are amenable to property-based testing. The recommended library is **fast-check** (loaded via CDN in test files only, never in the production app). Each property should be run with a minimum of 100 iterations.

---

### Property 1: Time formatting is always HH:MM

*For any* `Date` object with any valid hour (0–23) and minute (0–59) value, `GreetingModule.formatTime(date)` SHALL return a string matching exactly `"HH:MM"` with zero-padded two-digit hour and two-digit minute.

**Validates: Requirements 1.1**

---

### Property 2: Date formatting always produces the correct structure

*For any* `Date` object, `GreetingModule.formatDate(date)` SHALL return a string whose day-of-week, month name, day-of-month, and full year match the components of the input `Date`.

**Validates: Requirements 1.2**

---

### Property 3: Greeting covers every hour exactly once

*For any* integer hour in the range 0–23, `GreetingModule.getGreeting(hour)` SHALL return exactly one of `["Good Morning", "Good Afternoon", "Good Evening", "Good Night"]`, and the mapping SHALL be consistent with the ranges defined in Requirements 1.3–1.6 (Morning: 5–11, Afternoon: 12–17, Evening: 18–20, Night: 0–4 and 21–23).

**Validates: Requirements 1.3, 1.4, 1.5, 1.6**

---

### Property 4: Timer display is always MM:SS

*For any* integer number of seconds in the range 0–1500, `TimerModule.formatTime(seconds)` SHALL return a string matching `"MM:SS"` with correctly computed, zero-padded minutes and seconds.

**Validates: Requirements 2.3**

---

### Property 5: Reset always returns to canonical idle state

*For any* timer state in `{idle, running, paused}` and any remaining-seconds value, calling `TimerModule.reset()` SHALL result in `remaining === 1500` and `status === "idle"`.

**Validates: Requirements 2.5**

---

### Property 6: Adding a valid task grows the task list by exactly one

*For any* task list of arbitrary length and any non-empty, non-whitespace-only string, calling `TaskModule.addTask(text)` SHALL increase the task count by exactly 1, and the new task SHALL have `completed === false` and `text` equal to the trimmed input.

**Validates: Requirements 3.1**

---

### Property 7: Whitespace-only task text is always rejected

*For any* string composed entirely of whitespace characters (space, tab, newline, etc.), calling `TaskModule.addTask(text)` SHALL leave the task list unchanged and return a validation error.

**Validates: Requirements 3.2**

---

### Property 8: Task edit trims whitespace from saved text

*For any* task and any valid non-whitespace-only string with arbitrary surrounding whitespace, calling `TaskModule.saveEdit(id, text)` SHALL store `text.trim()` as the task's new text.

**Validates: Requirements 3.4**

---

### Property 9: Whitespace-only edit is always rejected, preserving original text

*For any* existing task with text `T` and any whitespace-only edit string, calling `TaskModule.saveEdit(id, whitespaceString)` SHALL leave the task's text unchanged as `T`.

**Validates: Requirements 3.5**

---

### Property 10: Completion toggle is a round-trip (involution)

*For any* task with completion status `S`, toggling it twice SHALL return the task to status `S`.

**Validates: Requirements 3.6**

---

### Property 11: Deleted task no longer appears in the collection

*For any* non-empty task list, after calling `TaskModule.deleteTask(id)` for any task in the list, the returned collection SHALL not contain a task with that `id`.

**Validates: Requirements 3.7**

---

### Property 12: Task persistence round-trip

*For any* arbitrary array of valid `Task` objects written to `localStorage["life_dashboard_tasks"]`, calling `StorageModule.load("life_dashboard_tasks")` SHALL return a collection deeply equal to the written array.

**Validates: Requirements 3.9, 5.4**

---

### Property 13: URL normalization always produces an http(s) URL

*For any* non-empty URL string that does not begin with `http://` or `https://`, `normalizeUrl(url)` SHALL return a string that begins with `https://` and preserves the original URL content after the scheme.

**Validates: Requirements 4.3**

---

### Property 14: Deleted link no longer appears in the collection

*For any* non-empty link list, after calling `LinkModule.deleteLink(id)` for any link in the list, the returned collection SHALL not contain a link with that `id`.

**Validates: Requirements 4.5**

---

### Property 15: Link persistence round-trip

*For any* arbitrary array of valid `Link` objects written to `localStorage["life_dashboard_links"]`, calling `StorageModule.load("life_dashboard_links")` SHALL return a collection deeply equal to the written array.

**Validates: Requirements 4.7, 5.4**

---

### Redundancy Review

After review:

- Properties 12 and 15 are distinct (different keys, different data shapes) — both are kept.
- Properties 6 and 11 are complementary (add vs. delete) — both kept.
- Properties 3 covers 1.3–1.6 together as a single classification property — consolidates four separate criteria into one comprehensive property. This is correct since the greeting function covers all 24 hours.
- Properties 8 and 9 test complementary branches of `saveEdit` (valid trim vs. rejection) — both kept.
- Properties 7 and 9 both test whitespace rejection but in different contexts (add vs. edit) — both kept.

No redundant properties identified after reflection.

---

## Error Handling

### localStorage Errors

| Scenario | Handler | User Impact |
|---|---|---|
| `JSON.parse` throws on load | `StorageModule.load` catches, logs `console.error`, returns `null` | Widget renders empty; no visible error |
| `localStorage.setItem` throws (quota or blocked) | `StorageModule.save` catches, logs `console.warn`, returns `false` | In-memory state continues; data not persisted |
| `localStorage` key absent | `StorageModule.load` returns `null`; caller treats as `[]` | Empty initial state |

### Input Validation Errors

All validation errors are shown as inline messages in a dedicated `<span>` element adjacent to the relevant input. The message is cleared on the next valid submission or on input field focus.

| Widget | Error condition | Inline selector |
|---|---|---|
| Task add | Empty/whitespace text | `#task-error` |
| Task edit | Empty/whitespace text | `.task-edit-error` (per-item) |
| Link add | Empty label | `#link-error` |
| Link add | Empty URL | `#link-error` |
| Link add | Count at 20 | `#link-error` |

### Timer Guard Clauses

The timer silently ignores invalid activations (start-while-running, stop-while-idle/paused) per Requirements 2.7 and 2.8. No error is displayed because the button states visually communicate what actions are valid (Start is dimmed while running, Stop is dimmed while not running).

### Web Audio API Availability

`AudioContext` is wrapped in a try/catch. If the browser blocks it (e.g., no prior user gesture context), the timer still completes and shows the UI notification — the audio alert is a progressive enhancement.

```javascript
function playAlert() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    // ... oscillator setup
  } catch (e) {
    console.warn("Audio alert unavailable:", e.message);
  }
}
```

---

## CSS Layout Strategy

### Theme Variables

```css
:root {
  --color-bg:          #f0f0f0;          /* page background */
  --color-surface:     rgba(255,255,255,0.75); /* widget card */
  --color-surface-alt: rgba(240,240,240,0.9);
  --color-border:      rgba(0,0,0,0.12);
  --color-text:        #1a1a1a;          /* primary text — contrast ≥4.5:1 on surface */
  --color-text-muted:  #555555;          /* secondary text — contrast ≥4.5:1 on surface */
  --color-accent:      #2563eb;          /* button accent */
  --color-accent-text: #ffffff;          /* text on accent — contrast ≥4.5:1 */
  --radius:            12px;
  --gap:               1.5rem;
  --font-size-base:    16px;
  --line-height-base:  1.5;
}
```

Contrast ratios (approximate):
- `#1a1a1a` on `rgba(255,255,255,0.75)` over `#f0f0f0` ≈ 16:1 ✓
- `#555555` on same background ≈ 5.8:1 ✓
- `#ffffff` on `#2563eb` ≈ 5.9:1 ✓

### Grid Layout

The dashboard uses CSS Grid at the page level. Widgets are placed in named grid areas.

```css
/* Mobile-first base: single column */
.dashboard-grid {
  display: grid;
  grid-template-columns: 1fr;
  grid-template-areas:
    "greeting"
    "timer"
    "tasks"
    "links";
  gap: var(--gap);
  padding: var(--gap);
  max-width: 1920px;
  margin: 0 auto;
}

/* Multi-column: 769px and above */
@media (min-width: 769px) {
  .dashboard-grid {
    grid-template-columns: 1fr 1fr;
    grid-template-areas:
      "greeting  timer"
      "tasks     links";
  }
}

/* Wider screens: optional 3-column rearrangement */
@media (min-width: 1200px) {
  .dashboard-grid {
    grid-template-columns: 1.5fr 1fr 1fr;
    grid-template-areas:
      "greeting  timer  links"
      "tasks     tasks  links";
  }
}
```

### Widget Card Style

```css
.widget {
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius);
  padding: 1.25rem 1.5rem;
  backdrop-filter: blur(4px);  /* frosted glass effect on supporting browsers */
}

.widget h2 {
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--color-text-muted);
  margin-bottom: 1rem;
}
```

### Typography

```css
body {
  font-family: system-ui, -apple-system, "Segoe UI", sans-serif;
  font-size: var(--font-size-base);    /* 16px — exceeds 14px minimum */
  line-height: var(--line-height-base); /* 1.5 — exceeds 1.4 minimum */
  color: var(--color-text);
  background-color: var(--color-bg);
}
```

### Button Styles

Buttons use consistent sizing to ensure touch targets meet WCAG 2.5.5 (44×44px minimum for interactive elements):

```css
.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 44px;
  min-height: 44px;
  padding: 0.5rem 1rem;
  border-radius: 8px;
  border: none;
  cursor: pointer;
  font-size: 0.875rem;
  font-weight: 500;
  background: var(--color-accent);
  color: var(--color-accent-text);
  transition: opacity 0.15s;
}

.btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}
```

---

## Testing Strategy

### Dual Testing Approach

The feature uses two complementary testing methods:

1. **Unit/example tests** — verify specific behaviors with concrete inputs (state transitions, edge cases, DOM wiring).
2. **Property-based tests** — verify universal invariants across randomly generated inputs (formatting, validation, persistence).

### Property-Based Testing

**Library:** [fast-check](https://fast-check.dev/) — loaded via CDN script tag in a dedicated `test.html` file used only during development. The production `index.html` has no test dependencies.

**Configuration:** Each property test runs a minimum of 100 iterations (`numRuns: 100` in `fc.assert`).

**Tagging convention:** Each test is tagged with a comment:
```javascript
// Feature: life-dashboard, Property 1: Time formatting is always HH:MM
```

**Properties to implement as property-based tests:**

| Property # | Function under test | Arbitraries used |
|---|---|---|
| 1 | `formatTime(date)` | `fc.date()` |
| 2 | `formatDate(date)` | `fc.date()` |
| 3 | `getGreeting(hour)` | `fc.integer({min:0, max:23})` |
| 4 | `TimerModule.formatTime(s)` | `fc.integer({min:0, max:1500})` |
| 5 | `TimerModule.reset()` | `fc.constantFrom('idle','running','paused')` |
| 6 | `TaskModule.addTask(text)` | `fc.string().filter(s => s.trim().length > 0)` |
| 7 | `TaskModule.addTask(text)` | `fc.stringMatching(/^\s+$/)` |
| 8 | `TaskModule.saveEdit(id, text)` | `fc.string()` with surrounding whitespace |
| 9 | `TaskModule.saveEdit(id, text)` | `fc.stringMatching(/^\s+$/)` |
| 10 | `TaskModule.toggleTask(id)` | `fc.boolean()` for initial state |
| 11 | `TaskModule.deleteTask(id)` | `fc.array(taskArbitrary)` |
| 12 | `StorageModule.load(TASKS_KEY)` | `fc.array(taskArbitrary)` |
| 13 | `normalizeUrl(url)` | `fc.webUrl()` stripped of scheme |
| 14 | `LinkModule.deleteLink(id)` | `fc.array(linkArbitrary)` |
| 15 | `StorageModule.load(LINKS_KEY)` | `fc.array(linkArbitrary)` |

### Unit/Example Tests

Implemented with plain `console.assert` in `test.html` (no test framework dependency):

- Timer initializes to 1500 s / idle state.
- Start from idle → running.
- Start from paused → running.
- Stop from running → paused.
- Start while running → no change (guard).
- Stop while idle → no change (guard).
- Stop while paused → no change (guard).
- Timer completion sets idle, shows notification.
- Empty task rejected.
- Link opens in new tab (target=`_blank`).
- localStorage key constants match spec.

### Accessibility Checks (Manual)

- All interactive elements have `aria-label` or visible text.
- Color contrast verified against WCAG AA ratios listed in the CSS section.
- Keyboard navigation: all buttons and inputs reachable via Tab; Enter/Space activate buttons.
- Screen reader smoke test: `role`, `aria-live` on `#timer-notification` (so completions are announced).

### Cross-Browser Smoke Test (Manual)

Verify all four widgets function without console errors in:
- Chrome (current stable)
- Firefox (current stable)
- Edge (current stable)
- Safari (current stable)

Open via both `file://` and `http://localhost` (where available).
