/*
 * app.js — Life Dashboard (ReVou Fully Loaded Edition)
 */

// =============================================================================
// StorageModule — sole interface to localStorage
// =============================================================================
const StorageModule = (function () {
  const KEYS = {
    TASKS: "life_dashboard_tasks",
    LINKS: "life_dashboard_links",
    THEME: "life_dashboard_theme",
    USERNAME: "life_dashboard_username",
    TIMER_MINS: "life_dashboard_timer_mins"
  };

  function save(key, data) {
    try {
      localStorage.setItem(key, JSON.stringify(data));
      return true;
    } catch (e) {
      console.warn("[StorageModule] Storage full or restricted:", e.message);
      return false;
    }
  }

  function load(key) {
    const raw = localStorage.getItem(key);
    if (raw === null) return null;
    try {
      return JSON.parse(raw);
    } catch (e) {
      console.error("[StorageModule] Failed to parse data:", e.message);
      return null;
    }
  }

  return { save, load, KEYS };
})();

// =============================================================================
// ThemeModule — Light & Dark Mode Toggle Handler
// =============================================================================
const ThemeModule = (function () {
  function init() {
    const toggleBtn = document.getElementById('theme-toggle');
    const savedTheme = StorageModule.load(StorageModule.KEYS.THEME) || 'light';
    
    if (savedTheme === 'dark') {
      document.body.classList.add('dark-theme');
    }

    if (toggleBtn) {
      toggleBtn.addEventListener('click', function() {
        document.body.classList.toggle('dark-theme');
        const theme = document.body.classList.contains('dark-theme') ? 'dark' : 'light';
        StorageModule.save(StorageModule.KEYS.THEME, theme);
      });
    }
  }
  return { init };
})();

// =============================================================================
// GreetingModule — Time, Date & Personalized Greeting logic
// =============================================================================
const GreetingModule = (function () {
  function formatTime(date) {
    const hours   = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const seconds = String(date.getSeconds()).padStart(2, '0');
    return hours + ':' + minutes + ':' + seconds;
  }

  function formatDate(date) {
    return date.toLocaleDateString('en-US', {
      weekday: 'long', month: 'long', day: 'numeric', year: 'numeric'
    });
  }

  function getGreeting(hour) {
    if (hour >= 5  && hour <= 11) return 'Good Morning';
    if (hour >= 12 && hour <= 17) return 'Good Afternoon';
    if (hour >= 18 && hour <= 20) return 'Good Evening';
    return 'Good Night';
  }

  function init() {
    const timeEl = document.getElementById('greeting-time');
    const dateEl = document.getElementById('greeting-date');
    const msgEl  = document.getElementById('greeting-message');
    const nameInput = document.getElementById('username-input');

    // Load custom username from Local Storage
    if (nameInput) {
      const savedName = StorageModule.load(StorageModule.KEYS.USERNAME) || '';
      nameInput.value = savedName;
      
      nameInput.addEventListener('input', function() {
        StorageModule.save(StorageModule.KEYS.USERNAME, nameInput.value);
      });
    }

    function tick() {
      const now = new Date();
      if (timeEl) timeEl.textContent = formatTime(now);
      if (dateEl) dateEl.textContent = formatDate(now);
      if (msgEl)  msgEl.textContent  = getGreeting(now.getHours());
    }
    tick();
    setInterval(tick, 1000);
  }

  return { init };
})();

// =============================================================================
// TimerModule — Customizable Pomodoro State Machine
// =============================================================================
const TimerModule = (function () {
  var state = { remaining: 1500, status: 'idle', intervalId: null, defaultMinutes: 25 };
  var displayEl, notificationEl, btnStart, btnStop, btnReset, minsInput;

  function formatTime(seconds) {
    var minutes = Math.floor(seconds / 60);
    var secs = seconds % 60;
    return String(minutes).padStart(2, '0') + ':' + String(secs).padStart(2, '0');
  }

  function updateDisplay() {
    if (displayEl)      displayEl.textContent = formatTime(state.remaining);
    if (notificationEl) notificationEl.style.display = 'none';
    if (btnStart)       btnStart.disabled  = (state.status === 'running');
    if (btnStop)        btnStop.disabled   = (state.status !== 'running');
    if (minsInput)      minsInput.disabled = (state.status === 'running');
  }

  function onComplete() {
    clearInterval(state.intervalId);
    state.intervalId = null;
    state.status = 'idle';
    if (notificationEl) notificationEl.style.display = 'block';
    updateDisplay();
    playAlert();
  }

  function playAlert() {
    try {
      var ctx = new (window.AudioContext || window.webkitAudioContext)();
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = 'sine';
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.4, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.5);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 1.5);
    } catch (e) {
      console.warn('Audio alert unavailable:', e.message);
    }
  }

  function start() {
    if (state.status === 'running') return;
    clearInterval(state.intervalId);
    state.status = 'running';
    state.intervalId = setInterval(function () {
      state.remaining -= 1;
      updateDisplay();
      if (state.remaining <= 0) onComplete();
    }, 1000);
    updateDisplay();
  }

  function stop() {
    if (state.status !== 'running') return;
    clearInterval(state.intervalId);
    state.intervalId = null;
    state.status = 'paused';
    updateDisplay();
  }

  function reset() {
    clearInterval(state.intervalId);
    state.intervalId = null;
    state.remaining = state.defaultMinutes * 60;
    state.status = 'idle';
    updateDisplay();
  }

  function init() {
    displayEl      = document.getElementById('timer-display');
    notificationEl = document.getElementById('timer-notification');
    btnStart       = document.getElementById('btn-start');
    btnStop        = document.getElementById('btn-stop');
    btnReset       = document.getElementById('btn-reset');
    minsInput      = document.getElementById('timer-custom-minutes');

    // Load saved pomodoro duration
    const savedMins = StorageModule.load(StorageModule.KEYS.TIMER_MINS);
    if (savedMins) {
      state.defaultMinutes = parseInt(savedMins, 10);
    }

    if (minsInput) {
      minsInput.value = state.defaultMinutes;
      minsInput.addEventListener('change', function() {
        let val = parseInt(minsInput.value, 10);
        if (isNaN(val) || val < 1) val = 1;
        if (val > 180) val = 180;
        minsInput.value = val;
        state.defaultMinutes = val;
        StorageModule.save(StorageModule.KEYS.TIMER_MINS, val);
        
        if (state.status === 'idle' || state.status === 'paused') {
          state.remaining = val * 60;
          updateDisplay();
        }
      });
    }

    state.remaining = state.defaultMinutes * 60;

    if (btnStart) btnStart.addEventListener('click', start);
    if (btnStop)  btnStop.addEventListener('click', stop);
    if (btnReset) btnReset.addEventListener('click', reset);
    updateDisplay();
  }

  return { init };
})();

// =============================================================================
// TaskModule — Full To-Do CRUD
// =============================================================================
const TaskModule = (function () {
  var tasks = [];
  var taskErrorEl = null, taskListEl  = null;

  function render() {
    if (!taskListEl) return;
    taskListEl.innerHTML = '';
    
    tasks.forEach(function (task) {
      var li = document.createElement('li');
      li.dataset.id = task.id;
      li.className = 'task-item';

      var leftDiv = document.createElement('div');
      leftDiv.className = 'task-item-left';

      var checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.className = 'task-checkbox';
      checkbox.checked = task.completed;

      var span = document.createElement('span');
      span.className = 'task-text';
      span.textContent = task.text;
      if (task.completed) span.classList.add('completed');

      leftDiv.appendChild(checkbox);
      leftDiv.appendChild(span);

      var rightDiv = document.createElement('div');
      rightDiv.className = 'task-item-actions';

      var btnEdit = document.createElement('button');
      btnEdit.className = 'btn-task btn-edit';
      btnEdit.textContent = 'Edit';

      var btnDel = document.createElement('button');
      btnDel.className = 'btn-task btn-delete';
      btnDel.textContent = 'Delete';

      rightDiv.appendChild(btnEdit);
      rightDiv.appendChild(btnDel);

      li.appendChild(leftDiv);
      li.appendChild(rightDiv);
      taskListEl.appendChild(li);
    });
  }

  function addTask(text) {
    var trimmed = (text || '').trim();
    if (!trimmed) {
      if (taskErrorEl) taskErrorEl.textContent = 'Task text cannot be empty.';
      return;
    }
    var task = { id: Date.now(), text: trimmed, completed: false };
    tasks.push(task);
    StorageModule.save(StorageModule.KEYS.TASKS, tasks);
    render();
    if (taskErrorEl) taskErrorEl.textContent = '';
  }

  function editTask(id) {
    var task = tasks.find(function(t) { return t.id === id; });
    if (task) {
      var newText = prompt("Edit your task:", task.text);
      if (newText !== null) {
        newText = newText.trim();
        if (newText) {
          task.text = newText;
          StorageModule.save(StorageModule.KEYS.TASKS, tasks);
          render();
        }
      }
    }
  }

  function deleteTask(id) {
    tasks = tasks.filter(function(t) { return t.id !== id; });
    StorageModule.save(StorageModule.KEYS.TASKS, tasks);
    render();
  }

  function toggleTask(id) {
    var task = tasks.find(function(t) { return t.id === id; });
    if (task) {
      task.completed = !task.completed;
      StorageModule.save(StorageModule.KEYS.TASKS, tasks);
      render();
    }
  }

  function init() {
    taskErrorEl = document.getElementById('task-error');
    taskListEl  = document.getElementById('task-list');
    var btnAddTask = document.getElementById('btn-add-task');
    var taskInput  = document.getElementById('task-input');

    tasks = StorageModule.load(StorageModule.KEYS.TASKS) || [];
    render();

    if (btnAddTask && taskInput) {
      btnAddTask.addEventListener('click', function() {
        addTask(taskInput.value);
        taskInput.value = '';
      });
      taskInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
          addTask(taskInput.value);
          taskInput.value = '';
        }
      });
    }

    if (taskListEl) {
      taskListEl.addEventListener('click', function(e) {
        var li = e.target.closest('li');
        if (!li) return;
        var id = parseInt(li.dataset.id, 10);

        if (e.target.classList.contains('btn-delete')) {
          deleteTask(id);
        } else if (e.target.classList.contains('btn-edit')) {
          editTask(id);
        } else if (e.target.classList.contains('task-checkbox')) {
          toggleTask(id);
        }
      });
    }
  }

  return { init };
})();

// =============================================================================
// LinkModule — Full Quick Links CRUD
// =============================================================================
const LinkModule = (function () {
  var links = [];
  var linkErrorEl = null, linksContainerEl = null;

  function normalizeUrl(url) {
    var trimmed = (url || '').trim();
    if (/^https?:\/\/.+/.test(trimmed)) return trimmed;
    return 'https://' + trimmed;
  }

  function render() {
    if (!linksContainerEl) return;
    linksContainerEl.innerHTML = '';
    
    links.forEach(function (link) {
      var div = document.createElement('div');
      div.className  = 'link-item';
      div.dataset.id = link.id;

      var a = document.createElement('a');
      a.href      = link.url;
      a.target    = '_blank';
      a.rel       = 'noopener noreferrer';
      a.className = 'link-btn';
      a.textContent = link.label;

      var btnDel = document.createElement('button');
      btnDel.className = 'btn-delete-link';
      btnDel.innerHTML = '&times;';
      btnDel.setAttribute('aria-label', 'Delete link');

      div.appendChild(a);
      div.appendChild(btnDel);
      linksContainerEl.appendChild(div);
    });
  }

  function addLink(label, url) {
    var trimmedLabel = (label || '').trim();
    var trimmedUrl = (url || '').trim();

    if (!trimmedLabel || !trimmedUrl) {
      if (linkErrorEl) linkErrorEl.textContent = 'Both fields are required.';
      return;
    }

    var link = { id: Date.now(), label: trimmedLabel, url: normalizeUrl(trimmedUrl) };
    links.push(link);
    StorageModule.save(StorageModule.KEYS.LINKS, links);
    render();
    if (linkErrorEl) linkErrorEl.textContent = '';
  }

  function deleteLink(id) {
    links = links.filter(function(l) { return l.id !== id; });
    StorageModule.save(StorageModule.KEYS.LINKS, links);
    render();
  }

  function init() {
    linkErrorEl      = document.getElementById('link-error');
    linksContainerEl = document.getElementById('links-container');
    var btnAddLink   = document.getElementById('btn-add-link');
    var labelInput   = document.getElementById('link-label-input');
    var urlInput     = document.getElementById('link-url-input');

    links = StorageModule.load(StorageModule.KEYS.LINKS) || [];
    render();

    if (btnAddLink && labelInput && urlInput) {
      btnAddLink.addEventListener('click', function() {
        addLink(labelInput.value, urlInput.value);
        labelInput.value = '';
        urlInput.value = '';
      });
    }

    if (linksContainerEl) {
      linksContainerEl.addEventListener('click', function(e) {
        if (e.target.classList.contains('btn-delete-link')) {
          var item = e.target.closest('.link-item');
          if (item) {
            deleteLink(parseInt(item.dataset.id, 10));
          }
        }
      });
    }
  }

  return { init };
})();

// =============================================================================
// MAIN INITIALIZER
// =============================================================================
document.addEventListener('DOMContentLoaded', function () {
  ThemeModule.init();
  GreetingModule.init();
  TimerModule.init();
  TaskModule.init();
  LinkModule.init();
});