import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LunchAudio } from '../src/lib/lunch-audio.ts';

function fakeContext(resume?: () => Promise<void>) {
  const oscillators: { start: number[]; stop: number[] }[] = [];
  const context = {
    state: 'suspended', currentTime: 1, destination: {},
    async resume() { if (resume) await resume(); context.state = 'running'; },
    async suspend() { context.state = 'suspended'; },
    async close() { context.state = 'closed'; },
    createGain() { return { gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {}, disconnect() {} }; },
    createOscillator() {
      const calls = { start: [] as number[], stop: [] as number[] }; oscillators.push(calls);
      return { frequency: { value: 0 }, type: 'square', onended: null, connect() {}, disconnect() {},
        start(time: number) { calls.start.push(time); }, stop(time = 0) { calls.stop.push(time); } };
    },
  };
  return { context: context as unknown as AudioContext, oscillators };
}

test('audio stays silent and does not create a context until explicitly enabled', () => {
  let calls = 0;
  const audio = new LunchAudio(() => { calls++; return fakeContext().context; });
  audio.tone(440); audio.mute(); audio.close();
  assert.equal(calls, 0);
});

test('enabling starts music immediately; mute cancels every scheduled note and restart plays again', async () => {
  const { context, oscillators } = fakeContext();
  const audio = new LunchAudio(() => context);
  try {
    assert.equal(await audio.enable(), true);
    assert.ok(oscillators.length >= 3, 'melody and bass start without a Pick One action');
    const firstCount = oscillators.length;
    audio.mute();
    assert.ok(oscillators.every(o => o.stop.at(-1) === 0), 'including notes scheduled to play later');
    audio.tone(440);
    assert.equal(oscillators.length, firstCount);
    assert.equal(await audio.enable(), true);
    assert.ok(oscillators.length > firstCount);
  } finally { audio.close(); }
});

test('muting during browser audio unlock prevents a late resume from starting music', async () => {
  let unlock!: () => void;
  const { context, oscillators } = fakeContext(() => new Promise<void>(resolve => { unlock = resolve; }));
  const audio = new LunchAudio(() => context);
  const enabling = audio.enable();
  audio.mute(); unlock();
  assert.equal(await enabling, false);
  assert.equal(oscillators.length, 0);
  audio.close();
});

test('music continues scheduling as audio time advances and stops scheduling after mute', async () => {
  const { context, oscillators } = fakeContext();
  const audio = new LunchAudio(() => context);
  try {
    await audio.enable();
    const firstCount = oscillators.length;
    Object.defineProperty(context, 'currentTime', { value: 2, configurable: true });
    await new Promise(resolve => setTimeout(resolve, 130));
    assert.ok(oscillators.length > firstCount);
    audio.mute();
    const mutedCount = oscillators.length;
    Object.defineProperty(context, 'currentTime', { value: 3, configurable: true });
    await new Promise(resolve => setTimeout(resolve, 130));
    assert.equal(oscillators.length, mutedCount);
  } finally { audio.close(); }
});

test('browser playback rejection safely reports failure without starting music', async () => {
  const { context, oscillators } = fakeContext(async () => { throw new Error('NotAllowedError'); });
  const audio = new LunchAudio(() => context);
  assert.equal(await audio.enable(), false);
  assert.equal(oscillators.length, 0);
  audio.close();
});
