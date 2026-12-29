/** One step immediately, then accelerate by shortening the interval, never by skipping values. */
export function bindStepButton(button, step) {
  const view = button.ownerDocument.defaultView;
  let pointer, timer, repeats;
  function stop() {
    view.clearTimeout(timer);
    pointer = undefined;
    view.removeEventListener('blur', stop);
    button.ownerDocument.removeEventListener('visibilitychange', stop);
  }
  function repeat() {
    if (pointer === undefined || !button.isConnected || button.disabled || button.closest('[inert]')) return stop();
    step();
    timer = view.setTimeout(repeat, Math.max(35, Math.round(140 * 0.9 ** repeats++)));
  }
  button.addEventListener('pointerdown', e => {
    if (e.button !== 0 || !e.isPrimary || pointer !== undefined || button.disabled) return;
    button.setPointerCapture(e.pointerId);
    pointer = e.pointerId;
    repeats = 0;
    view.addEventListener('blur', stop);
    button.ownerDocument.addEventListener('visibilitychange', stop);
    step();
    timer = view.setTimeout(repeat, 360);
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    button.addEventListener(type, e => { if (e.pointerId === pointer) stop(); });
  }
  // Keyboard and assistive activations don't have a pointerdown.
  button.addEventListener('click', e => { if (e.detail === 0) step(); });
}
