// App-wide feedback. notify.success / error / warning / info open a small
// modal (components/feedback/FeedbackHost) with an animated tick, cross or
// "!" instead of a toast:
//
//   notify.success("Added to your cart", {
//     description: "…",                                   // optional detail
//     item: { image, name, meta: "Size M · ₹1,299" },     // optional product row
//     action: { label: "View cart", onClick: () => {} },  // optional main button
//     dismissLabel: "Continue shopping",                  // optional close label
//     id: "cart-added",                                   // optional: never queued twice
//   });
//
// A plain success closes by itself after a moment; one with an action, and
// every error or warning, stays until it is closed. Messages queue and show
// one at a time.

const DEFAULT_TITLES = {
  success: "Done",
  error: "Something went wrong",
  warning: "Please check this",
  info: "Note",
};

const SUCCESS_MS = 2200;

let nextId = 1;
let queue = [];
const listeners = new Set();

const emit = () => listeners.forEach((listener) => listener());

const push = (type, title, options = {}) => {
  // A message given an id (e.g. "session expired") is never queued twice.
  if (options.id !== undefined) {
    const queued = queue.find((entry) => entry.key === options.id);
    if (queued) return queued.id;
  }

  const entry = {
    id: nextId++,
    key: options.id,
    type,
    title: typeof title === "string" && title.trim() ? title : DEFAULT_TITLES[type],
    description: options.description,
    item: options.item,
    action: options.action,
    dismissLabel: options.dismissLabel,
    // null: stays open until closed.
    duration:
      options.duration !== undefined
        ? options.duration
        : type === "success" && !options.action
          ? SUCCESS_MS
          : null,
  };

  // The same message twice in a row (a double click, two failed requests
  // at once) shows once.
  const last = queue[queue.length - 1];
  if (
    last &&
    last.type === entry.type &&
    last.title === entry.title &&
    last.description === entry.description
  ) {
    return last.id;
  }

  queue = [...queue, entry];
  emit();
  return entry.id;
};

const dismiss = (id) => {
  queue = id === undefined ? [] : queue.filter((entry) => entry.id !== id);
  emit();
};

export const notify = Object.assign((title, options) => push("info", title, options), {
  success: (title, options) => push("success", title, options),
  error: (title, options) => push("error", title, options),
  warning: (title, options) => push("warning", title, options),
  info: (title, options) => push("info", title, options),
  dismiss,
});

// For FeedbackHost (useSyncExternalStore).
export const subscribeToNotifications = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
export const getNotifications = () => queue;
