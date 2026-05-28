const SVG_NAMESPACE = "http://www.w3.org/2000/svg";
const EVENT_PROP = "events";

function flattenChildren(children, output = []) {
  children.forEach((child) => {
    if (Array.isArray(child)) {
      flattenChildren(child, output);
      return;
    }

    if (child === null || child === undefined || child === false || child === true) {
      return;
    }

    output.push(child);
  });

  return output;
}

function normalizeClass(value) {
  if (Array.isArray(value)) {
    return value.filter(Boolean).join(" ");
  }

  if (value && typeof value === "object") {
    return Object.entries(value)
      .filter(([, enabled]) => Boolean(enabled))
      .map(([name]) => name)
      .join(" ");
  }

  return value || "";
}

function setStyle(element, value) {
  if (!value || typeof value !== "object") {
    element.removeAttribute("style");
    return;
  }

  Object.entries(value).forEach(([property, propertyValue]) => {
    element.style[property] = propertyValue;
  });
}

function setAttribute(element, name, value) {
  if (name === "className" || name === "class") {
    const className = normalizeClass(value);
    if (className) {
      element.setAttribute("class", className);
    }
    return;
  }

  if (name === "style") {
    setStyle(element, value);
    return;
  }

  if (value === false || value === null || value === undefined) {
    return;
  }

  if (value === true) {
    element.setAttribute(name, "");
    return;
  }

  if (name in element && name !== "list" && name !== "type") {
    element[name] = value;
    return;
  }

  element.setAttribute(name, String(value));
}

function attachEvents(element, events) {
  if (!events) {
    return;
  }

  const descriptors = Array.isArray(events) ? events : [events];

  descriptors.forEach((descriptor) => {
    if (!descriptor || !descriptor.type || typeof descriptor.handler !== "function") {
      return;
    }

    element.addEventListener(descriptor.type, descriptor.handler, descriptor.options || false);
  });
}

export function h(type, props = {}, ...children) {
  return {
    type,
    props: props || {},
    children: flattenChildren(children),
  };
}

export function text(value) {
  return String(value);
}

export function on(type, handler, options) {
  return { type, handler, options };
}

export function onKey(key, handler, options) {
  const keys = Array.isArray(key) ? key : [key];

  return on(
    "keydown",
    (event) => {
      if (keys.includes(event.key)) {
        handler(event);
      }
    },
    options
  );
}

export function createElement(vnode, parentIsSvg = false) {
  if (typeof vnode === "string" || typeof vnode === "number") {
    return document.createTextNode(String(vnode));
  }

  if (typeof vnode.type === "function") {
    return createElement(vnode.type({ ...vnode.props, children: vnode.children }), parentIsSvg);
  }

  const isSvg = parentIsSvg || vnode.type === "svg";
  const element = isSvg
    ? document.createElementNS(SVG_NAMESPACE, vnode.type)
    : document.createElement(vnode.type);

  Object.entries(vnode.props).forEach(([name, value]) => {
    if (name === EVENT_PROP) {
      attachEvents(element, value);
      return;
    }

    setAttribute(element, name, value);
  });

  vnode.children.forEach((child) => {
    element.appendChild(createElement(child, isSvg));
  });

  return element;
}

export function mount(root, view) {
  if (!root) {
    throw new Error("mount() requires a root element");
  }

  const render = () => {
    root.replaceChildren(createElement(view()));
  };

  render();

  return render;
}

export function createState(initialState) {
  let state = initialState;
  const subscribers = new Set();

  return {
    get() {
      return state;
    },
    set(update) {
      state = typeof update === "function" ? update(state) : update;
      subscribers.forEach((subscriber) => subscriber(state));
    },
    subscribe(subscriber) {
      subscribers.add(subscriber);
      return () => subscribers.delete(subscriber);
    },
  };
}

function normalizeHash(hash) {
  return hash && hash.startsWith("#/") ? hash : "#/";
}

export function createRouter(routes = ["#/", "#/active", "#/completed"]) {
  const knownRoutes = new Set(routes);
  const route = createState(normalizeHash(window.location.hash));

  const readRoute = () => {
    const nextRoute = normalizeHash(window.location.hash);

    if (!knownRoutes.has(nextRoute)) {
      window.location.hash = "#/";
      return;
    }

    route.set(nextRoute);
  };

  window.addEventListener("hashchange", readRoute);
  readRoute();

  return {
    get() {
      return route.get();
    },
    subscribe(subscriber) {
      return route.subscribe(subscriber);
    },
  };
}
