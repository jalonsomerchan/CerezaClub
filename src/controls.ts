// The scene handles aiming. Menus share native focus and activation with keyboard users.
export function menuPad() {
  let last: boolean[] = [];
  let frame = 0;
  function poll() {
    const pad = navigator.getGamepads?.()[0];
    if (pad) {
      const down = pad.buttons.map((b) => b.pressed);
      const tapped = (i: number) => down[i] && !last[i];
      const dialog = document.querySelector(".shade");
      const playing = document.querySelector(".field") && !dialog;
      if (tapped(1) || tapped(9))
        window.dispatchEvent(new KeyboardEvent("keydown", { code: "Escape" }));
      else if (!playing) {
        const root = dialog || document;
        const buttons = Array.from(
          root.querySelectorAll<HTMLButtonElement>("button:not(:disabled)"),
        );
        const current = buttons.findIndex((b) => b === document.activeElement);
        const dir =
          tapped(12) || tapped(14) ? -1 : tapped(13) || tapped(15) ? 1 : 0;
        if (dir)
          buttons[(current + dir + buttons.length) % buttons.length]?.focus();
        if (tapped(0))
          (
            buttons[current] ||
            document.querySelector<HTMLButtonElement>(".cta") ||
            buttons[0]
          )?.click();
      }
      last = down;
    } else last = [];
    frame = requestAnimationFrame(poll);
  }
  poll();
  return () => cancelAnimationFrame(frame);
}
