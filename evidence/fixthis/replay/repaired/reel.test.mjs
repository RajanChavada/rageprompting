import assert from 'node:assert/strict';
import test from 'node:test';
import { pickReel } from './reel.mjs';

test('allows adjacent clips and simultaneous streams without replaying source seconds', () => {
  const clips = [
    { id: 'late', vod: 'night', start: 4, end: 8, votes: 6 },
    { id: 'crowd', vod: 'stage', start: 0, end: 4, votes: 3 },
    { id: 'replay', vod: 'night', start: 2, end: 6, votes: 10 },
    { id: 'early', vod: 'night', start: 0, end: 4, votes: 6 },
  ];
  const original = structuredClone(clips);

  assert.deepEqual(pickReel(clips, 16).sort(), ['crowd', 'early', 'late']);
  assert.deepEqual(clips, original);
});

test('maximizes total votes across streams within the slot', () => {
  const clips = [
    { id: 'long', vod: 'night', start: 0, end: 5, votes: 11 },
    { id: 'crowd', vod: 'stage', start: 0, end: 3, votes: 6 },
    { id: 'short', vod: 'night', start: 5, end: 8, votes: 6 },
  ];

  assert.deepEqual(pickReel(clips, 6).sort(), ['crowd', 'short']);
  assert.deepEqual(pickReel(clips, 5), ['long']);
  assert.deepEqual(pickReel(clips, 0), []);
});

test('keeps a one-vote lead when the total exceeds the safe integer limit', () => {
  const clips = [
    { id: 'main', vod: 'night', start: 0, end: 3, votes: Number.MAX_SAFE_INTEGER },
    { id: 'one', vod: 'stage', start: 0, end: 1, votes: 1 },
    { id: 'two', vod: 'stage', start: 0, end: 2, votes: 2 },
  ];

  assert.deepEqual(pickReel(clips, 5).sort(), ['main', 'two']);
});
