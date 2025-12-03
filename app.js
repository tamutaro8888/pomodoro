// ================== State Management ==================
let state = {
    userName: '',
    todos: [],
    currentFilter: 'all',
    currentTaskId: null,
    timer: {
        mode: 'work', // 'work' or 'break'
        workDuration: 25 * 60, // 25 minutes in seconds
        breakDuration: 5 * 60, // 5 minutes in seconds
        timeRemaining: 25 * 60,
        isRunning: false,
        intervalId: null
    },
    stats: {
        completedPomodoros: 0,
        completedTasks: 0
    }
};

// ================== Local Storage ==================
function saveToLocalStorage() {
    localStorage.setItem('pomodoroAppState', JSON.stringify({
        userName: state.userName,
        todos: state.todos,
        stats: state.stats,
        timer: {
            workDuration: state.timer.workDuration,
            breakDuration: state.timer.breakDuration
        }
    }));
}

function loadFromLocalStorage() {
    const saved = localStorage.getItem('pomodoroAppState');
    if (saved) {
        const data = JSON.parse(saved);
        state.userName = data.userName || '';
        state.todos = data.todos || [];
        state.stats = data.stats || { completedPomodoros: 0, completedTasks: 0 };

        // Load custom timer durations
        if (data.timer) {
            state.timer.workDuration = data.timer.workDuration || 25 * 60;
            state.timer.breakDuration = data.timer.breakDuration || 5 * 60;
        }

        // Set initial time based on current mode
        state.timer.timeRemaining = state.timer.mode === 'work'
            ? state.timer.workDuration
            : state.timer.breakDuration;

        updateStatsDisplay();
        updateUserGreeting();
    }
}

// ================== TODO Functions ==================
function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

function addTodo(text) {
    if (!text.trim()) return;

    const todo = {
        id: generateId(),
        text: text.trim(),
        completed: false,
        createdAt: Date.now()
    };

    state.todos.unshift(todo);
    saveToLocalStorage();
    renderTodos();
    updateTaskCount();
}

function deleteTodo(id) {
    // If deleting the current active task, clear it
    if (state.currentTaskId === id) {
        state.currentTaskId = null;
        updateCurrentTaskDisplay();
    }

    state.todos = state.todos.filter(todo => todo.id !== id);
    saveToLocalStorage();
    renderTodos();
    updateTaskCount();
}

function toggleTodo(id) {
    const todo = state.todos.find(t => t.id === id);
    if (todo) {
        todo.completed = !todo.completed;

        // Update stats if task is being marked as completed
        if (todo.completed) {
            state.stats.completedTasks++;
            updateStatsDisplay();

            // If this was the active task, clear it
            if (state.currentTaskId === id) {
                state.currentTaskId = null;
                updateCurrentTaskDisplay();
            }
        } else {
            state.stats.completedTasks = Math.max(0, state.stats.completedTasks - 1);
            updateStatsDisplay();
        }

        saveToLocalStorage();
        renderTodos();
        updateTaskCount();
    }
}

function selectTask(id) {
    state.currentTaskId = id;
    updateCurrentTaskDisplay();
    renderTodos();
}

function clearCompleted() {
    // Clear current task if it's completed
    if (state.currentTaskId) {
        const currentTask = state.todos.find(t => t.id === state.currentTaskId);
        if (currentTask && currentTask.completed) {
            state.currentTaskId = null;
            updateCurrentTaskDisplay();
        }
    }

    state.todos = state.todos.filter(todo => !todo.completed);
    saveToLocalStorage();
    renderTodos();
    updateTaskCount();
}

function setFilter(filter) {
    state.currentFilter = filter;

    // Update filter button styles
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.filter === filter);
    });

    renderTodos();
}

function getFilteredTodos() {
    switch (state.currentFilter) {
        case 'active':
            return state.todos.filter(todo => !todo.completed);
        case 'completed':
            return state.todos.filter(todo => todo.completed);
        default:
            return state.todos;
    }
}

function updateTaskCount() {
    const activeTodos = state.todos.filter(todo => !todo.completed);
    const count = activeTodos.length;
    document.getElementById('taskCount').textContent = `${count} 個のタスク`;
}

function updateCurrentTaskDisplay() {
    const taskNameEl = document.getElementById('currentTaskName');

    if (state.currentTaskId) {
        const task = state.todos.find(t => t.id === state.currentTaskId);
        if (task && !task.completed) {
            taskNameEl.textContent = task.text;
            return;
        }
    }

    taskNameEl.textContent = '選択されていません';
}

function renderTodos() {
    const todoList = document.getElementById('todoList');
    const filteredTodos = getFilteredTodos();

    if (filteredTodos.length === 0) {
        todoList.innerHTML = '<li style="text-align: center; padding: 40px; color: var(--text-secondary);">タスクがありません</li>';
        return;
    }

    todoList.innerHTML = filteredTodos.map(todo => {
        const isActive = todo.id === state.currentTaskId;
        return `
            <li class="todo-item ${todo.completed ? 'completed' : ''} ${isActive ? 'active-task' : ''}" data-id="${todo.id}">
                <input
                    type="checkbox"
                    class="todo-checkbox"
                    ${todo.completed ? 'checked' : ''}
                    onchange="toggleTodo('${todo.id}')"
                >
                <span class="todo-text">${escapeHtml(todo.text)}</span>
                <div class="todo-actions">
                    ${!todo.completed ? `
                        <button class="btn-icon btn-select" onclick="selectTask('${todo.id}')" title="このタスクで作業">
                            ${isActive ? '✓ 選択中' : '選択'}
                        </button>
                    ` : ''}
                    <button class="btn-icon btn-delete" onclick="deleteTodo('${todo.id}')" title="削除">
                        削除
                    </button>
                </div>
            </li>
        `;
    }).join('');
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// ================== Timer Functions ==================
function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

function updateTimerDisplay() {
    document.getElementById('timeDisplay').textContent = formatTime(state.timer.timeRemaining);
}

function setTimerMode(mode) {
    if (state.timer.isRunning) {
        stopTimer();
    }

    state.timer.mode = mode;
    state.timer.timeRemaining = mode === 'work'
        ? state.timer.workDuration
        : state.timer.breakDuration;

    // Update mode button styles
    document.querySelectorAll('.mode-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.mode === mode);
    });

    // Update time display color
    const timeDisplay = document.getElementById('timeDisplay');
    timeDisplay.style.color = mode === 'work' ? 'var(--primary-color)' : 'var(--secondary-color)';

    updateTimerDisplay();
}

function startTimer() {
    if (state.timer.isRunning) return;

    state.timer.isRunning = true;
    document.getElementById('startBtn').disabled = true;
    document.getElementById('pauseBtn').disabled = false;

    state.timer.intervalId = setInterval(() => {
        state.timer.timeRemaining--;
        updateTimerDisplay();

        if (state.timer.timeRemaining <= 0) {
            timerComplete();
        }
    }, 1000);
}

function pauseTimer() {
    stopTimer();
}

function stopTimer() {
    state.timer.isRunning = false;
    clearInterval(state.timer.intervalId);
    document.getElementById('startBtn').disabled = false;
    document.getElementById('pauseBtn').disabled = true;
}

function resetTimer() {
    stopTimer();
    state.timer.timeRemaining = state.timer.mode === 'work'
        ? state.timer.workDuration
        : state.timer.breakDuration;
    updateTimerDisplay();
}

function timerComplete() {
    stopTimer();

    // Play notification sound (browser notification)
    if ('Notification' in window && Notification.permission === 'granted') {
        new Notification('Pomodoro タイマー', {
            body: state.timer.mode === 'work'
                ? '作業時間が終了しました！休憩しましょう。'
                : '休憩時間が終了しました！作業を再開しましょう。',
            icon: '🍅'
        });
    }

    // Update stats if work session completed
    if (state.timer.mode === 'work') {
        state.stats.completedPomodoros++;
        updateStatsDisplay();
        saveToLocalStorage();
    }

    // Auto-switch to break mode or work mode
    const nextMode = state.timer.mode === 'work' ? 'break' : 'work';
    setTimerMode(nextMode);

    // Alert user
    alert(state.timer.mode === 'break'
        ? '休憩時間です！5分間リラックスしましょう。'
        : '作業時間です！集中して取り組みましょう。');
}

function updateStatsDisplay() {
    document.getElementById('completedPomodoros').textContent = state.stats.completedPomodoros;
    document.getElementById('completedTasks').textContent = state.stats.completedTasks;
}

// ================== User & Settings Functions ==================
function updateUserGreeting() {
    const greetingEl = document.getElementById('userGreeting');
    if (state.userName) {
        greetingEl.textContent = `${state.userName}さんのポモドーロ - 集中して作業を完了させよう`;
    } else {
        greetingEl.textContent = '集中して作業を完了させよう';
    }
}

function openSettings() {
    const modal = document.getElementById('settingsModal');
    const userNameInput = document.getElementById('userName');
    const workMinutes = document.getElementById('workMinutes');
    const workSeconds = document.getElementById('workSeconds');
    const breakMinutes = document.getElementById('breakMinutes');
    const breakSeconds = document.getElementById('breakSeconds');

    // Load current values
    userNameInput.value = state.userName;
    workMinutes.value = Math.floor(state.timer.workDuration / 60);
    workSeconds.value = state.timer.workDuration % 60;
    breakMinutes.value = Math.floor(state.timer.breakDuration / 60);
    breakSeconds.value = state.timer.breakDuration % 60;

    modal.classList.add('show');
}

function closeSettings() {
    const modal = document.getElementById('settingsModal');
    modal.classList.remove('show');
}

function saveSettings() {
    const userNameInput = document.getElementById('userName');
    const workMinutes = parseInt(document.getElementById('workMinutes').value) || 0;
    const workSeconds = parseInt(document.getElementById('workSeconds').value) || 0;
    const breakMinutes = parseInt(document.getElementById('breakMinutes').value) || 0;
    const breakSeconds = parseInt(document.getElementById('breakSeconds').value) || 0;

    // Validate time inputs
    const workTotalSeconds = (workMinutes * 60) + workSeconds;
    const breakTotalSeconds = (breakMinutes * 60) + breakSeconds;

    if (workTotalSeconds <= 0) {
        alert('作業時間は0より大きい値を設定してください');
        return;
    }

    if (breakTotalSeconds < 0) {
        alert('休憩時間は0以上の値を設定してください');
        return;
    }

    // Save user name
    state.userName = userNameInput.value.trim();

    // Save timer durations
    const oldWorkDuration = state.timer.workDuration;
    const oldBreakDuration = state.timer.breakDuration;

    state.timer.workDuration = workTotalSeconds;
    state.timer.breakDuration = breakTotalSeconds;

    // Update current timer if not running
    if (!state.timer.isRunning) {
        if (state.timer.mode === 'work' && state.timer.timeRemaining === oldWorkDuration) {
            state.timer.timeRemaining = state.timer.workDuration;
            updateTimerDisplay();
        } else if (state.timer.mode === 'break' && state.timer.timeRemaining === oldBreakDuration) {
            state.timer.timeRemaining = state.timer.breakDuration;
            updateTimerDisplay();
        }
    }

    updateUserGreeting();
    saveToLocalStorage();
    closeSettings();
}

function promptUserName() {
    if (!state.userName) {
        // Show settings modal on first load
        setTimeout(() => {
            openSettings();
            alert('初回起動です！お名前とタイマー設定を行ってください。');
        }, 500);
    }
}

// ================== Event Listeners ==================
document.addEventListener('DOMContentLoaded', () => {
    // Request notification permission
    if ('Notification' in window && Notification.permission === 'default') {
        Notification.requestPermission();
    }

    // Load saved data
    loadFromLocalStorage();
    renderTodos();
    updateTaskCount();
    updateCurrentTaskDisplay();
    updateTimerDisplay();
    updateUserGreeting();

    // Prompt for user name on first load
    promptUserName();

    // TODO input handlers
    const taskInput = document.getElementById('taskInput');
    const addTaskBtn = document.getElementById('addTaskBtn');

    addTaskBtn.addEventListener('click', () => {
        addTodo(taskInput.value);
        taskInput.value = '';
        taskInput.focus();
    });

    taskInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            addTodo(taskInput.value);
            taskInput.value = '';
        }
    });

    // Filter buttons
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            setFilter(btn.dataset.filter);
        });
    });

    // Clear completed button
    document.getElementById('clearCompletedBtn').addEventListener('click', () => {
        if (confirm('完了済みのタスクをすべて削除しますか？')) {
            clearCompleted();
        }
    });

    // Timer mode buttons
    document.querySelectorAll('.mode-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            setTimerMode(btn.dataset.mode);
        });
    });

    // Timer control buttons
    document.getElementById('startBtn').addEventListener('click', startTimer);
    document.getElementById('pauseBtn').addEventListener('click', pauseTimer);
    document.getElementById('resetBtn').addEventListener('click', resetTimer);

    // Settings modal handlers
    document.getElementById('settingsBtn').addEventListener('click', openSettings);
    document.getElementById('closeModalBtn').addEventListener('click', closeSettings);
    document.getElementById('cancelSettingsBtn').addEventListener('click', closeSettings);
    document.getElementById('saveSettingsBtn').addEventListener('click', saveSettings);

    // Close modal when clicking outside
    document.getElementById('settingsModal').addEventListener('click', (e) => {
        if (e.target.id === 'settingsModal') {
            closeSettings();
        }
    });
});
