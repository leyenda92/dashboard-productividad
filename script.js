class ProductivityApp {
      constructor() {
        this.tasks = JSON.parse(localStorage.getItem('tasks')) || [];
        this.currentFilter = 'all';
        this.timerMode = 'work';
        this.timerRunning = false;
        this.timeLeft = 25 * 60;
        this.timerInterval = null;
        
        this.init();
      }

      init() {
        this.loadTheme();
        this.bindEvents();
        this.renderTasks();
        this.updateStats();
        this.setupKeyboardShortcuts();
      }

      bindEvents() {
        document.getElementById('themeToggle').addEventListener('click', () => this.toggleTheme());
        document.getElementById('taskForm').addEventListener('submit', (e) => this.addTask(e));
        document.getElementById('taskList').addEventListener('click', (e) => this.handleTaskAction(e));
        
        document.querySelectorAll('.filter-btn').forEach(btn => {
          btn.addEventListener('click', (e) => this.setFilter(e.target.dataset.filter));
        });

        document.querySelectorAll('.mode-btn').forEach(btn => {
          btn.addEventListener('click', (e) => this.setTimerMode(e.target.dataset.mode));
        });

        document.getElementById('startTimer').addEventListener('click', () => this.toggleTimer());
        document.getElementById('resetTimer').addEventListener('click', () => this.resetTimer());
      }

      setupKeyboardShortcuts() {
        document.addEventListener('keydown', (e) => {
          if (e.ctrlKey && e.key === 'n') {
            e.preventDefault();
            document.getElementById('taskTitle').focus();
          }
          if (e.ctrlKey && e.key === 'd') {
            e.preventDefault();
            this.toggleTheme();
          }
        });
      }

      loadTheme() {
        const theme = localStorage.getItem('theme') || 'light';
        if (theme === 'dark') {
          document.body.classList.add('dark');
          document.getElementById('themeToggle').textContent = '☀️';
        }
      }

      toggleTheme() {
        document.body.classList.toggle('dark');
        const isDark = document.body.classList.contains('dark');
        document.getElementById('themeToggle').textContent = isDark ? '☀️' : '🌙';
        localStorage.setItem('theme', isDark ? 'dark' : 'light');
      }

      addTask(e) {
        e.preventDefault();
        
        const title = document.getElementById('taskTitle').value.trim();
        const priority = document.getElementById('taskPriority').value;
        const deadline = document.getElementById('taskDeadline').value;

        if (!title) return;

        const task = {
          id: Date.now(),
          title,
          priority,
          deadline,
          completed: false,
          createdAt: new Date().toISOString()
        };

        this.tasks.push(task);
        this.saveTasks();
        this.renderTasks();
        this.updateStats();
        
        e.target.reset();
        this.showNotification('Tarea agregada');
      }

      handleTaskAction(e) {
        const taskEl = e.target.closest('.task');
        if (!taskEl) return;

        const id = parseInt(taskEl.dataset.id);

        if (e.target.type === 'checkbox') {
          this.toggleTask(id);
        } else if (e.target.classList.contains('btn-danger')) {
          this.deleteTask(id);
        }
      }

      toggleTask(id) {
        const task = this.tasks.find(t => t.id === id);
        if (task) {
          task.completed = !task.completed;
          this.saveTasks();
          this.renderTasks();
          this.updateStats();
        }
      }

      deleteTask(id) {
        this.tasks = this.tasks.filter(t => t.id !== id);
        this.saveTasks();
        this.renderTasks();
        this.updateStats();
        this.showNotification('Tarea eliminada');
      }

      setFilter(filter) {
        this.currentFilter = filter;
        document.querySelectorAll('.filter-btn').forEach(btn => {
          btn.classList.toggle('active', btn.dataset.filter === filter);
        });
        this.renderTasks();
      }

      getFilteredTasks() {
        switch(this.currentFilter) {
          case 'pending':
            return this.tasks.filter(t => !t.completed);
          case 'completed':
            return this.tasks.filter(t => t.completed);
          case 'high':
            return this.tasks.filter(t => t.priority === 'high');
          default:
            return this.tasks;
        }
      }

      renderTasks() {
        const taskList = document.getElementById('taskList');
        const filtered = this.getFilteredTasks();

        if (filtered.length === 0) {
          taskList.innerHTML = '<div class="empty-state">No hay tareas</div>';
          return;
        }

        taskList.innerHTML = filtered.map(task => `
          <div class="task ${task.completed ? 'completed' : ''}" data-id="${task.id}">
            <input type="checkbox" class="task-checkbox" ${task.completed ? 'checked' : ''} 
                   aria-label="Marcar como completada">
            <span class="task-text">${task.title}</span>
            <span class="task-priority priority-${task.priority}">${
              {low: 'Baja', medium: 'Media', high: 'Alta'}[task.priority]
            }</span>
            ${task.deadline ? `<span class="task-date">${new Date(task.deadline).toLocaleDateString()}</span>` : ''}
            <button class="btn btn-danger" aria-label="Eliminar tarea">×</button>
          </div>
        `).join('');
      }

      updateStats() {
        const total = this.tasks.length;
        const completed = this.tasks.filter(t => t.completed).length;
        const pending = total - completed;

        document.getElementById('totalTasks').textContent = total;
        document.getElementById('completedTasks').textContent = completed;
        document.getElementById('pendingTasks').textContent = pending;
      }

      setTimerMode(mode) {
        this.timerMode = mode;
        this.timeLeft = mode === 'work' ? 25 * 60 : 5 * 60;
        this.updateTimerDisplay();
        
        document.querySelectorAll('.mode-btn').forEach(btn => {
          btn.classList.toggle('active', btn.dataset.mode === mode);
        });
      }

      toggleTimer() {
        if (this.timerRunning) {
          this.pauseTimer();
        } else {
          this.startTimer();
        }
      }

      startTimer() {
        this.timerRunning = true;
        document.getElementById('startTimer').textContent = 'Pausar';
        
        this.timerInterval = setInterval(() => {
          this.timeLeft--;
          this.updateTimerDisplay();
          
          if (this.timeLeft === 0) {
            this.pauseTimer();
            this.showNotification('¡Tiempo terminado!');
          }
        }, 1000);
      }

      pauseTimer() {
        this.timerRunning = false;
        document.getElementById('startTimer').textContent = 'Iniciar';
        clearInterval(this.timerInterval);
      }

      resetTimer() {
        this.pauseTimer();
        this.timeLeft = this.timerMode === 'work' ? 25 * 60 : 5 * 60;
        this.updateTimerDisplay();
      }

      updateTimerDisplay() {
        const minutes = Math.floor(this.timeLeft / 60);
        const seconds = this.timeLeft % 60;
        document.getElementById('timer').textContent = 
          `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
      }

      saveTasks() {
        localStorage.setItem('tasks', JSON.stringify(this.tasks));
      }

      showNotification(message) {
        if ('Notification' in window && Notification.permission === 'granted') {
          new Notification('Productividad', { body: message });
        }
      }
    }

    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }

    const app = new ProductivityApp();