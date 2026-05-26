const taskForm = document.getElementById("taskForm");
const taskInput = document.getElementById("taskInput");
const categorySelect = document.getElementById("categorySelect");
const prioritySelect = document.getElementById("prioritySelect");
const minutesInput = document.getElementById("minutesInput");

const taskList = document.getElementById("taskList");

const searchInput = document.getElementById("searchInput");
const filterCategory = document.getElementById("filterCategory");

const loading = document.getElementById("loading");
const notification = document.getElementById("notification");

const totalCount = document.getElementById("totalCount");
const completedCount = document.getElementById("completedCount");
const pendingCount = document.getElementById("pendingCount");

const themeToggle = document.getElementById("themeToggle");
const exportBtn = document.getElementById("exportBtn");

let tasks = [];
let debounceTimer;

function showNotification(message) {

  notification.textContent = message;
  notification.style.display = "block";

  setTimeout(() => {
    notification.style.display = "none";
  }, 2000);
}

function updateCounter() {

  totalCount.textContent = tasks.length;

  const completed = tasks.filter(task => task.completed).length;

  completedCount.textContent = completed;
  pendingCount.textContent = tasks.length - completed;
}

function saveTasks() {

  return new Promise(resolve => {

    localStorage.setItem("tasks", JSON.stringify(tasks));

    resolve();
  });
}

async function loadTasks() {

  loading.classList.remove("hidden");

  try {

    await fetchCategories();

    const saved = localStorage.getItem("tasks");

    if (saved) {
      tasks = JSON.parse(saved);
    }

    renderTasks();

  } catch (error) {

    showNotification("Error loading tasks");

  } finally {

    loading.classList.add("hidden");
  }
}

async function fetchCategories() {

  try {

    const response = await fetch(
      "https://jsonplaceholder.typicode.com/users"
    );

    if (!response.ok) {
      throw new Error("API Error");
    }

    const data = await response.json();

    data.slice(0, 3).forEach(user => {

      const option = document.createElement("option");

      option.value = user.company.name;
      option.textContent = user.company.name;

      categorySelect.appendChild(option.cloneNode(true));
      filterCategory.appendChild(option);
    });

  } catch (error) {

    showNotification("Could not fetch categories");
  }
}

function renderTasks(filtered = tasks) {

  taskList.innerHTML = "";

  filtered.forEach(task => {

    const li = document.createElement("li");

    li.className =
      `task priority-${task.priority} ${
        task.completed ? "completed" : ""
      }`;

    li.innerHTML = `
      <div>
        <span class="task-text" data-id="${task.id}">
          ${task.text}
        </span>

        <span class="category ${task.category}">
          ${task.category}
        </span>

        <small>⏱ ${task.timeLeft}s</small>
      </div>

      <div class="actions">

        <button class="start-btn" data-id="${task.id}">
          Start
        </button>

        <button class="pause-btn" data-id="${task.id}">
          Pause
        </button>

        <button class="reset-btn" data-id="${task.id}">
          Reset
        </button>

        <button class="delete-btn" data-id="${task.id}">
          Delete
        </button>

      </div>
    `;

    taskList.appendChild(li);
  });

  updateCounter();
}

taskForm.addEventListener("submit", async function(event) {

  event.preventDefault();

  const task = {

    id: Date.now(),

    text: taskInput.value,

    category: categorySelect.value,

    priority: prioritySelect.value,

    completed: false,

    originalTime: Number(minutesInput.value || 0) * 60,

    timeLeft: Number(minutesInput.value || 0) * 60,

    interval: null
  };

  tasks.push(task);

  await saveTasks();

  renderTasks();

  showNotification("Task added");

  taskForm.reset();
});

taskList.addEventListener("click", async function(event) {

  const id = Number(event.target.dataset.id);

  const task = tasks.find(t => t.id === id);

  if (!task) return;

  if (event.target.classList.contains("delete-btn")) {

    tasks = tasks.filter(t => t.id !== id);

    await saveTasks();

    renderTasks();

    showNotification("Task deleted");
  }

  else if (event.target.classList.contains("task-text")) {

    task.completed = !task.completed;

    await saveTasks();

    renderTasks();

    showNotification("Task completed");
  }

  else if (event.target.classList.contains("start-btn")) {

    if (task.interval) return;

    task.interval = setInterval(() => {

      if (task.timeLeft > 0) {

        task.timeLeft--;

        renderTasks();

      } else {

        clearInterval(task.interval);
      }

    }, 1000);
  }

  else if (event.target.classList.contains("pause-btn")) {

    clearInterval(task.interval);

    task.interval = null;
  }

  else if (event.target.classList.contains("reset-btn")) {

    clearInterval(task.interval);

    task.interval = null;

    task.timeLeft = task.originalTime;

    renderTasks();
  }
});

taskList.addEventListener("dblclick", function(event) {

  if (event.target.classList.contains("task-text")) {

    const id = Number(event.target.dataset.id);

    const task = tasks.find(t => t.id === id);

    const newText = prompt("Edit task:", task.text);

    if (newText) {

      task.text = newText;

      renderTasks();

      showNotification("Task edited");
    }
  }
});

searchInput.addEventListener("input", function() {

  clearTimeout(debounceTimer);

  debounceTimer = setTimeout(() => {

    filterTasks();

  }, 300);
});

filterCategory.addEventListener("change", filterTasks);

function filterTasks() {

  const text = searchInput.value.toLowerCase();

  const category = filterCategory.value;

  const filtered = tasks.filter(task => {

    const matchesText =
      task.text.toLowerCase().includes(text);

    const matchesCategory =
      category === "All" ||
      task.category === category;

    return matchesText && matchesCategory;
  });

  renderTasks(filtered);
}

themeToggle.addEventListener("click", function() {

  document.body.classList.toggle("dark");
});

exportBtn.addEventListener("click", function() {

  const blob = new Blob(
    [JSON.stringify(tasks, null, 2)],
    { type: "application/json" }
  );

  const url = URL.createObjectURL(blob);

  const a = document.createElement("a");

  a.href = url;

  a.download = "tasks.json";

  a.click();
});

loadTasks();