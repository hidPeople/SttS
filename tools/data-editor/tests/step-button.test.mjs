import assert from 'node:assert/strict';
import test from 'node:test';
import { bindStepButton } from '../public/step-button.js';

function controls() {
  const button = new EventTarget(), doc = new EventTarget(), view = new EventTarget();
  let steps = 0, timer;
  view.setTimeout = (action, delay) => timer = { action, delay };
  view.clearTimeout = id => { if (id === timer) timer = undefined; };
  doc.defaultView = view;
  Object.assign(button, { isConnected: true, ownerDocument: doc, closest: () => null, setPointerCapture() {} });
  bindStepButton(button, () => steps++);
  const fire = (type, props) => button.dispatchEvent(Object.assign(new Event(type), {
    button: 0, isPrimary: true, pointerId: 1, detail: 1, ...props,
  }));
  return { button, view, doc, fire, tick: () => timer.action(), delay: () => timer?.delay, count: () => steps };
}

test('a tap counts once, assisted clicks work and secondary buttons are ignored', () => {
  const c = controls();
  c.fire('pointerdown', { button: 2 });
  assert.equal(c.count(), 0);
  c.fire('pointerdown');
  assert.equal(c.count(), 1);
  c.fire('pointerup');
  c.fire('click');
  assert.equal(c.count(), 1);
  assert.equal(c.delay(), undefined);
  c.fire('click', { detail: 0 });
  assert.equal(c.count(), 2);
});

test('holding the arrow accelerates smoothly with a speed limit and resets between holds', () => {
  const c = controls();
  c.fire('pointerdown');
  const initial = c.delay();
  let previous = initial;
  for (let i = 0; i < 30; i++) {
    c.tick();
    assert.ok(c.delay() >= 35 && c.delay() <= previous);
    if (i < 10) assert.ok(c.delay() < previous);
    previous = c.delay();
  }
  assert.equal(c.count(), 31);
  assert.equal(c.delay(), 35);
  c.fire('pointerup');
  c.fire('click');
  assert.equal(c.count(), 31);
  assert.equal(c.delay(), undefined);
  c.fire('pointerdown');
  assert.equal(c.delay(), initial);
});

test('cancellation, losing focus or capture and replacing the control stop repeats', () => {
  for (const end of [
    c => c.fire('pointercancel'), c => c.fire('lostpointercapture'),
    c => c.view.dispatchEvent(new Event('blur')), c => c.doc.dispatchEvent(new Event('visibilitychange')),
    c => { c.button.isConnected = false; c.tick(); }, c => { c.button.disabled = true; c.tick(); },
  ]) {
    const c = controls();
    c.fire('pointerdown');
    c.tick();
    end(c);
    assert.equal(c.delay(), undefined);
    assert.equal(c.count(), 2);
  }
});
