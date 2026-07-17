# Requirements Document

## Introduction

The To-Do Life Dashboard is a responsive single-page web application that helps users organize their daily activities from a single, unified view. It runs entirely in the browser with no backend, persisting all user data through the Local Storage API. The application combines a real-time greeting widget, a Pomodoro focus timer, a full-featured to-do list, and a quick-links launcher into one clean, modern interface that adapts to both desktop and mobile viewports. Light/dark mode toggling, a custom user name for the greeting, and duplicate-task prevention are included as additional quality-of-life features.

---

## Glossary

- **Dashboard**: The single-page web application described in this document.
- **Greeting_Widget**: The UI component that displays the user's name, current date, current time, and a time-of-day greeting.
- **Focus_Timer**: The UI component that implements a 25-minute Pomodoro countdown timer.
- **Todo_Manager**: The UI component responsible for creating, reading, updating, and deleting tasks.
- **Task**: A single to-do item with a text description and a completion state.
- **Links_Manager**: The UI component responsible for managing and launching user-defined quick-link bookmarks.
- **Link**: A user-defined bookmark consisting of a display label and a URL.
- **Local_Storage**: The browser's `localStorage` API used to persist all user data.
- **Theme**: The visual color scheme of the Dashboard, either "light" or "dark".
- **Pomodoro_Session**: A single 25-minute countdown interval initiated by the user.
- **Duplicate_Task**: A task whose text, after trimming leading and trailing whitespace and normalising to lowercase, is identical to an existing incomplete task in the list.

---

## Requirements

### Requirement 1: Real-Time Greeting Widget

**User Story:** As a user, I want to see the current time, date, and a personalised greeting when I open the Dashboard, so that I feel welcomed and immediately oriented in my day.

#### Acceptance Criteria

1. THE Greeting_Widget SHALL display the current date in the format "Weekday, Month DD, YYYY" (e.g., "Thursday, July 17, 2025").
2. THE Greeting_Widget SHALL display the current local time in 24-hour HH:MM:SS format, where HH is 00–23, MM is 00–59, SS is 00–59, each zero-padded to two digits.
3. WHEN one second elapses, THE Greeting_Widget SHALL update the displayed time without requiring a page reload.
4. WHEN the local hour is between 05:00 and 11:59 (inclusive), THE Greeting_Widget SHALL display the greeting prefix "Good Morning".
5. WHEN the local hour is between 12:00 and 16:59 (inclusive), THE Greeting_Widget SHALL display the greeting prefix "Good Afternoon".
6. WHEN the local hour is between 17:00 and 20:59 (inclusive), THE Greeting_Widget SHALL display the greeting prefix "Good Evening".
7. WHEN the local hour is between 21:00 and 23:59 (inclusive) OR between 00:00 and 04:59 (inclusive), THE Greeting_Widget SHALL display the greeting prefix "Good Night".
8. WHEN the page becomes interactive, THE Greeting_Widget SHALL render the current date, time, and greeting prefix within 1 second.
9. IF the browser cannot determine the local time, THEN THE Greeting_Widget SHALL display a fallback message (e.g., "Time unavailable") and SHALL NOT display any greeting prefix or time value.

---

### Requirement 2: Custom Name Greeting

**User Story:** As a user, I want to personalise the Dashboard with my own name, so that the greeting feels tailored to me.

#### Acceptance Criteria

1. THE Greeting_Widget SHALL provide an input field where the user can enter a display name of 1 to 50 characters.
2. WHEN the user submits a non-empty display name, THE Greeting_Widget SHALL render the greeting as "[prefix], [name]!" (e.g., "Good Morning, Alex!").
3. WHEN the user attempts to submit an empty display name, THE Greeting_Widget SHALL reject the submission and preserve the previously saved name without updating Local_Storage.
4. WHEN the user attempts to submit a display name exceeding 50 characters, THE Greeting_Widget SHALL reject the submission and preserve the previously saved name without updating Local_Storage.
5. WHEN no display name has been saved, THE Greeting_Widget SHALL render the greeting as "[prefix]!" without a name.
6. WHEN the user saves a valid display name, THE Dashboard SHALL persist the name in Local_Storage under the key `user_name`.
7. WHEN the Dashboard loads and Local_Storage contains a `user_name` value, THE Greeting_Widget SHALL pre-populate the name field and display the personalised greeting within 500 ms of page load.

---

### Requirement 3: Pomodoro Focus Timer

**User Story:** As a user, I want a 25-minute countdown timer with start, stop, and reset controls, so that I can use the Pomodoro technique to stay focused.

#### Acceptance Criteria

1. THE Focus_Timer SHALL initialise with a countdown value of 25 minutes and 00 seconds (25:00).
2. WHEN the user activates the Start control, THE Focus_Timer SHALL begin counting down one second per real-world second.
3. WHILE the Focus_Timer is counting down, THE Focus_Timer SHALL display the remaining time in MM:SS format, updated each second.
4. WHEN the user activates the Stop control while the Focus_Timer is counting down, THE Focus_Timer SHALL pause the countdown at the current remaining time, retaining the elapsed progress.
5. WHEN the user activates the Reset control, THE Focus_Timer SHALL stop any active countdown and restore the display to 25:00.
6. WHEN the Focus_Timer countdown reaches 00:00, THE Focus_Timer SHALL stop automatically and display a completion indicator that is visually distinct from the countdown display and remains visible for a minimum of 3 seconds.
7. WHILE the Focus_Timer is counting down, THE Focus_Timer SHALL disable the Start control to prevent duplicate intervals.
8. WHILE the Focus_Timer is paused or stopped, THE Focus_Timer SHALL disable the Stop control.
9. WHEN the user activates the Start control while the Focus_Timer is paused, THE Focus_Timer SHALL resume the countdown from the current remaining time.
10. WHILE the Focus_Timer is in its initial state or has been reset, THE Focus_Timer SHALL disable the Stop control and the Reset control.

---

### Requirement 4: To-Do List — Add Task

**User Story:** As a user, I want to add tasks to my to-do list, so that I can track what I need to accomplish.

#### Acceptance Criteria

1. THE Todo_Manager SHALL provide a text input field (maximum 200 characters) and an "Add" control for creating new tasks.
2. WHEN the user submits a non-empty task description, THE Todo_Manager SHALL append the Task to the visible task list with a default completion state of incomplete.
3. WHEN the user submits a non-empty task description, THE Todo_Manager SHALL clear the input field after the Task is added.
4. IF the user attempts to submit an empty or whitespace-only task description, THEN THE Todo_Manager SHALL reject the submission and display an inline validation message without clearing the input field.
5. IF the user attempts to submit a task description that, after trimming whitespace and normalising to lowercase, matches an existing incomplete task, THEN THE Todo_Manager SHALL reject the submission and display a message indicating the task already exists, without clearing the input field.
6. IF the user attempts to submit a task description exceeding 200 characters, THEN THE Todo_Manager SHALL reject the submission and display an inline validation message.
7. WHEN a Task is added, THE Todo_Manager SHALL persist the updated task list in Local_Storage under the key `tasks`, replacing any previously stored value.

---

### Requirement 5: To-Do List — Edit Task

**User Story:** As a user, I want to edit the text of an existing task, so that I can correct mistakes or update what I need to do.

#### Acceptance Criteria

1. THE Todo_Manager SHALL provide an Edit control for each Task in the list.
2. WHEN the user activates the Edit control for a Task, THE Todo_Manager SHALL replace the Task's display text with an editable input field pre-filled with the current task description, and SHALL set focus to that input field.
3. WHEN the user activates the Edit control for a second Task while another Task is already in edit mode, THE Todo_Manager SHALL save or discard the first edit before entering edit mode for the second Task.
4. WHEN the user confirms an edit with a description of 1 to 200 characters (after trimming whitespace), THE Todo_Manager SHALL update the Task text and return the Task to display mode.
5. IF the user confirms an edit with an empty or whitespace-only description, THEN THE Todo_Manager SHALL reject the update and display an inline validation message indicating the task text cannot be empty.
6. IF the user confirms an edit that, after trimming whitespace and normalising to lowercase, matches another existing incomplete task (excluding the task being edited), THEN THE Todo_Manager SHALL reject the update and display a message indicating the task already exists.
7. WHEN the user cancels an edit (e.g., via Escape key or a Cancel control), THE Todo_Manager SHALL discard the changes and return the Task to display mode with its original text unchanged.
8. WHEN a Task text is updated, THE Dashboard SHALL persist the updated task list in Local_Storage under the key `tasks`.

---

### Requirement 6: To-Do List — Delete Task

**User Story:** As a user, I want to delete tasks I no longer need, so that my list stays relevant and uncluttered.

#### Acceptance Criteria

1. THE Todo_Manager SHALL provide a Delete control for each Task in the list.
2. WHEN the user activates the Delete control for a Task, THE Todo_Manager SHALL remove that Task from the list within 100 ms.
3. WHEN a Task is deleted, THE Dashboard SHALL persist the updated task list in Local_Storage under the key `tasks`, overwriting the previously stored value.
4. IF a Local_Storage write fails when deleting a Task, THEN THE Todo_Manager SHALL display an error message and retain the Task in the in-memory list.
5. WHEN all Tasks are deleted, THE Todo_Manager SHALL display an empty-state message (e.g., "No tasks yet") in place of the task list.

---

### Requirement 7: To-Do List — Complete Task

**User Story:** As a user, I want to mark tasks as completed, so that I can see my progress through the day.

#### Acceptance Criteria

1. THE Todo_Manager SHALL provide a completion toggle control (e.g., a checkbox) for each Task in the list that visually reflects the Task's current completion state.
2. WHEN the user activates the completion toggle for an incomplete Task, THE Todo_Manager SHALL mark the Task as complete and apply a strikethrough style to the task text within 100 ms.
3. WHEN the user activates the completion toggle for a completed Task, THE Todo_Manager SHALL mark the Task as incomplete and remove the strikethrough style within 100 ms.
4. WHEN a Task's completion state changes, THE Dashboard SHALL persist the full task list — including the updated completion state for all tasks — in Local_Storage under the key `tasks`.
5. IF a Local_Storage write fails when toggling a Task's completion state, THEN THE Todo_Manager SHALL display an error message and revert the completion toggle to its previous state.

---

### Requirement 8: To-Do List — Persistence

**User Story:** As a user, I want my tasks to be saved automatically, so that I do not lose them when I close or refresh the browser.

#### Acceptance Criteria

1. WHEN the Dashboard loads and Local_Storage contains a `tasks` value that is a valid JSON array, THE Todo_Manager SHALL restore and render all previously saved tasks with their original text and completion states within 500 ms.
2. THE Dashboard SHALL store the task list as a JSON array in Local_Storage under the key `tasks`, where each element contains at minimum a unique identifier (1–36 characters), the task text (1–500 characters), and the completion state.
3. WHEN any task mutation occurs (add, edit, complete, delete), THE Todo_Manager SHALL automatically save the updated task list to Local_Storage within 500 ms of the mutation.
4. IF the value stored under `tasks` in Local_Storage is not a valid JSON array, THEN THE Todo_Manager SHALL fall back to an empty task list and SHALL NOT throw an uncaught exception.

---

### Requirement 9: Quick Links — Add Link

**User Story:** As a user, I want to save favourite website links to the Dashboard, so that I can launch them quickly without searching.

#### Acceptance Criteria

1. THE Links_Manager SHALL provide input fields for a display label (up to 30 characters) and a URL (up to 2048 characters), plus an "Add" control.
2. WHEN the user submits a non-empty label and a valid URL, THE Links_Manager SHALL append the Link to the links list.
3. IF the user attempts to submit with an empty label, a label exceeding 30 characters, or an empty URL, THEN THE Links_Manager SHALL reject the submission and display an inline validation message adjacent to the invalid field.
4. IF the user submits a URL whose scheme is not "http://" or "https://" (case-insensitive), THEN THE Links_Manager SHALL prepend "https://" to the URL before saving.
5. IF the user submits a URL that, after normalisation, already exists in the links list (case-insensitive comparison), THEN THE Links_Manager SHALL reject the submission and display a message indicating the link already exists.
6. WHEN a Link is added, THE Dashboard SHALL persist the updated links list in Local_Storage under the key `quick_links`.
7. IF a Local_Storage write fails when adding a Link, THEN THE Links_Manager SHALL display an error message and leave the links list unchanged.

---

### Requirement 10: Quick Links — Delete Link

**User Story:** As a user, I want to remove quick links I no longer need, so that my links panel stays tidy.

#### Acceptance Criteria

1. THE Links_Manager SHALL provide a Delete control for each Link in the list.
2. WHEN the user activates the Delete control for a Link, THE Links_Manager SHALL remove that Link from the list immediately without requiring additional confirmation.
3. WHEN a Link is deleted, THE Dashboard SHALL persist the updated links list in Local_Storage under the key `quick_links` within 500 ms.
4. IF a Local_Storage write fails when deleting a Link, THEN THE Links_Manager SHALL display an error message and retain the Link in the in-memory list.
5. WHEN all Links are deleted, THE Links_Manager SHALL display an empty-state message (e.g., "No links yet") in place of the links list.

---

### Requirement 11: Quick Links — Open Link

**User Story:** As a user, I want to click a quick link and have it open in a new browser tab, so that I do not lose my Dashboard view.

#### Acceptance Criteria

1. WHEN the user activates a Link in the links list, THE Links_Manager SHALL open the Link's URL in a new browser tab without navigating away from the Dashboard.
2. THE Links_Manager SHALL render each Link as an anchor element with the `target="_blank"` and `rel="noopener noreferrer"` attributes to ensure secure tab opening.
3. IF a Link's stored URL is empty or missing, THEN THE Links_Manager SHALL display an error indicator on that Link and SHALL NOT attempt to open a new tab.

---

### Requirement 12: Quick Links — Persistence

**User Story:** As a user, I want my quick links to be saved automatically, so that they are available every time I open the Dashboard.

#### Acceptance Criteria

1. WHEN the Dashboard loads and Local_Storage contains a `quick_links` value that is a valid JSON array, THE Links_Manager SHALL restore and render all previously saved links with their original labels and URLs within 500 ms.
2. THE Dashboard SHALL store the links list as a JSON array in Local_Storage under the key `quick_links`, where each element contains at minimum a unique identifier, a display label (up to 100 characters), and a URL (up to 2048 characters).
3. WHEN any link mutation occurs (add, delete), THE Links_Manager SHALL automatically save the updated links list to Local_Storage.
4. IF the value stored under `quick_links` in Local_Storage is absent, invalid JSON, or not an array, THEN THE Links_Manager SHALL fall back to an empty links list and SHALL NOT throw an uncaught exception.

---

### Requirement 13: Light / Dark Mode

**User Story:** As a user, I want to switch between a light theme and a dark theme, so that the Dashboard is comfortable to use in any lighting environment.

#### Acceptance Criteria

1. THE Dashboard SHALL provide a theme-toggle control visible on viewports from 320 px to 2560 px wide.
2. WHEN the user activates the theme-toggle control, THE Dashboard SHALL switch the Theme from "light" to "dark" or from "dark" to "light" within 200 ms.
3. WHEN the Theme is "dark", THE Dashboard SHALL apply dark-mode colour tokens (background, surface, text, border) to all components within 200 ms.
4. WHEN the Theme is "light", THE Dashboard SHALL apply light-mode colour tokens (background, surface, text, border) to all components within 200 ms.
5. WHEN the user changes the Theme, THE Dashboard SHALL persist the selected Theme in Local_Storage under the key `theme` before the next user interaction.
6. WHEN the Dashboard loads and Local_Storage contains a `theme` value of "dark", THE Dashboard SHALL apply the dark Theme before the first paint to prevent a flash of incorrect colour.
7. WHEN the Dashboard loads and Local_Storage contains a `theme` value of "light", THE Dashboard SHALL apply the light Theme before the first paint.
8. WHEN the Dashboard loads and Local_Storage contains no `theme` value or an unrecognised value, THE Dashboard SHALL default to the "light" Theme.
9. IF Local_Storage is unavailable or throws an error when reading or writing the theme, THE Dashboard SHALL default to the "light" Theme and continue operating without throwing an uncaught exception.

---

### Requirement 14: Responsive Layout

**User Story:** As a user, I want the Dashboard to be usable on both desktop and mobile screens, so that I can access it from any device.

#### Acceptance Criteria

1. THE Dashboard SHALL render a single-column layout on viewports narrower than 768 px.
2. THE Dashboard SHALL render a layout with 2 or more columns on viewports 768 px wide or wider.
3. THE Dashboard SHALL use relative or fluid units (%, rem, vw/vh) for font sizes and spacing, such that no content is clipped, truncated, or overlapping on viewports from 320 px to 1920 px wide.
4. THE Dashboard SHALL not require horizontal scrolling on any viewport width of 320 px or wider.
5. WHEN the viewport width changes, THE Dashboard SHALL reflow the layout within 100 ms without requiring a page reload.
6. ON viewports narrower than 768 px, all interactive elements (buttons, inputs, toggles) SHALL have a minimum touch target size of 44 × 44 px.

---

### Requirement 15: Data Integrity and Structure

**User Story:** As a developer maintaining this project, I want all data written to and read from Local_Storage to follow a consistent schema, so that the application behaves predictably across sessions.

#### Acceptance Criteria

1. THE Dashboard SHALL use the following Local_Storage keys exclusively: `tasks`, `quick_links`, `user_name`, `theme`. No other keys SHALL be written to or read from Local_Storage by the application.
2. WHEN reading from Local_Storage, THE Dashboard SHALL validate that each key's value matches its expected type: `tasks` and `quick_links` must be JSON arrays; `user_name` must be a string; `theme` must be a string.
3. IF a Local_Storage value fails JSON parsing, type validation, or is absent, THE Dashboard SHALL fall back to the following defaults without throwing an uncaught exception: `tasks` → `[]`, `quick_links` → `[]`, `user_name` → `""`, `theme` → `"light"`.
4. THE Dashboard SHALL assign each Task and each Link a unique identifier at creation time using a method that combines `Date.now()` with a random component of at least 6 alphanumeric characters to ensure distinct values across sessions.
5. WHEN the Dashboard initialises, THE Dashboard SHALL load all persisted state from Local_Storage before any interactive component accepts user input or responds to user interaction.
