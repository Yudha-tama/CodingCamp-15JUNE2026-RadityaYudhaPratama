# Implementation Plan: Life Dashboard

## Overview

Implement a zero-dependency, single-page personal productivity dashboard using plain HTML, CSS, and Vanilla JavaScript (IIFE module pattern). Widgets are built incrementally — scaffolding first, then module-by-module, with property-based and unit tests collected in a dedicated `test.html`. All persistent state lives in `localStorage`.

## Tasks

- [x] 1. Scaffold project structure and static HTML shell
  - [x] 1.1 Create the three-file project layout
    - Create `index.html` at project root with `<!DOCTYPE html>`, `<html lang="en">`, `<head>`, and `<body>`
    - Create `css/style.css` as an empty file with a top comment block
    - Create `js/app.js` as an empty file with a top comment block
    - Link `css/style.css` via `<link>` and `js/app.js` via `<script defer>` in `index.html`
    - _Requirements: 6.1_

  - [x] 1.2 Build the four-widget HTML skeleton inside `index.html`
    - Add a `<main class="dashboard-grid">` wrapper
    - Add `<section id="greeting-widget" class="widget">` containing `#greeting-time`, `#greeting-date`, `#greeting-message`
    - Add `<section id="timer-widget" class="widget">` containing `#timer-display`, `#timer-notification`, `#btn-start`, `#btn-stop`, `#btn-reset`
    - Add `<section id="task-widget" class="widget">` containing `#task-input`, `#btn-add-task`, `#task-error`, `#task-list`
    - Add `<section id="links-widget" class="widget">` containing `#link-label-input`, `#link-url-input`, `#btn-add-link`, `#link-error`, `#links-container`
    - Add `<h2>` headings inside each widget
    - _Requirements: 6.1, 7.2_

  - [x] 1.3 Add accessibility attributes to the HTML skeleton
    - Add `aria-label` to all icon-only buttons (`#btn-start`, `#btn-stop`, `#btn-reset`, future task/link delete buttons)
    - Add `aria-live="polite"` to `#timer-notification`
    - Add `role="status"` to `#greeting-message`
    - Add `<label>` elements or `aria-label` attributes for `#task-input`, `#link-label-input`, `#link-url-input`
    - _Requirements: 6.3_


- [x] 2. Implement CSS layout, theme, and widget card styles
  - [x] 2.1 Define CSS custom properties (theme variables) in `style.css`
    - Add `:root` block with `--color-bg`, `--color-surface`, `--color-surface-alt`, `--color-border`, `--color-text`, `--color-text-muted`, `--color-accent`, `--color-accent-text`, `--radius`, `--gap`, `--font-size-base`, `--line-height-base` exactly as specified in the design
    - _Requirements: 7.1, 7.3_

  - [x] 2.2 Implement base typography and body styles
    - Set `body` font-family to system-ui stack, font-size to `var(--font-size-base)`, line-height to `var(--line-height-base)`, color to `var(--color-text)`, background-color to `var(--color-bg)`
    - Reset `*, *::before, *::after` box-sizing to `border-box`
    - Set `margin: 0` on body
    - _Requirements: 7.1, 7.3_

  - [x] 2.3 Implement the responsive CSS Grid layout for `.dashboard-grid`
    - Mobile-first single-column layout with `grid-template-areas: "greeting" "timer" "tasks" "links"`
    - `@media (min-width: 769px)` two-column layout with named areas
    - `@media (min-width: 1200px)` three-column layout with named areas
    - Apply `max-width: 1920px; margin: 0 auto` to prevent over-expansion
    - _Requirements: 7.4, 7.5_

  - [x] 2.4 Implement `.widget` card styles and `h2` heading styles
    - Background, border, border-radius, padding, and `backdrop-filter: blur(4px)` per design spec
    - `.widget h2` font-size, font-weight, letter-spacing, text-transform, color, margin-bottom per design spec
    - Assign `grid-area` property to each widget ID selector (`#greeting-widget`, `#timer-widget`, `#task-widget`, `#links-widget`)
    - _Requirements: 7.2_

  - [x] 2.5 Implement `.btn` button base styles and disabled state
    - `display: inline-flex`, `align-items: center`, `justify-content: center`, `min-width: 44px`, `min-height: 44px`, padding, border-radius, border, cursor, font-size, font-weight, background, color, transition per design spec
    - `.btn:disabled` opacity and cursor per design spec
    - Add `:focus-visible` outline for keyboard navigation
    - _Requirements: 7.1_


- [x] 3. Implement `StorageModule` in `js/app.js`
  - [x] 3.1 Write the `StorageModule` IIFE with `KEYS` constants and `save`/`load` API
    - Open `js/app.js` and create `const StorageModule = (function() { ... })();`
    - Define `KEYS = { TASKS: "life_dashboard_tasks", LINKS: "life_dashboard_links" }` inside the IIFE
    - Implement `save(key, data)`: calls `JSON.stringify`, writes to `localStorage`, catches `QuotaExceededError`/`SecurityError`, logs `console.warn`, returns `true`/`false`
    - Implement `load(key)`: reads `localStorage[key]`, returns `null` if absent, calls `JSON.parse`, catches parse errors with `console.error`, returns `null` on failure
    - Return `{ save, load, KEYS }` from the IIFE
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5_

  - [x] 3.2 Write property test for Task persistence round-trip (Property 12)
    - In `test.html`, write an `fc.assert` test using `fc.array` of task arbitraries
    - Serialize the array via `StorageModule.save(KEYS.TASKS, arr)`, then deserialize via `StorageModule.load(KEYS.TASKS)` and assert deep equality
    - **Property 12: Task persistence round-trip**
    - **Validates: Requirements 3.9, 5.4**

  - [x] 3.3 Write property test for Link persistence round-trip (Property 15)
    - In `test.html`, write an `fc.assert` test using `fc.array` of link arbitraries
    - Serialize via `StorageModule.save(KEYS.LINKS, arr)`, deserialize via `StorageModule.load(KEYS.LINKS)` and assert deep equality
    - **Property 15: Link persistence round-trip**
    - **Validates: Requirements 4.7, 5.4**


- [x] 5. Implement `GreetingModule` in `js/app.js`
  - [x] 5.1 Write pure helper functions `formatTime`, `formatDate`, and `getGreeting`
    - `formatTime(date)`: returns `"HH:MM"` using `getHours()` and `getMinutes()` with `String.padStart(2, '0')`
    - `formatDate(date)`: returns `"Day, Month DD YYYY"` using `toLocaleDateString` with fixed locale options (weekday: 'long', month: 'long', day: 'numeric', year: 'numeric')
    - `getGreeting(hour)`: returns correct greeting string for each of the four ranges (5–11, 12–17, 18–20, 0–4 and 21–23)
    - Expose all three on the returned API object so `test.html` can import them
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6_

  - [x] 5.2 Write `GreetingModule.init()` and wire DOM updates
    - Bind `#greeting-time`, `#greeting-date`, `#greeting-message` DOM refs
    - Implement `tick()` that reads `new Date()`, writes to all three DOM elements
    - `init()` calls `tick()` immediately, then `setInterval(tick, 1000)`
    - _Requirements: 1.1, 1.2_

  - [x] 5.3 Write property test for time formatting (Property 1)
    - In `test.html`, use `fc.date()` to generate arbitrary Date objects
    - Assert `GreetingModule.formatTime(date)` matches `/^\d{2}:\d{2}$/` and that parsed H/M match `date.getHours()` / `date.getMinutes()`
    - **Property 1: Time formatting is always HH:MM**
    - **Validates: Requirements 1.1**

  - [x] 5.4 Write property test for date formatting (Property 2)
    - In `test.html`, use `fc.date()` and assert `GreetingModule.formatDate(date)` contains the expected weekday name, month name, day-of-month, and full year from the input Date
    - **Property 2: Date formatting always produces the correct structure**
    - **Validates: Requirements 1.2**

  - [x] 5.5 Write property test for greeting coverage (Property 3)
    - In `test.html`, use `fc.integer({ min: 0, max: 23 })` and assert `GreetingModule.getGreeting(hour)` is one of the four valid strings and maps to the correct range
    - **Property 3: Greeting covers every hour exactly once**
    - **Validates: Requirements 1.3, 1.4, 1.5, 1.6**


- [ ] 6. Implement `TimerModule` in `js/app.js`
  - [x] 6.1 Write `TimerModule.formatTime(seconds)` pure helper
    - Compute `minutes = Math.floor(seconds / 60)` and `secs = seconds % 60`
    - Return `"MM:SS"` with `padStart(2, '0')` on both parts
    - Expose on the returned API object for `test.html`
    - _Requirements: 2.3_

  - [x] 6.2 Write property test for timer display formatting (Property 4)
    - In `test.html`, use `fc.integer({ min: 0, max: 1500 })` and assert `TimerModule.formatTime(s)` matches `/^\d{2}:\d{2}$/` with correct minute/second decomposition
    - **Property 4: Timer display is always MM:SS**
    - **Validates: Requirements 2.3**

  - [x] 6.3 Implement the timer state machine and `init()`, `start()`, `stop()`, `reset()` methods
    - Define internal `state = { remaining: 1500, status: "idle", intervalId: null }`
    - `start()`: guard — does nothing if `status === "running"`; otherwise clears any existing `intervalId`, sets `status = "running"`, starts `setInterval` that decrements `remaining` and calls `updateDisplay()`, calls completion handler when `remaining` reaches 0
    - `stop()`: guard — does nothing if `status !== "running"`; clears `intervalId`, sets `status = "paused"`, calls `updateDisplay()`
    - `reset()`: clears `intervalId`, sets `remaining = 1500`, `status = "idle"`, calls `updateDisplay()`
    - `init()`: binds DOM refs for `#timer-display`, `#timer-notification`, `#btn-start`, `#btn-stop`, `#btn-reset`; attaches click listeners; calls `updateDisplay()`
    - _Requirements: 2.1, 2.2, 2.4, 2.5, 2.7, 2.8_

  - [x] 6.4 Write property test for reset returning to idle state (Property 5)
    - In `test.html`, use `fc.constantFrom('idle', 'running', 'paused')` to set various states before calling `TimerModule.reset()`, then assert `state.remaining === 1500` and `state.status === "idle"`
    - **Property 5: Reset always returns to canonical idle state**
    - **Validates: Requirements 2.5**

  - [x] 6.5 Implement `updateDisplay()` and button enabled/disabled toggling
    - Write `updateDisplay()`: sets `#timer-display.textContent = formatTime(state.remaining)`; shows/hides `#timer-notification`; disables `#btn-start` when `status === "running"`, enables otherwise; disables `#btn-stop` when `status !== "running"`, enables otherwise
    - _Requirements: 2.3_

  - [x] 6.6 Implement `playAlert()` Web Audio completion sound
    - Create `AudioContext`, oscillator (sine, 880 Hz), gain node with exponential ramp to near-zero over 1.5 s
    - Wrap entire body in `try/catch`; on catch log `console.warn("Audio alert unavailable:", e.message)`
    - Call `playAlert()` inside the completion handler after showing `#timer-notification`
    - _Requirements: 2.6_

  - [x] 6.7 Add widget-specific CSS for the timer section in `style.css`
    - Style `#timer-display` with large monospace font (≥2 rem) for readability
    - Style `#timer-notification` with `display: none` default, visible state class or inline style toggle
    - Style timer button group with flex layout and adequate gap
    - _Requirements: 7.2_

- [~] 7. Checkpoint — Timer
  - Ensure all TimerModule unit tests pass (init → 1500 s / idle; start from idle → running; start from paused → running; stop from running → paused; start while running → no change; stop while idle → no change; stop while paused → no change; completion → idle + notification). Ask the user if questions arise.


- [ ] 8. Implement `TaskModule` in `js/app.js`
  - [x] 8.1 Write `addTask(text)` with validation and persistence
    - Trim the input; if empty display `#task-error` message and return without adding
    - Create a `Task` object `{ id: Date.now(), text: trimmedText, completed: false }`
    - Push to in-memory `tasks` array, call `StorageModule.save(KEYS.TASKS, tasks)`, call `render()`, clear `#task-error`
    - _Requirements: 3.1, 3.2, 3.8_

  - [x] 8.2 Write property test for adding a valid task (Property 6)
    - In `test.html`, use `fc.string().filter(s => s.trim().length > 0)` and assert the task count increases by exactly 1, the new task has `completed === false`, and text equals `text.trim()`
    - **Property 6: Adding a valid task grows the task list by exactly one**
    - **Validates: Requirements 3.1**

  - [x] 8.3 Write property test for whitespace-only task rejection (Property 7)
    - In `test.html`, use `fc.stringMatching(/^\s+$/)` and assert the task list count is unchanged after calling `addTask`
    - **Property 7: Whitespace-only task text is always rejected**
    - **Validates: Requirements 3.2**

  - [x] 8.4 Write `deleteTask(id)` and `toggleTask(id)`
    - `deleteTask(id)`: filter `tasks` array to remove the entry with matching id, call `save` and `render()`
    - `toggleTask(id)`: find the task by id, flip `completed`, call `save` and `render()`
    - _Requirements: 3.6, 3.7, 3.8_

  - [~] 8.5 Write property test for completion toggle round-trip (Property 10)
    - In `test.html`, use `fc.boolean()` for the initial `completed` value; add a task, set its state, call `toggleTask` twice, assert it returns to original state
    - **Property 10: Completion toggle is a round-trip (involution)**
    - **Validates: Requirements 3.6**

  - [~] 8.6 Write property test for deleted task removal (Property 11)
    - In `test.html`, use `fc.array` of task arbitraries; populate the in-memory list, call `deleteTask(id)` for a random task, assert the returned collection contains no task with that id
    - **Property 11: Deleted task no longer appears in the collection**
    - **Validates: Requirements 3.7**

  - [~] 8.7 Write `startEdit(id)` and `saveEdit(id, newText)`
    - `startEdit(id)`: re-render the specific `<li>` in edit mode (inline edit input + Save button + `.task-edit-error` span)
    - `saveEdit(id, newText)`: trim the input; if empty show `.task-edit-error` and return; otherwise update `tasks[i].text`, call `save` and `render()`
    - Support Enter key on the edit input to trigger `saveEdit`
    - _Requirements: 3.3, 3.4, 3.5, 3.8_

  - [~] 8.8 Write property test for edit trimming whitespace (Property 8)
    - In `test.html`, generate a valid task and a string with surrounding whitespace; call `saveEdit` and assert stored text equals `newText.trim()`
    - **Property 8: Task edit trims whitespace from saved text**
    - **Validates: Requirements 3.4**

  - [~] 8.9 Write property test for whitespace-only edit rejection (Property 9)
    - In `test.html`, use `fc.stringMatching(/^\s+$/)` as the edit input; assert the original task text is preserved unchanged
    - **Property 9: Whitespace-only edit is always rejected, preserving original text**
    - **Validates: Requirements 3.5**

  - [~] 8.10 Implement `render()` with event delegation on `#task-list`
    - Build the full `<li>` DOM structure from the in-memory `tasks` array using the HTML template from the design
    - Apply `text-decoration: line-through` style to completed task text spans
    - Attach a single `click` and `change` delegated event listener on `#task-list` that dispatches to `toggleTask`, `startEdit`, `saveEdit`, `deleteTask` based on `event.target.classList`
    - `init()`: bind DOM refs, attach `#btn-add-task` click and `#task-input` keydown (Enter) listeners, load tasks from `StorageModule`, call `render()`
    - _Requirements: 3.9, 3.10_

  - [~] 8.11 Add widget-specific CSS for task items in `style.css`
    - Style `#task-list li` with flex layout, gap between elements, `list-style: none`
    - Style `.task-text` with `flex: 1` and completed state strikethrough
    - Style `#task-error` and `.task-edit-error` in a distinct muted/red color with `font-size: 0.8rem`
    - Ensure edit input and Save button are visible and keyboard-accessible
    - _Requirements: 3.6, 7.2_

- [~] 9. Checkpoint — TaskModule
  - Ensure all TaskModule property tests and the empty-task-rejection unit test pass. Verify tasks survive a page reload (read from localStorage). Ask the user if questions arise.


- [ ] 10. Implement `LinkModule` in `js/app.js`
  - [x] 10.1 Write `normalizeUrl(url)` pure helper function
    - Trim the input; if it already matches `/^https?:\/\/.+/` return as-is; otherwise prepend `"https://"`
    - Expose on the returned API object so `test.html` can test it directly
    - _Requirements: 4.3_

  - [x] 10.2 Write property test for URL normalization (Property 13)
    - In `test.html`, use `fc.webUrl()` stripped of its scheme (remove leading `http://` or `https://`) and assert `normalizeUrl(stripped)` begins with `"https://"` and contains the original host+path
    - **Property 13: URL normalization always produces an http(s) URL**
    - **Validates: Requirements 4.3**

  - [~] 10.3 Write `addLink(label, url)` with validation and persistence
    - Validate label and URL are non-empty (after trim); if invalid display `#link-error` and return
    - Check `links.length < 20`; if at limit display the max-limit message in `#link-error` and return
    - Normalize URL via `normalizeUrl`, create `Link` object `{ id: Date.now(), label: trimmedLabel, url: normalizedUrl }`, push to `links`, call `StorageModule.save(KEYS.LINKS, links)`, call `render()`, clear `#link-error`
    - _Requirements: 4.1, 4.2, 4.3, 4.6, 4.9_

  - [~] 10.4 Write `deleteLink(id)` and `render()`
    - `deleteLink(id)`: filter `links` array, call `save` and `render()`
    - `render()`: clear `#links-container`; for each link generate the `.link-item` / `<a>` / delete-button DOM structure from the design (with `target="_blank" rel="noopener noreferrer"`)
    - Attach a single delegated `click` listener on `#links-container` dispatching to `deleteLink`
    - `init()`: bind DOM refs, attach `#btn-add-link` click and Enter listeners on inputs, load links from `StorageModule`, call `render()`
    - _Requirements: 4.4, 4.5, 4.6, 4.7, 4.8_

  - [~] 10.5 Write property test for deleted link removal (Property 14)
    - In `test.html`, use `fc.array` of link arbitraries; populate in-memory list, call `deleteLink(id)` for a random link, assert the collection no longer contains that id
    - **Property 14: Deleted link no longer appears in the collection**
    - **Validates: Requirements 4.5**

  - [~] 10.6 Add widget-specific CSS for link buttons in `style.css`
    - Style `.link-item` with `display: flex`, `align-items: center`, `gap: 0.5rem`
    - Style `.link-btn` as a pill-shaped, accent-colored button (`min-height: 44px`, `padding: 0.5rem 1rem`, `border-radius: 999px`, `text-decoration: none`)
    - Style `#links-container` with `display: flex; flex-wrap: wrap; gap: var(--gap)`
    - _Requirements: 4.4, 7.2_

- [~] 11. Checkpoint — LinkModule
  - Ensure all LinkModule property tests pass. Verify link buttons open in a new tab. Verify links survive a page reload. Ask the user if questions arise.


- [ ] 12. Wire all modules and finalize `js/app.js` initialization sequence
  - [~] 12.1 Add the `DOMContentLoaded` bootstrap block at the bottom of `app.js`
    - Add `document.addEventListener('DOMContentLoaded', function() { GreetingModule.init(); TimerModule.init(); TaskModule.init(); LinkModule.init(); });`
    - Verify initialization order matches the sequence diagram in the design (Greeting → Timer → Task → Link)
    - _Requirements: 6.2, 6.3_

- [ ] 13. Build `test.html` with fast-check property-based tests and unit tests
  - [~] 13.1 Create `test.html` scaffolding with fast-check CDN and app.js reference
    - Create `test.html` at the project root
    - Load fast-check via CDN `<script>` tag in `<head>` (production `index.html` must NOT include this tag)
    - Load `js/app.js` via `<script defer>` after fast-check
    - Add a `<pre id="results">` output area and a minimal inline test runner that writes pass/fail to it
    - _Requirements: 6.2 (test file is dev-only, not production)_

  - [~] 13.2 Implement the 15 property-based tests in `test.html`
    - Consolidate all 15 `fc.assert` calls written in earlier sub-tasks (3.2, 3.3, 5.3, 5.4, 5.5, 6.2, 6.4, 8.2, 8.3, 8.5, 8.6, 8.8, 8.9, 10.2, 10.5) into `test.html`
    - Each test tagged with `// Feature: life-dashboard, Property N: <title>` comment
    - Each `fc.assert` uses `{ numRuns: 100 }` as the second argument
    - _Requirements: Design Correctness Properties 1–15_

  - [~] 13.3 Implement unit/example tests in `test.html` using `console.assert`
    - Timer initializes to `remaining === 1500` and `status === "idle"`
    - Start from idle → `status === "running"`
    - Start from paused → `status === "running"`
    - Stop from running → `status === "paused"`
    - Start while running → no state change (guard)
    - Stop while idle → no state change (guard)
    - Stop while paused → no state change (guard)
    - Completion handler → `status === "idle"` and `#timer-notification` visible
    - Empty task text → rejected, task list unchanged
    - Link button has `target="_blank"` attribute
    - `StorageModule.KEYS.TASKS === "life_dashboard_tasks"` and `KEYS.LINKS === "life_dashboard_links"`
    - _Requirements: 2.1, 2.2, 2.4, 2.5, 2.7, 2.8, 3.2, 4.4, 5.1, 5.2_

- [ ] 14. Final validation and cross-browser smoke-test checklist
  - [~] 14.1 Verify `index.html` opens via `file://` with no console errors
    - Open `index.html` directly using `file://` path in Chrome and Firefox
    - Confirm all four widgets render and are interactive with zero console errors
    - _Requirements: 6.3_

  - [~] 14.2 Cross-browser smoke test in Chrome, Firefox, Edge, and Safari
    - For each browser: verify Greeting clock ticks, Timer counts down and plays alert, Task add/edit/toggle/delete all work, Link add/open/delete all work, data persists after reload
    - _Requirements: 6.4_

  - [~] 14.3 Accessibility manual checklist
    - Tab through all interactive elements — every button and input must be reachable
    - Verify `aria-live="polite"` on `#timer-notification` causes screen reader announcement on completion
    - Verify all `aria-label` attributes on icon-only buttons are present and descriptive
    - Spot-check WCAG AA contrast for primary text, muted text, and accent button text using browser devtools
    - _Requirements: 6.3, 7.1_

- [~] 15. Final Checkpoint — All tests pass
  - Open `test.html` and confirm all 15 property tests and all unit tests pass with zero failures. Open `index.html` via `file://` and confirm no console errors. Ask the user if questions arise.


## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP build, but are strongly recommended for correctness confidence.
- Each task references specific requirements for traceability.
- The dependency graph below defines which tasks can be executed in parallel and which must be sequential.
- Property tests in `test.html` require the fast-check CDN — the production `index.html` must never include fast-check.
- All 15 design correctness properties have a corresponding property-based test sub-task.
- Unit tests use plain `console.assert` — no additional test framework is needed.
- Checkpoints (tasks 4, 7, 9, 11, 15) are integration gates; ensure the previous group passes before moving on.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2", "2.1"] },
    { "id": 2, "tasks": ["1.3", "2.2", "2.3", "2.4", "2.5"] },
    { "id": 3, "tasks": ["3.1"] },
    { "id": 4, "tasks": ["3.2", "3.3", "5.1", "6.1"] },
    { "id": 5, "tasks": ["5.2", "6.2", "6.3"] },
    { "id": 6, "tasks": ["5.3", "5.4", "5.5", "6.4", "6.5", "6.6", "8.1", "10.1"] },
    { "id": 7, "tasks": ["6.7", "7.2", "8.2", "8.3", "8.4", "10.2", "10.3"] },
    { "id": 8, "tasks": ["8.5", "8.6", "8.7", "10.4"] },
    { "id": 9, "tasks": ["8.8", "8.9", "8.10", "8.11", "10.5", "10.6"] },
    { "id": 10, "tasks": ["12.1"] },
    { "id": 11, "tasks": ["13.1"] },
    { "id": 12, "tasks": ["13.2", "13.3"] },
    { "id": 13, "tasks": ["14.1"] },
    { "id": 14, "tasks": ["14.2", "14.3"] }
  ]
}
```
