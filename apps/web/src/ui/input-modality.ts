/**
 * Marks the page while the learner moves with the keyboard. The focus ring in
 * shell.css depends on it. Typing in a field does not count.
 */
export function trackInputModality(
  root: HTMLElement = document.documentElement,
) {
  document.addEventListener(
    "keydown",
    ({ key }) => {
      if (key === "Tab") root.dataset.input = "keyboard";
    },
    true,
  );
  document.addEventListener(
    "pointerdown",
    () => {
      delete root.dataset.input;
    },
    true,
  );
}
