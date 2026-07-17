// js/script.js — To-Do Life Dashboard

// === CONSTANTS ===

const STORAGE_KEYS = {
  TASKS: 'tasks',
  QUICK_LINKS: 'quick_links',
  USER_NAME: 'user_name',
  THEME: 'theme',
};

// === HELPERS ===

/**
 * Returns a time-of-day greeting prefix based on the given hour (0–23).
 *
 * 5–11  → "Good Morning"
 * 12–16 → "Good Afternoon"
 * 17–20 → "Good Evening"
 * 0–4, 21–23 → "Good Night"
 *
 * @param {number} hour - Integer hour in [0, 23]
 * @returns {string}
 *
 * Requirements: 1.4, 1.5, 1.6, 1.7
 */
function getGreetingPrefix(hour) {
  if (hour >= 5 && hour <= 11) return 'Good Morning';
  if (hour >= 12 && hour <= 16) return 'Good Afternoon';
  if (hour >= 17 && hour <= 20) return 'Good Evening';
  return 'Good Night';
}

/**
 * Formats a Date object as "Weekday, Month DD, YYYY".
 * Example: "Monday, July 14, 2025"
 *
 * @param {Date} date
 * @returns {string}
 *
 * Requirements: 1.1
 */
function formatDate(date) {
  const WEEKDAYS = [
    'Sunday', 'Monday', 'Tuesday', 'Wednesday',
    'Thursday', 'Friday', 'Saturday',
  ];
  const MONTHS = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];

  const weekday = WEEKDAYS[date.getDay()];
  const month   = MONTHS[date.getMonth()];
  const day     = String(date.getDate()).padStart(2, '0');
  const year    = date.getFullYear();

  return `${weekday}, ${month} ${day}, ${year}`;
}

/**
 * Formats a Date object as a zero-padded "HH:MM:SS" string.
 * Example: "09:05:03"
 *
 * @param {Date} date
 * @returns {string}
 *
 * Requirements: 1.2
 */
function formatTime(date) {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  const ss = String(date.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

/**
 * Returns true iff the trimmed length of `str` is in the inclusive range [1, 50].
 *
 * @param {string} str
 * @returns {boolean}
 *
 * Requirements: 2.1, 2.3, 2.4
 */
function validateUserName(str) {
  const trimmed = str.trim();
  return trimmed.length >= 1 && trimmed.length <= 50;
}

// === STORAGE SERVICE ===

const StorageService = {
  /**
   * Reads and JSON-parses a value from localStorage.
   * Returns `fallback` on any error (missing key, invalid JSON, storage unavailable).
   *
   * @param {string} key
   * @param {*} fallback
   * @returns {*}
   */
  load(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return fallback;
      return JSON.parse(raw);
    } catch (err) {
      console.warn(`[StorageService] Could not load key "${key}":`, err);
      return fallback;
    }
  },

  /**
   * JSON-serialises `value` and writes it to localStorage under `key`.
   * On any error dispatches a custom "storage-error" event on document
   * so widgets can show an error banner. Never throws.
   *
   * @param {string} key
   * @param {*} value
   */
  save(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (err) {
      console.warn(`[StorageService] Could not save key "${key}":`, err);
      document.dispatchEvent(
        new CustomEvent('storage-error', {
          detail: { key, error: err },
          bubbles: true,
        })
      );
    }
  },

  /**
   * Loads all four persisted keys, validates each value's type,
   * and returns an object with correct defaults for any missing or invalid data.
   *
   * @returns {{ tasks: Array, quickLinks: Array, userName: string, theme: string }}
   */
  loadAll() {
    // Load raw values with type-safe fallbacks
    const rawTasks = this.load(STORAGE_KEYS.TASKS, []);
    const rawQuickLinks = this.load(STORAGE_KEYS.QUICK_LINKS, []);
    const rawUserName = this.load(STORAGE_KEYS.USER_NAME, '');
    const rawTheme = this.load(STORAGE_KEYS.THEME, 'light');

    // Validate types and apply defaults per Requirement 15.2 / 15.3
    const tasks = Array.isArray(rawTasks) ? rawTasks : [];
    const quickLinks = Array.isArray(rawQuickLinks) ? rawQuickLinks : [];
    const userName = typeof rawUserName === 'string' ? rawUserName : '';
    const theme = rawTheme === 'light' || rawTheme === 'dark' ? rawTheme : 'light';

    return { tasks, quickLinks, userName, theme };
  },
};

// === APP STATE ===

/**
 * AppState — single source of truth for all in-memory application data.
 * Populated by StorageService.loadAll() during bootstrap; never exported.
 *
 * Requirements: 15.5
 */
const AppState = {
  tasks: [],
  quickLinks: [],
  userName: "",
  theme: "light",
  timer: {
    remaining: 1500,       // seconds (25 minutes)
    status: "idle",        // "idle" | "running" | "paused" | "done"
    intervalId: null,
  },
};

// === GREETING WIDGET ===

/**
 * renderGreeting() — writes the greeting text and formatted date to the DOM.
 *
 * Reads AppState.userName and the current time to build the greeting string.
 * If a name is stored, the greeting is: "<prefix>, <name>!"
 * Otherwise: "<prefix>!"
 *
 * Updates:
 *   #greeting-text — greeting string
 *   #date-display  — formatted date string ("Weekday, Month DD, YYYY")
 *
 * Requirements: 1.1, 1.3, 1.8, 2.5, 2.6
 */
function renderGreeting() {
  const now = new Date();
  const prefix = getGreetingPrefix(now.getHours());
  const name = AppState.userName ? AppState.userName.trim() : '';

  const greetingEl = document.getElementById('greeting-text');
  const dateEl = document.getElementById('date-display');

  if (greetingEl) {
    greetingEl.textContent = name ? `${prefix}, ${name}!` : `${prefix}!`;
  }

  if (dateEl) {
    dateEl.textContent = formatDate(now);
  }
}

/**
 * updateClock() — writes the current time to #time-display.
 *
 * Wraps `new Date()` in a try/catch. If the resulting date is invalid
 * (isNaN(date.getTime())), sets the display to "Time unavailable".
 *
 * Requirements: 1.2, 1.9
 */
function updateClock() {
  const timeEl = document.getElementById('time-display');
  if (!timeEl) return;

  try {
    const now = new Date();
    if (isNaN(now.getTime())) {
      timeEl.textContent = 'Time unavailable';
    } else {
      timeEl.textContent = formatTime(now);
    }
  } catch (err) {
    timeEl.textContent = 'Time unavailable';
  }
}

/**
 * startClock() — starts a 1-second interval that calls updateClock().
 *
 * Also calls updateClock() immediately so the time is visible at once
 * rather than waiting for the first tick.
 *
 * Requirements: 1.2, 1.9
 */
function startClock() {
  updateClock();
  setInterval(updateClock, 1000);
}

/**
 * handleNameSubmit(e) — form submit handler for the name form.
 *
 * Validates the input with validateUserName():
 *   - On success: trims and saves the name to AppState.userName and
 *     localStorage, calls renderGreeting(), and clears #name-error.
 *   - On failure: shows a validation message in #name-error, preserves
 *     the existing AppState.userName, and does not write to storage.
 *
 * Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7
 *
 * @param {Event} e - The form submit event
 */
function handleNameSubmit(e) {
  e.preventDefault();

  const input = document.getElementById('name-input');
  const errorEl = document.getElementById('name-error');
  const rawValue = input ? input.value : '';

  if (validateUserName(rawValue)) {
    // Valid — persist and re-render
    AppState.userName = rawValue.trim();
    StorageService.save(STORAGE_KEYS.USER_NAME, AppState.userName);
    renderGreeting();
    if (errorEl) errorEl.textContent = '';
  } else {
    // Invalid — show error, leave AppState and storage unchanged
    if (errorEl) {
      if (!rawValue.trim()) {
        errorEl.textContent = 'Name cannot be empty.';
      } else {
        errorEl.textContent = 'Name must be 50 characters or fewer.';
      }
    }
  }
}

/**
 * initGreeting() — bootstraps the Greeting Widget.
 *
 * 1. Pre-populates the name input from AppState.userName (restored from
 *    localStorage before this function is called by initApp).
 * 2. Calls renderGreeting() for an immediate first render.
 * 3. Calls startClock() to begin the 1-second time update interval.
 * 4. Attaches the submit handler to #name-form.
 *
 * Requirements: 1.1, 1.2, 1.3, 1.8, 1.9, 2.1, 2.2, 2.7
 */
function initGreeting() {
  // Pre-populate input with the stored name
  const input = document.getElementById('name-input');
  if (input && AppState.userName) {
    input.value = AppState.userName;
  }

  // Initial render (completes well within the 1-second requirement)
  renderGreeting();

  // Start the live clock
  startClock();

  // Wire the name form
  const form = document.getElementById('name-form');
  if (form) {
    form.addEventListener('submit', handleNameSubmit);
  }
}

// === FOCUS TIMER ===

/**
 * Formats a number of seconds as a zero-padded "MM:SS" string.
 * Example: 90 → "01:30", 0 → "00:00", 1500 → "25:00"
 *
 * @param {number} seconds - Integer in [0, 1500]
 * @returns {string}
 *
 * Requirements: 3.1, 3.3
 */
function formatTimerDisplay(seconds) {
  const mm = String(Math.floor(seconds / 60)).padStart(2, '0');
  const ss = String(seconds % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

/**
 * renderTimer() — updates the timer display and button disabled states
 * based on AppState.timer.status.
 *
 * State machine for button enable/disable:
 *   idle:    Start=enabled,  Stop=disabled, Reset=disabled
 *   running: Start=disabled, Stop=enabled,  Reset=enabled
 *   paused:  Start=enabled,  Stop=disabled, Reset=enabled
 *   done:    Start=enabled,  Stop=disabled, Reset=enabled
 *
 * Requirements: 3.1, 3.3, 3.4, 3.7, 3.8, 3.9, 3.10
 */
function renderTimer() {
  const displayEl  = document.getElementById('timer-display');
  const startBtn   = document.getElementById('timer-start');
  const stopBtn    = document.getElementById('timer-stop');
  const resetBtn   = document.getElementById('timer-reset');

  if (displayEl) {
    displayEl.textContent = formatTimerDisplay(AppState.timer.remaining);
  }

  const s = AppState.timer.status;

  // Start button: enabled unless running
  if (startBtn)  startBtn.disabled  = (s === 'running');
  // Stop button: enabled only while running
  if (stopBtn)   stopBtn.disabled   = (s !== 'running');
  // Reset button: disabled only when idle
  if (resetBtn)  resetBtn.disabled  = (s === 'idle');
}

/**
 * startTimer() — starts the countdown interval.
 *
 * No-op if AppState.timer.status is already "running".
 * Otherwise sets a 1-second interval that calls tickTimer(),
 * stores the interval ID, sets status to "running", and re-renders.
 *
 * Requirements: 3.2, 3.4, 3.5
 */
function startTimer() {
  if (AppState.timer.status === 'running') return;

  AppState.timer.intervalId = setInterval(tickTimer, 1000);
  AppState.timer.status = 'running';
  renderTimer();
}

/**
 * stopTimer() — pauses the countdown.
 *
 * Clears the running interval, sets status to "paused", and re-renders.
 * Remaining time is preserved so the timer can be resumed.
 *
 * Requirements: 3.5, 3.6
 */
function stopTimer() {
  clearInterval(AppState.timer.intervalId);
  AppState.timer.intervalId = null;
  AppState.timer.status = 'paused';
  renderTimer();
}

/**
 * resetTimer() — resets the countdown to 25 minutes.
 *
 * Clears any running interval, resets remaining to 1500 s,
 * sets status to "idle", hides the completion indicator, and re-renders.
 *
 * Requirements: 3.5, 3.7, 3.8
 */
function resetTimer() {
  clearInterval(AppState.timer.intervalId);
  AppState.timer.intervalId = null;
  AppState.timer.remaining  = 1500;
  AppState.timer.status     = 'idle';

  // Hide completion indicator if visible
  const completionEl = document.getElementById('timer-completion');
  if (completionEl) completionEl.hidden = true;

  renderTimer();
}

/**
 * tickTimer() — called once per second by the running interval.
 *
 * Decrements AppState.timer.remaining by 1. When it reaches 0:
 *   - Clears the interval.
 *   - Sets status to "done".
 *   - Shows the #timer-completion element.
 *   - Hides the completion indicator after ≥ 3 seconds.
 * Always calls renderTimer() after mutating state.
 *
 * Requirements: 3.3, 3.6, 3.9, 3.10
 */
function tickTimer() {
  if (AppState.timer.remaining > 0) {
    AppState.timer.remaining -= 1;
  }

  if (AppState.timer.remaining === 0) {
    clearInterval(AppState.timer.intervalId);
    AppState.timer.intervalId = null;
    AppState.timer.status = 'done';

    // Show the completion indicator
    const completionEl = document.getElementById('timer-completion');
    if (completionEl) {
      completionEl.hidden = false;
      // Hide it again after 3 seconds (minimum display of 3 s per spec)
      setTimeout(function () {
        completionEl.hidden = true;
      }, 3000);
    }
  }

  renderTimer();
}

/**
 * initTimer() — bootstraps the Focus Timer widget.
 *
 * 1. Calls renderTimer() for the initial display of 25:00 and correct
 *    button states (idle: Start enabled, Stop/Reset disabled).
 * 2. Wires click handlers to #timer-start, #timer-stop, #timer-reset.
 *
 * Requirements: 3.1, 3.2, 3.4, 3.5, 3.7
 */
function initTimer() {
  renderTimer();

  const startBtn = document.getElementById('timer-start');
  const stopBtn  = document.getElementById('timer-stop');
  const resetBtn = document.getElementById('timer-reset');

  if (startBtn) startBtn.addEventListener('click', startTimer);
  if (stopBtn)  stopBtn.addEventListener('click', stopTimer);
  if (resetBtn) resetBtn.addEventListener('click', resetTimer);
}

// === TODO MANAGER ===

/**
 * Tracks the ID of the task currently in edit mode.
 * Only one task can be in edit mode at a time.
 * null when no task is being edited.
 */
let _editingTaskId = null;

/**
 * Generates a unique task/link ID by combining the current timestamp with a
 * random 6-character alphanumeric suffix.
 *
 * Format: "<Date.now()>_<6-char alphanum>"
 * Example: "1752825600000_a3Bc9x"
 *
 * The timestamp component ensures monotonic ordering; the random suffix makes
 * collisions practically impossible even when multiple IDs are generated within
 * the same millisecond.
 *
 * @returns {string}
 *
 * Requirements: 15.4
 */
function generateId() {
  const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let suffix = '';
  for (let i = 0; i < 6; i++) {
    suffix += CHARS.charAt(Math.floor(Math.random() * CHARS.length));
  }
  return `${Date.now()}_${suffix}`;
}

/**
 * Returns true iff the trimmed length of `str` is in the inclusive range [1, 200].
 *
 * Empty strings, whitespace-only strings, and strings exceeding 200 characters
 * after trimming all return false.
 *
 * @param {string} str
 * @returns {boolean}
 *
 * Requirements: 4.1, 4.4, 4.6, 5.4, 5.5
 */
function validateTaskText(str) {
  const trimmed = str.trim();
  return trimmed.length >= 1 && trimmed.length <= 200;
}

/**
 * Returns true if `AppState.tasks` already contains an incomplete task whose
 * lowercased, trimmed text matches the lowercased, trimmed `text` candidate.
 *
 * Pass `excludeId` when validating an edit so the task being edited is not
 * compared against itself.
 *
 * Completed tasks are ignored — the same text may be re-used once a task with
 * that text has been marked done.
 *
 * @param {string} text       - Candidate task text (trimmed + lowercased internally)
 * @param {string} [excludeId] - ID of the task to exclude from the check (for edits)
 * @returns {boolean}
 *
 * Requirements: 4.5, 5.6
 */
function isDuplicateTask(text, excludeId) {
  const normalised = text.trim().toLowerCase();
  return AppState.tasks.some(function (task) {
    if (task.completed) return false;
    if (excludeId !== undefined && task.id === excludeId) return false;
    return task.text.trim().toLowerCase() === normalised;
  });
}

// === TODO MANAGER (CRUD and DOM rendering) ===

/**
 * renderTasks() — performs a full re-render of the #task-list element.
 *
 * Clears the list and rebuilds it from AppState.tasks. If the array is
 * empty, renders an empty-state message "No tasks yet" inside the list.
 *
 * Each task is rendered as a <li data-id="..."> containing:
 *   - A checkbox with aria-label "Mark task complete" or "Mark task incomplete"
 *   - The task text (with line-through styling when completed)
 *   - A Delete button with aria-label "Delete task: [text]"
 *
 * Requirements: 4.2, 4.3, 6.1, 6.2, 6.3, 6.5, 8.1
 */
function renderTasks() {
  const listEl = document.getElementById('task-list');
  if (!listEl) return;

  // Clear current contents
  listEl.innerHTML = '';

  if (AppState.tasks.length === 0) {
    const emptyEl = document.createElement('li');
    emptyEl.className = 'task-empty-state';
    emptyEl.textContent = 'No tasks yet';
    listEl.appendChild(emptyEl);
    return;
  }

  AppState.tasks.forEach(function (task) {
    const li = document.createElement('li');
    li.className = 'task-item' + (task.completed ? ' task-item--completed' : '');
    li.dataset.id = task.id;

    // If this task is in edit mode, render the edit row instead
    if (task.id === _editingTaskId) {
      // Inline edit input
      const editInput = document.createElement('input');
      editInput.type = 'text';
      editInput.className = 'task-edit-input';
      editInput.value = task.text;
      editInput.setAttribute('aria-label', 'Edit task text');
      editInput.setAttribute('maxlength', '200');

      // Inline edit error
      const editErrorEl = document.createElement('span');
      editErrorEl.className = 'task-edit-error';
      editErrorEl.setAttribute('aria-live', 'polite');
      editErrorEl.style.color = 'var(--color-danger, red)';
      editErrorEl.style.fontSize = '0.85em';

      // Save button
      const saveBtn = document.createElement('button');
      saveBtn.type = 'button';
      saveBtn.className = 'task-save-btn';
      saveBtn.textContent = 'Save';
      saveBtn.setAttribute('aria-label', 'Save task edit');
      saveBtn.addEventListener('click', function () {
        exitEditMode(task.id, true);
      });

      // Cancel button
      const cancelBtn = document.createElement('button');
      cancelBtn.type = 'button';
      cancelBtn.className = 'task-cancel-btn';
      cancelBtn.textContent = 'Cancel';
      cancelBtn.setAttribute('aria-label', 'Cancel task edit');
      cancelBtn.addEventListener('click', function () {
        exitEditMode(task.id, false);
      });

      // Escape key cancels edit
      editInput.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') {
          exitEditMode(task.id, false);
        } else if (e.key === 'Enter') {
          exitEditMode(task.id, true);
        }
      });

      li.appendChild(editInput);
      li.appendChild(editErrorEl);
      li.appendChild(saveBtn);
      li.appendChild(cancelBtn);
      listEl.appendChild(li);

      // Set focus after appending to DOM (deferred so element is in document)
      requestAnimationFrame(function () {
        editInput.focus();
        // Place cursor at end of text
        editInput.setSelectionRange(editInput.value.length, editInput.value.length);
      });
      return;
    }

    // Completion checkbox
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = task.completed;
    checkbox.className = 'task-checkbox';
    checkbox.setAttribute(
      'aria-label',
      task.completed ? 'Mark task incomplete' : 'Mark task complete'
    );
    checkbox.addEventListener('change', function () {
      toggleTask(task.id);
    });

    // Task text span
    const textEl = document.createElement('span');
    textEl.className = 'task-text';
    textEl.textContent = task.text;
    if (task.completed) {
      textEl.style.textDecoration = 'line-through';
    }

    // Edit button (only for incomplete tasks)
    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'task-edit-btn';
    editBtn.textContent = 'Edit';
    editBtn.setAttribute('aria-label', 'Edit task: ' + task.text);
    editBtn.addEventListener('click', function () {
      enterEditMode(task.id);
    });

    // Delete button
    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'task-delete-btn';
    deleteBtn.textContent = 'Delete';
    deleteBtn.setAttribute('aria-label', 'Delete task: ' + task.text);
    deleteBtn.addEventListener('click', function () {
      deleteTask(task.id);
    });

    li.appendChild(checkbox);
    li.appendChild(textEl);
    li.appendChild(editBtn);
    li.appendChild(deleteBtn);
    listEl.appendChild(li);
  });
}

/**
 * handleAddTask(e) — submit handler for the #add-task-form.
 *
 * Reads the value from #task-input and validates it:
 *   - Empty / whitespace-only → shows "Task cannot be empty." in #task-error
 *   - Exceeds 200 characters  → shows "Task must be 200 characters or fewer." in #task-error
 *   - Duplicate (case-insensitive) → shows "A task with that name already exists." in #task-error
 *   - On failure: input is NOT cleared; focus is retained
 *   - On success: trims the text, calls addTask(), clears the input and #task-error
 *
 * Requirements: 4.1, 4.4, 4.5, 4.6, 4.7
 *
 * @param {Event} e - The form submit event
 */
function handleAddTask(e) {
  e.preventDefault();

  const input   = document.getElementById('task-input');
  const errorEl = document.getElementById('task-error');
  const rawValue = input ? input.value : '';

  // Clear previous error
  if (errorEl) errorEl.textContent = '';

  if (!validateTaskText(rawValue)) {
    if (errorEl) {
      if (!rawValue.trim()) {
        errorEl.textContent = 'Task cannot be empty.';
      } else {
        errorEl.textContent = 'Task must be 200 characters or fewer.';
      }
    }
    return; // do not clear input on failure
  }

  const trimmed = rawValue.trim();

  if (isDuplicateTask(trimmed)) {
    if (errorEl) {
      errorEl.textContent = 'A task with that name already exists.';
    }
    return; // do not clear input on failure
  }

  // Valid — add the task and clear the form
  addTask(trimmed);
  if (input) input.value = '';
  if (errorEl) errorEl.textContent = '';
}

/**
 * addTask(description) — appends a new task to AppState.tasks.
 *
 * Generates a unique ID via generateId(), builds the task object with
 * completed: false, appends it to AppState.tasks, persists the updated
 * array via StorageService.save(), and calls renderTasks().
 *
 * Requirements: 4.2, 4.3, 8.1, 8.3
 *
 * @param {string} description - Already-trimmed, validated task text
 */
function addTask(description) {
  const task = {
    id:        generateId(),
    text:      description,
    completed: false,
  };

  AppState.tasks.push(task);
  StorageService.save(STORAGE_KEYS.TASKS, AppState.tasks);
  renderTasks();
}

/**
 * deleteTask(id) — removes the task with the given ID from AppState.tasks.
 *
 * Optimistically removes the task then attempts to persist. If the save
 * fails, the storage-error event is dispatched by StorageService.save()
 * automatically; the task remains removed from memory (in-session work is
 * not rolled back). Calls renderTasks() whether or not the save succeeded.
 *
 * Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 8.3
 *
 * @param {string} id - ID of the task to delete
 */
function deleteTask(id) {
  AppState.tasks = AppState.tasks.filter(function (task) {
    return task.id !== id;
  });
  StorageService.save(STORAGE_KEYS.TASKS, AppState.tasks);
  renderTasks();
}

/**
 * toggleTask(id) — flips the completed state of the task with the given ID.
 *
 * If the save to localStorage fails, StorageService dispatches a
 * storage-error event; the in-memory state is kept at the toggled value
 * (consistent with the design's error-handling policy). Calls renderTasks().
 *
 * Requirements: 7.1, 7.2, 7.3, 7.4, 8.3
 *
 * @param {string} id - ID of the task to toggle
 */
function toggleTask(id) {
  AppState.tasks = AppState.tasks.map(function (task) {
    if (task.id === id) {
      return Object.assign({}, task, { completed: !task.completed });
    }
    return task;
  });
  StorageService.save(STORAGE_KEYS.TASKS, AppState.tasks);
  renderTasks();
}

/**
 * enterEditMode(id) — switches the task row for the given ID into an inline
 * edit input, pre-filled with the task's current text.
 *
 * If another task is already in edit mode, that edit is first exited without
 * saving (exitEditMode(existingId, false)). Only one task can be in edit
 * mode at a time.
 *
 * After renderTasks() re-renders the list, the input receives focus and
 * the cursor is placed at the end of the text.
 *
 * Requirements: 5.1, 5.2, 5.3, 8.3
 *
 * @param {string} id - ID of the task to enter edit mode for
 */
function enterEditMode(id) {
  // Close any currently-open edit without saving
  if (_editingTaskId !== null && _editingTaskId !== id) {
    exitEditMode(_editingTaskId, false);
    // exitEditMode calls renderTasks, which resets _editingTaskId — set again
  }

  _editingTaskId = id;
  renderTasks();
}

/**
 * exitEditMode(id, save) — exits inline edit mode for the given task.
 *
 * If save is true:
 *   - Reads the current value from the edit input in the DOM.
 *   - Validates with validateTaskText(); shows an inline error on failure.
 *   - Checks for duplicates with isDuplicateTask(text, id); shows an inline
 *     error on failure.
 *   - On success calls editTask(id, newText), which saves and re-renders.
 *   - On failure leaves edit mode open (does NOT re-render).
 *
 * If save is false:
 *   - Clears _editingTaskId and re-renders with the original task text.
 *
 * Requirements: 5.4, 5.5, 5.6, 5.7, 5.8, 8.3
 *
 * @param {string}  id   - ID of the task being edited
 * @param {boolean} save - true to attempt to save; false to discard
 */
function exitEditMode(id, save) {
  if (!save) {
    _editingTaskId = null;
    renderTasks();
    return;
  }

  // Locate the edit input in the live DOM
  const listEl = document.getElementById('task-list');
  const li = listEl ? listEl.querySelector('[data-id="' + id + '"]') : null;
  const editInput = li ? li.querySelector('.task-edit-input') : null;
  const editErrorEl = li ? li.querySelector('.task-edit-error') : null;

  const rawValue = editInput ? editInput.value : '';

  // Validate text length
  if (!validateTaskText(rawValue)) {
    if (editErrorEl) {
      if (!rawValue.trim()) {
        editErrorEl.textContent = 'Task cannot be empty.';
      } else {
        editErrorEl.textContent = 'Task must be 200 characters or fewer.';
      }
    }
    if (editInput) editInput.focus();
    return; // stay in edit mode
  }

  const trimmed = rawValue.trim();

  // Check for duplicate (excluding the task being edited)
  if (isDuplicateTask(trimmed, id)) {
    if (editErrorEl) {
      editErrorEl.textContent = 'A task with that name already exists.';
    }
    if (editInput) editInput.focus();
    return; // stay in edit mode
  }

  // All validation passed — save
  _editingTaskId = null;
  editTask(id, trimmed);
}

/**
 * editTask(id, newText) — updates the text of an existing task.
 *
 * Validates that newText is 1–200 characters after trimming and is not a
 * duplicate of another incomplete task (excluding the task being edited).
 * On failure throws no exception but returns without mutating state.
 * On success updates task.text in AppState.tasks, persists via
 * StorageService.save(), and calls renderTasks().
 *
 * Requirements: 5.4, 5.5, 5.6, 5.7, 5.8, 8.3
 *
 * @param {string} id      - ID of the task to update
 * @param {string} newText - Already-trimmed, validated new task text
 */
function editTask(id, newText) {
  const trimmed = newText.trim();

  // Guard: validate text length
  if (!validateTaskText(trimmed)) return;

  // Guard: check for duplicate (excluding self)
  if (isDuplicateTask(trimmed, id)) return;

  // Mutate the matching task in-place
  AppState.tasks = AppState.tasks.map(function (task) {
    if (task.id === id) {
      return Object.assign({}, task, { text: trimmed });
    }
    return task;
  });

  StorageService.save(STORAGE_KEYS.TASKS, AppState.tasks);
  renderTasks();
}

/**
 * initTodos() — bootstraps the Todo Manager widget.
 *
 * 1. Calls renderTasks() for an immediate first render using the tasks
 *    already loaded into AppState by initApp().
 * 2. Wires the submit handler to #add-task-form.
 *
 * Requirements: 4.1, 4.2, 4.7, 6.1, 8.1
 */
function initTodos() {
  renderTasks();

  const form = document.getElementById('add-task-form');
  if (form) {
    form.addEventListener('submit', handleAddTask);
  }
}

// === QUICK LINKS ===

/**
 * Normalises a URL string by ensuring it begins with a valid scheme.
 *
 * If the URL already starts with "http://" or "https://" (case-insensitive),
 * it is returned unchanged. Otherwise "https://" is prepended.
 *
 * This function is idempotent: calling it twice on the same input produces
 * the same result as calling it once.
 *
 * @param {string} url
 * @returns {string}
 *
 * Requirements: 9.4
 */
function normaliseUrl(url) {
  if (/^https?:\/\//i.test(url)) {
    return url;
  }
  return 'https://' + url;
}

/**
 * Returns true if `AppState.quickLinks` already contains a link whose
 * normalised URL matches the normalised form of the given `url`
 * (case-insensitive comparison).
 *
 * @param {string} url - Candidate URL (normalised internally before comparison)
 * @returns {boolean}
 *
 * Requirements: 9.5
 */
function isDuplicateUrl(url) {
  const normalisedCandidate = normaliseUrl(url).toLowerCase();
  return AppState.quickLinks.some(function (link) {
    return normaliseUrl(link.url).toLowerCase() === normalisedCandidate;
  });
}

/**
 * Returns true iff the trimmed length of `str` is in the inclusive range [1, 30].
 *
 * Empty strings, whitespace-only strings, and strings exceeding 30 characters
 * after trimming all return false.
 *
 * @param {string} str
 * @returns {boolean}
 *
 * Requirements: 9.3
 */
function validateLinkLabel(str) {
  const trimmed = str.trim();
  return trimmed.length >= 1 && trimmed.length <= 30;
}

/**
 * renderLinks() — performs a full re-render of the #links-list element.
 *
 * Clears the list and rebuilds it from AppState.quickLinks. If the array is
 * empty, renders an empty-state message "No links yet" inside the list.
 *
 * Each link is rendered as a <li data-id="..."> containing:
 *   - An <a> with target="_blank" rel="noopener noreferrer" and aria-label "Open [label]"
 *   - If the link has an empty/missing URL: error indicator, href="#", click returns false
 *   - A Delete button with aria-label "Delete link: [label]"
 *
 * Requirements: 9.1, 9.2, 10.1, 10.2, 10.3, 10.5, 11.1, 11.2, 11.3, 12.1
 */
function renderLinks() {
  const listEl = document.getElementById('links-list');
  if (!listEl) return;

  // Clear current contents
  listEl.innerHTML = '';

  if (AppState.quickLinks.length === 0) {
    const emptyEl = document.createElement('li');
    emptyEl.className = 'link-empty-state';
    emptyEl.textContent = 'No links yet';
    listEl.appendChild(emptyEl);
    return;
  }

  AppState.quickLinks.forEach(function (link) {
    const li = document.createElement('li');
    li.className = 'link-item';
    li.dataset.id = link.id;

    const hasUrl = link.url && link.url.trim().length > 0;

    // Anchor element
    const anchor = document.createElement('a');
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    anchor.setAttribute('aria-label', 'Open ' + link.label);
    anchor.className = 'link-anchor';

    if (hasUrl) {
      anchor.href = link.url;
      anchor.textContent = link.label;
    } else {
      // Invalid/empty URL — error indicator, no navigation
      anchor.href = '#';
      anchor.textContent = link.label;
      anchor.addEventListener('click', function () { return false; });

      const errorIndicator = document.createElement('span');
      errorIndicator.className = 'link-url-error-indicator';
      errorIndicator.setAttribute('aria-label', 'Invalid or missing URL');
      errorIndicator.textContent = ' ⚠';
      anchor.appendChild(errorIndicator);
    }

    // Delete button
    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'link-delete-btn';
    deleteBtn.textContent = 'Delete';
    deleteBtn.setAttribute('aria-label', 'Delete link: ' + link.label);
    deleteBtn.addEventListener('click', function () {
      deleteLink(link.id);
    });

    li.appendChild(anchor);
    li.appendChild(deleteBtn);
    listEl.appendChild(li);
  });
}

/**
 * handleAddLink(e) — submit handler for the #add-link-form.
 *
 * Reads values from #link-label-input and #link-url-input and validates:
 *   - Label: must pass validateLinkLabel (1–30 chars trimmed)
 *   - URL: must be non-empty
 *   - On validation failure: shows inline messages in #link-label-error /
 *     #link-url-error adjacent to invalid fields; does not clear inputs
 *   - On duplicate URL (after normalisation): shows message in #link-url-error
 *   - On success: normalises URL, calls addLink(), clears the inputs and errors
 *
 * Requirements: 9.3, 9.4, 9.5, 9.6, 9.7, 10.4
 *
 * @param {Event} e - The form submit event
 */
function handleAddLink(e) {
  e.preventDefault();

  const labelInput   = document.getElementById('link-label-input');
  const urlInput     = document.getElementById('link-url-input');
  const labelErrorEl = document.getElementById('link-label-error');
  const urlErrorEl   = document.getElementById('link-url-error');

  const rawLabel = labelInput ? labelInput.value : '';
  const rawUrl   = urlInput   ? urlInput.value   : '';

  // Clear previous errors
  if (labelErrorEl) labelErrorEl.textContent = '';
  if (urlErrorEl)   urlErrorEl.textContent   = '';

  let hasError = false;

  // Validate label
  if (!validateLinkLabel(rawLabel)) {
    if (labelErrorEl) {
      if (!rawLabel.trim()) {
        labelErrorEl.textContent = 'Label cannot be empty.';
      } else {
        labelErrorEl.textContent = 'Label must be 30 characters or fewer.';
      }
    }
    hasError = true;
  }

  // Validate URL non-empty
  if (!rawUrl.trim()) {
    if (urlErrorEl) {
      urlErrorEl.textContent = 'URL cannot be empty.';
    }
    hasError = true;
  }

  if (hasError) return;

  // Normalise URL and check for duplicates
  const normalisedUrl = normaliseUrl(rawUrl.trim());

  if (isDuplicateUrl(normalisedUrl)) {
    if (urlErrorEl) {
      urlErrorEl.textContent = 'A link with that URL already exists.';
    }
    return;
  }

  // Valid — add the link and clear the form
  addLink(rawLabel.trim(), normalisedUrl);
  if (labelInput) labelInput.value = '';
  if (urlInput)   urlInput.value   = '';
  if (labelErrorEl) labelErrorEl.textContent = '';
  if (urlErrorEl)   urlErrorEl.textContent   = '';
}

/**
 * addLink(label, url) — appends a new link to AppState.quickLinks.
 *
 * Generates a unique ID via generateId(), normalises the URL, appends the
 * link object to AppState.quickLinks, and persists via StorageService.save().
 * If the save fails (StorageService dispatches storage-error automatically),
 * the link is removed from the in-memory list so state stays consistent.
 * Always calls renderLinks() to update the DOM.
 *
 * Requirements: 9.1, 9.2, 9.4, 10.1, 10.2, 12.3, 12.4
 *
 * @param {string} label - Already-trimmed, validated link label
 * @param {string} url   - Already-normalised URL
 */
function addLink(label, url) {
  const link = {
    id:    generateId(),
    label: label,
    url:   normaliseUrl(url),
  };

  AppState.quickLinks.push(link);

  try {
    localStorage.setItem(
      STORAGE_KEYS.QUICK_LINKS,
      JSON.stringify(AppState.quickLinks)
    );
  } catch (err) {
    // Save failed — remove the link we just added to keep memory consistent
    AppState.quickLinks = AppState.quickLinks.filter(function (l) {
      return l.id !== link.id;
    });
    console.warn('[addLink] Could not save quick links:', err);
    document.dispatchEvent(
      new CustomEvent('storage-error', {
        detail: { key: STORAGE_KEYS.QUICK_LINKS, error: err },
        bubbles: true,
      })
    );
  }

  renderLinks();
}

/**
 * deleteLink(id) — removes the link with the given ID from AppState.quickLinks.
 *
 * Optimistically removes the link, then attempts to persist. If the save
 * fails, the link is restored (retained) and a storage-error event is
 * dispatched. Calls renderLinks() to update the DOM.
 *
 * Requirements: 10.3, 10.4, 10.5, 12.3, 12.4
 *
 * @param {string} id - ID of the link to delete
 */
function deleteLink(id) {
  const previous = AppState.quickLinks.slice();

  AppState.quickLinks = AppState.quickLinks.filter(function (link) {
    return link.id !== id;
  });

  try {
    localStorage.setItem(
      STORAGE_KEYS.QUICK_LINKS,
      JSON.stringify(AppState.quickLinks)
    );
  } catch (err) {
    // Save failed — restore the previous list
    AppState.quickLinks = previous;
    console.warn('[deleteLink] Could not save quick links:', err);
    document.dispatchEvent(
      new CustomEvent('storage-error', {
        detail: { key: STORAGE_KEYS.QUICK_LINKS, error: err },
        bubbles: true,
      })
    );
  }

  renderLinks();
}

/**
 * initLinks() — bootstraps the Quick Links widget.
 *
 * 1. Calls renderLinks() for an immediate first render using the links
 *    already loaded into AppState by initApp().
 * 2. Wires the submit handler to #add-link-form.
 *
 * Requirements: 9.1, 9.2, 9.6, 12.1
 */
function initLinks() {
  renderLinks();

  const form = document.getElementById('add-link-form');
  if (form) {
    form.addEventListener('submit', handleAddLink);
  }
}

// === THEME ===

/**
 * applyTheme(theme) — sets or removes the data-theme attribute on <html>.
 *
 * Setting `data-theme="dark"` activates the dark-mode CSS custom property
 * overrides defined on `[data-theme="dark"]` in style.css. Passing "light"
 * removes the attribute so the `:root` defaults (light theme) take effect.
 *
 * This function is called both by the inline <head> script (before first
 * paint) and by initTheme() / toggleTheme() at runtime.
 *
 * Requirements: 13.1, 13.2, 13.5, 13.6, 13.7
 *
 * @param {"light"|"dark"} theme
 */
function applyTheme(theme) {
  if (theme === "dark") {
    document.documentElement.dataset.theme = "dark";
  } else {
    delete document.documentElement.dataset.theme;
  }
}

/**
 * initTheme() — applies the stored theme and wires the toggle button.
 *
 * Reads `AppState.theme` (already populated by StorageService.loadAll()
 * in initApp) and delegates to applyTheme(). Then attaches a click handler
 * to the #theme-toggle button so users can switch themes at any time.
 *
 * Requirements: 13.1, 13.8
 */
function initTheme() {
  // Apply the persisted (or default) theme on startup.
  applyTheme(AppState.theme);

  const toggleBtn = document.getElementById("theme-toggle");
  if (toggleBtn) {
    toggleBtn.addEventListener("click", toggleTheme);
  }
}

/**
 * toggleTheme() — flips the active theme and persists the new value.
 *
 * Switches AppState.theme between "light" and "dark", calls applyTheme()
 * to update the DOM immediately, and saves the new value to localStorage
 * via StorageService.save() so the preference survives a page reload.
 *
 * Requirements: 13.2, 13.5, 13.9
 */
function toggleTheme() {
  AppState.theme = AppState.theme === "dark" ? "light" : "dark";
  applyTheme(AppState.theme);
  StorageService.save(STORAGE_KEYS.THEME, AppState.theme);
}

// === INIT ===

/**
 * initApp() — bootstrap entry point.
 *
 * Loads all persisted state via StorageService.loadAll() and assigns each
 * value into AppState before any widget is initialised. This guarantees that
 * all state is available when widget init functions wire up their event
 * handlers and perform their initial renders.
 *
 * Widget initialisation order:
 *   1. initTheme()    — apply theme before painting other widgets
 *   2. initGreeting() — start clock and render greeting
 *   3. initTimer()    — set up timer controls
 *   4. initTodos()    — render task list and wire add-task form
 *   5. initLinks()    — render links list and wire add-link form
 *
 * Requirements: 15.5
 */
function initApp() {
  // Load all persisted data in one pass; each key falls back to its default
  // if the stored value is absent, corrupt, or the wrong type.
  const stored = StorageService.loadAll();

  AppState.tasks      = stored.tasks;
  AppState.quickLinks = stored.quickLinks;
  AppState.userName   = stored.userName;
  AppState.theme      = stored.theme;
  // AppState.timer is intentionally NOT loaded from storage — it is ephemeral.

  // Initialise each widget in order; all state is ready before any widget
  // reads from AppState or accepts user input.
  initTheme();
  initGreeting();
  initTimer();
  initTodos();
  initLinks();
}

// Start the application once the DOM is fully parsed.
document.addEventListener("DOMContentLoaded", initApp);
