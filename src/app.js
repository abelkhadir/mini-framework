import { createRouter, createState, h, mount, on, onKey } from "./framework.js";

const STORAGE_KEY = "mini-framework-todomvc";
const ENTER_KEY = "Enter";
const ESCAPE_KEY = "Escape";

function loadTodos() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function saveTodos(todos) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
}

function pluralize(count) {
  return count === 1 ? "item" : "items";
}

function nextId() {
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

const state = createState({
  todos: loadTodos(),
  editingId: null,
});

const router = createRouter();

function updateState(update) {
  state.set((current) => {
    const next = update(current);
    saveTodos(next.todos);
    return next;
  });
}

function addTodo(rawTitle) {
  updateState((current) => {
    const title = rawTitle.trim();

    if (!title) {
      return current;
    }

    return {
      ...current,
      todos: current.todos.concat({
        id: nextId(),
        title,
        completed: false,
      }),
    };
  });
}

function removeTodo(id) {
  updateState((current) => ({
    ...current,
    todos: current.todos.filter((todo) => todo.id !== id),
  }));
}

function toggleTodo(id) {
  updateState((current) => ({
    ...current,
    todos: current.todos.map((todo) =>
      todo.id === id ? { ...todo, completed: !todo.completed } : todo
    ),
  }));
}

function toggleAll() {
  updateState((current) => {
    const shouldComplete = current.todos.some((todo) => !todo.completed);

    return {
      ...current,
      todos: current.todos.map((todo) => ({ ...todo, completed: shouldComplete })),
    };
  });
}

function clearCompleted() {
  updateState((current) => ({
    ...current,
    todos: current.todos.filter((todo) => !todo.completed),
  }));
}

function startEdit(todo) {
  updateState((current) => ({
    ...current,
    editingId: todo.id,
  }));

  window.setTimeout(() => {
    const editInput = document.querySelector(".todo-list li.editing .edit");
    if (editInput) {
      editInput.focus();
      editInput.select();
    }
  });
}

function commitEdit(id, rawTitle) {
  updateState((current) => {
    const title = rawTitle.trim();

    if (!title) {
      return {
        ...current,
        editingId: null,
        todos: current.todos.filter((todo) => todo.id !== id),
      };
    }

    return {
      ...current,
      editingId: null,
      todos: current.todos.map((todo) => (todo.id === id ? { ...todo, title } : todo)),
    };
  });
}

function cancelEdit() {
  updateState((current) => ({
    ...current,
    editingId: null,
  }));
}

function visibleTodos(todos, route) {
  if (route === "#/active") {
    return todos.filter((todo) => !todo.completed);
  }

  if (route === "#/completed") {
    return todos.filter((todo) => todo.completed);
  }

  return todos;
}

function todoItem(todo, appState) {
  const editing = appState.editingId === todo.id;

  return h(
    "li",
    {
      class: {
        completed: todo.completed,
        editing,
      },
    },
    h(
      "div",
      { class: "view" },
      h("input", {
        class: "toggle",
        type: "checkbox",
        checked: todo.completed,
        events: on("change", () => toggleTodo(todo.id)),
      }),
      h(
        "label",
        {
          events: on("dblclick", () => startEdit(todo)),
        },
        todo.title
      ),
      h("button", {
        class: "destroy",
        events: on("click", () => removeTodo(todo.id)),
      })
    ),
    h("input", {
      class: "edit",
      value: todo.title,
      events: [
        on("blur", (event) => {
          if (event.target.dataset.cancelled === "true") {
            return;
          }

          if (editing) {
            commitEdit(todo.id, event.target.value);
          }
        }),
        onKey(ENTER_KEY, (event) => {
          event.preventDefault();
          event.target.blur();
        }),
        onKey(ESCAPE_KEY, (event) => {
          event.target.dataset.cancelled = "true";
          cancelEdit();
        }),
      ],
    })
  );
}

function filterLink(label, hash, currentRoute) {
  return h(
    "li",
    {},
    h(
      "a",
      {
        href: hash,
        class: { selected: currentRoute === hash },
      },
      label
    )
  );
}

function appView() {
  const appState = state.get();
  const route = router.get();
  const todos = appState.todos;
  const remainingCount = todos.filter((todo) => !todo.completed).length;
  const completedCount = todos.length - remainingCount;
  const hasTodos = todos.length > 0;
  const allCompleted = hasTodos && remainingCount === 0;

  return h(
    "div",
    {},
    h(
      "section",
      { class: "todoapp" },
      h(
        "header",
        { class: "header" },
        h("h1", {}, "todos"),
        h("input", {
          class: "new-todo",
          placeholder: "What needs to be done?",
          autofocus: true,
          events: onKey(ENTER_KEY, (event) => addTodo(event.target.value)),
        })
      ),
      h(
        "section",
        {
          class: "main",
          style: { display: hasTodos ? "block" : "none" },
        },
        h("input", {
          id: "toggle-all",
          class: "toggle-all",
          type: "checkbox",
          checked: allCompleted,
          events: on("change", toggleAll),
        }),
        h("label", { for: "toggle-all" }, "Mark all as complete"),
        h(
          "ul",
          { class: "todo-list" },
          visibleTodos(todos, route).map((todo) => todoItem(todo, appState))
        )
      ),
      h(
        "footer",
        {
          class: "footer",
          style: { display: hasTodos ? "block" : "none" },
        },
        h(
          "span",
          { class: "todo-count" },
          h("strong", {}, remainingCount),
          ` ${pluralize(remainingCount)} left`
        ),
        h(
          "ul",
          { class: "filters" },
          filterLink("All", "#/", route),
          filterLink("Active", "#/active", route),
          filterLink("Completed", "#/completed", route)
        ),
        h(
          "button",
          {
            class: "clear-completed",
            style: { display: completedCount > 0 ? "block" : "none" },
            events: on("click", clearCompleted),
          },
          "Clear completed"
        )
      )
    ),
    h(
      "footer",
      { class: "info" },
      h("p", {}, "Double-click to edit a todo"),
      h("p", {}, "Created with a mini JavaScript framework"),
      h(
        "p",
        {},
        "Part of ",
        h("a", { href: "https://todomvc.com" }, "TodoMVC")
      )
    )
  );
}

const render = mount(document.getElementById("app"), appView);
state.subscribe(render);
router.subscribe(render);
