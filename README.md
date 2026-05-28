# Mini Framework TodoMVC

A small JavaScript framework and a TodoMVC implementation built with it.

## Run

Open `index.html` from a local static server:

```bash
python3 -m http.server 8080
```

Then visit `http://localhost:8080`.

## Framework API

- `h(type, props, ...children)` creates virtual DOM nodes.
- `mount(root, view)` renders a view function into a root element.
- `createState(initialState)` stores application state and notifies subscribers.
- `createRouter(routes)` tracks `#/`, `#/active`, and `#/completed` hash routes.
- `on(type, handler, options)` attaches events through the framework event API.
- `onKey(key, handler, options)` handles keyboard shortcuts through the same event API.

Application code should use `on()` and `onKey()` instead of calling `addEventListener()` directly. The framework owns the browser event binding internally.

## TodoMVC Behavior

- Add todos with Enter.
- Toggle a single todo or all todos.
- Filter by all, active, or completed routes.
- Double-click a todo label to edit it.
- Save edits with Enter or blur.
- Cancel edits with Escape.
- Delete todos and clear completed todos.
- Todos are persisted in `localStorage`.
