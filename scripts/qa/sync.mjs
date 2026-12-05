// Room sync check with a fake relay (no network): node scripts/qa/sync.mjs
import assert from 'node:assert/strict';

const sent = [];
let relay;
globalThis.document = { getElementById: () => null };
globalThis.location = new URL('http://localhost/?sala=t');
globalThis.fetch = async (_url, { body }) => sent.push(JSON.parse(body));
globalThis.EventSource = class {
  listeners = {};
  constructor() { relay = this; }
  addEventListener(type, fn) { this.listeners[type] = fn; }
  close() {}
};

const { createSyncController } = await import('../../src/sync.js');
let here = { cur: 0, step: 0 };
let priv = false;
const sync = createSyncController({
  getState: () => here,
  applyRemote: (cur, step) => { here = { cur, step }; sync.broadcast(cur, step); },
  isPrivate: () => priv,
  toast: () => {},
});
const receive = (msg) => relay.listeners.message({ data: JSON.stringify({ event: 'message', message: JSON.stringify({ from: 'other', ...msg }) }) });
const move = (cur) => { here = { cur, step: 0 }; sync.broadcast(cur, 0); };

move(2);
assert.equal(sent.at(-1).slide, 2, 'normal navigation is shared');

priv = true; sync.privacyChanged(); sent.length = 0;
move(7);
assert.equal(sent.length, 0, 'T/J open: navigation stays on this screen');
receive({ type: 'hello' });
assert.equal(sent.at(-1).slide, 2, 'a newcomer gets the room position, not the private one');
sent.length = 0;
priv = false; sync.privacyChanged();
assert.deepEqual(here, { cur: 2, step: 0 }, 'closing returns to the room');
assert.equal(sent.length, 0, 'rejoining does not move anyone');

priv = true; sync.privacyChanged();
receive({ type: 'go', slide: 4, step: 1 });
assert.deepEqual(here, { cur: 2, step: 0 }, 'T/J open: remote moves are held');
priv = false; sync.privacyChanged();
assert.deepEqual(here, { cur: 4, step: 1 }, 'closing catches up');

receive({ type: 'go', slide: 5, step: 0 });
assert.equal(here.cur, 5, 'closed: follows the room');
priv = true; sync.toggle(); sync.toggle(); sent.length = 0;
move(9);
relay.listeners.open(); // our own hello carries the new room's PIN
receive({ type: 'hello', pin: sent.at(-1).pin });
assert.equal(sent.at(-1)?.slide, 5, 'room created with J open still answers newcomers');
console.log('sync OK');
process.exit(0);
