# Requirements Document

## Introduction

The Life Dashboard is a single-page, client-side web application built with HTML, CSS, and Vanilla JavaScript. It provides users with a personal productivity hub in the browser — featuring a live greeting with the current time and date, a Pomodoro-style focus timer, a persistent to-do list, and a quick-access link panel. All data is stored in the browser's Local Storage. No backend server, build tools, or test frameworks are required. The application follows a transparent white and gray visual theme with a clean, minimal interface.

---

## Glossary

- **Dashboard**: The single HTML page that hosts all four feature widgets.
- **Greeting_Widget**: The section of the Dashboard that displays the current time, date, and a time-based greeting message.
- **Focus_Timer**: The countdown timer widget with 25-minute default duration and Start, Stop, and Reset controls.
- **Task_List**: The to-do list widget that stores tasks in Local Storage.
- **Task**: A single to-do item with a text label and a completion status.
- **Quick_Links**: The widget that displays user-defined shortcut buttons, each opening a URL in a new browser tab.
- **Link**: A single quick-access entry with a label and a URL, stored in Local Storage.
- **Local_Storage**: The browser's `localStorage` API used as the sole persistence layer.
- **Timer_State**: One of three states the Focus_Timer can be in — `idle`, `running`, or `paused`.

---

## Requirements

### Requirement 1: Greeting Widget

**User Story:** As a user, I want to see the current time, date, and a personalized greeting when I open the Dashboard, so that I am immediately oriented and welcomed.

#### Acceptance Criteria

1. THE Greeting_Widget SHALL display the current time derived from the device's local clock in HH:MM format (24-hour), updated every second via `setInterval`.
2. THE Greeting_Widget SHALL display the current full date in the fixed format "Day, Month DD YYYY" (e.g., "Monday, June 15 2026"), derived from the device's local clock.
3. WHEN the local hour is between 05 and 11 (inclusive), THE Greeting_Widget SHALL display the greeting "Good Morning".
4. WHEN the local hour is between 12 and 17 (inclusive), THE Greeting_Widget SHALL display the greeting "Good Afternoon".
5. WHEN the local hour is between 18 and 20 (inclusive), THE Greeting_Widget SHALL display the greeting "Good Evening".
6. WHEN the local hour is between 21 and 23 or between 00 and 04 (inclusive), THE Greeting_Widget SHALL display the greeting "Good Night".

---

### Requirement 2: Focus Timer

**User Story:** As a user, I want a 25-minute countdown timer with Start, Stop, and Reset controls, so that I can manage focused work sessions.

#### Acceptance Criteria

1. THE Focus_Timer SHALL initialize with a default duration of 25 minutes (1500 seconds) when the Dashboard loads.
2. WHEN the Start button is activated and the Timer_State is `idle` or `paused`, THE Focus_Timer SHALL begin counting down one second per real-world second and set the Timer_State to `running`.
3. WHILE the Timer_State is `running`, THE Focus_Timer SHALL update the displayed time every second in MM:SS format.
4. WHEN the Stop button is activated and the Timer_State is `running`, THE Focus_Timer SHALL pause the countdown and set the Timer_State to `paused`.
5. WHEN the Reset button is activated regardless of the current Timer_State, THE Focus_Timer SHALL stop any active countdown, reset the remaining time to 25 minutes (1500 seconds), and set the Timer_State to `idle`.
6. WHEN the remaining time reaches 00:00, THE Focus_Timer SHALL stop the countdown, set the Timer_State to `idle`, display a visible notification message in the UI, and play an audible alert using the Web Audio API.
7. IF the Start button is activated while the Timer_State is `running`, THE Focus_Timer SHALL ignore the activation and make no state change.
8. IF the Stop button is activated while the Timer_State is `idle` or `paused`, THE Focus_Timer SHALL ignore the activation and make no state change.

---

### Requirement 3: To-Do List

**User Story:** As a user, I want to add, edit, mark as done, and delete tasks, with all tasks automatically saved, so that I can track my personal to-dos across browser sessions.

#### Acceptance Criteria

1. WHEN a user submits a non-empty task text, THE Task_List SHALL add a new Task with a unique identifier (e.g., `Date.now()`), the trimmed provided text, and a `false` completion status.
2. IF the user submits an empty or whitespace-only task text, THEN THE Task_List SHALL reject the submission and display an inline validation message adjacent to the input field.
3. WHEN a user activates the edit control for a Task, THE Task_List SHALL replace the Task's display text with an editable input field pre-populated with the current Task text.
4. WHEN a user confirms an edit by pressing the Enter key or activating the save control, THE Task_List SHALL save the trimmed input value as the Task's new text and return to display mode.
5. IF the user attempts to confirm an edit with empty or whitespace-only text, THEN THE Task_List SHALL reject the save, retain the previous text, display an inline validation message, and remain in edit mode.
6. WHEN a user toggles the completion control for a Task, THE Task_List SHALL update the Task's completion status and apply a strikethrough text decoration to completed Tasks.
7. WHEN a user activates the delete control for a Task, THE Task_List SHALL permanently remove the Task from the list.
8. WHEN any Task is added, edited, toggled, or deleted, THE Task_List SHALL write the updated Task collection to Local_Storage under a single fixed key used consistently for all read and write operations.
9. WHEN the Dashboard loads and Local_Storage contains a valid Task collection under the defined key, THE Task_List SHALL read and render all previously saved Tasks.
10. WHEN the Dashboard loads and Local_Storage contains no data or unparseable data under the defined key, THE Task_List SHALL render an empty list and display no error to the user.

---

### Requirement 4: Quick Links

**User Story:** As a user, I want to save and manage shortcut buttons for my favorite websites, so that I can open them with a single click directly from the Dashboard.

#### Acceptance Criteria

1. WHEN a user submits a new Link with a non-empty label and a URL that begins with `http://` or `https://` followed by at least one character, THE Quick_Links SHALL add the Link and display it as a clickable button.
2. IF the user submits a new Link with an empty label or an empty URL, THEN THE Quick_Links SHALL reject the submission and display an inline validation message.
3. IF the user submits a new Link with a URL that does not begin with `http://` or `https://` but is not empty, THEN THE Quick_Links SHALL prepend `https://` to the URL before saving.
4. WHEN a user activates a Link button, THE Quick_Links SHALL open the associated URL in a new browser tab.
5. WHEN a user activates the delete control for a Link, THE Quick_Links SHALL permanently remove the Link from the panel.
6. WHEN any Link is added or deleted, THE Quick_Links SHALL write the updated Link collection to Local_Storage under a single fixed key used consistently across all read and write operations within the session.
7. WHEN the Dashboard loads and Local_Storage contains a valid Link collection under the defined key, THE Quick_Links SHALL read and render all previously saved Link buttons.
8. WHEN the Dashboard loads and Local_Storage contains no data or unparseable data under the defined key, THE Quick_Links SHALL render an empty panel and display no error to the user.
9. IF a user attempts to add a new Link when the collection already contains 20 Links, THEN THE Quick_Links SHALL reject the submission and display an inline message indicating the maximum limit has been reached.

---

### Requirement 5: Data Persistence

**User Story:** As a user, I want all my tasks and quick links to persist between browser sessions, so that I never lose my data after closing or refreshing the tab.

#### Acceptance Criteria

1. THE Dashboard SHALL store Task data in Local_Storage under the key `"life_dashboard_tasks"`.
2. THE Dashboard SHALL store Link data in Local_Storage under the key `"life_dashboard_links"`.
3. WHEN Local_Storage is read and the stored value is not valid JSON or is `null`, THE Dashboard SHALL treat the data as an empty collection and log a descriptive error message to the browser console.
4. THE Dashboard SHALL serialize Task and Link collections as JSON arrays using `JSON.stringify` before writing to Local_Storage, and deserialize using `JSON.parse` when reading.
5. WHEN Local_Storage is unavailable (e.g., storage quota exceeded or access blocked), THE Dashboard SHALL catch the thrown exception, continue operating with in-memory state, and log a warning to the browser console.

---

### Requirement 6: Technology and Structure Constraints

**User Story:** As a developer, I want the project to follow a strict file structure and technology constraint, so that the codebase remains simple, portable, and maintenance-free.

#### Acceptance Criteria

1. THE Dashboard SHALL be implemented using exactly one HTML file at the project root, one CSS file located in a `css/` directory, and one JavaScript file located in a `js/` directory.
2. THE Dashboard SHALL use only Vanilla JavaScript with no external libraries, frameworks, build tools, or CDN-loaded or inline third-party scripts of any kind.
3. THE Dashboard SHALL function correctly when opened via the `file://` protocol directly in a browser — all four feature widgets (Greeting, Timer, To-Do List, Quick Links) SHALL operate without any network requests and the browser console SHALL report no errors that block feature execution.
4. THE Dashboard SHALL render all content and interactive features without visual breakage or missing elements in the current stable release of Chrome, Firefox, Edge, and Safari at the time of testing.

---

### Requirement 7: Visual Design

**User Story:** As a user, I want a clean, readable, and visually consistent interface, so that the Dashboard is pleasant and easy to use.

#### Acceptance Criteria

1. THE Dashboard SHALL apply a transparent white and gray color theme where all text/background color pairings meet a minimum contrast ratio of 4.5:1 as defined by WCAG AA.
2. THE Dashboard SHALL display all four widgets in visually separated sections, each with a visible label or heading, separated by distinct borders, spacing, or background differences.
3. THE Dashboard SHALL use a minimum body text font size of 14px and a minimum line-height of 1.4 for all paragraph and list content.
4. WHEN the viewport width is 768px or below, THE Dashboard SHALL reflow all widgets into a single-column layout with no content clipped or hidden by overflow.
5. WHEN the viewport width is between 769px and 1920px, THE Dashboard SHALL present widgets in a multi-column layout with no horizontal scrollbar and no overlapping elements.
