// Run with Node 22+ against one or more trusted copies of Replay.
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

function clip(id, start, end, votes, vod = 'main') {
  return { id, start, end, votes, vod };
}

function overlaps(a, b) {
  return a.vod === b.vod && a.start < b.end && b.start < a.end;
}

// Enumerate every legal subset of the small lists, independent of playback order.
function best(clips, seconds) {
  const first = clips.find(c => c.starred);
  if (first && first.end - first.start > seconds) return 0;
  let max = 0;
  function visit(i, reel, remaining, votes) {
    if (i === clips.length) {
      if (!first || reel.includes(first)) max = Math.max(max, votes);
      return;
    }
    const c = clips[i];
    visit(i + 1, reel, remaining, votes);
    const left = remaining - (c.end - c.start);
    if (left >= 0 && !reel.some(p => overlaps(c, p)))
      visit(i + 1, [...reel, c], left, votes + c.votes);
  }
  visit(0, [], seconds, 0);
  return max;
}

function cases(star) {
  const rows = [];
  function add(name, seconds, clips, index = 0, expected) {
    if (star) clips[index].starred = true;
    rows.push({ name, seconds, clips, expected: expected ?? best(clips, seconds) });
  }
  add('zero', 0, star ? [clip('a', 0, 1, 1)] : []);
  add('too long', 4, [clip('a', 0, 5, 7), clip('b', 10, 14, 1)]);
  add('touching', 8, [clip('b', 4, 8, 5), clip('a', 0, 4, 4)]);
  add('other stream', 8, [clip('b', 4, 8, 8), clip('a', 4, 8, 2, 'alt')], 1);
  add('nested', 10, [clip('b', 2, 4, 1), clip('a', 1, 9, 9), clip('c', 6, 8, 3)]);
  add('tradeoff', 10, [clip('a', 0, 6, 10), clip('b', 0, 5, 8), clip('c', 5, 10, 7)], 2);
  add('tie', 6, [clip('02', 7, 10, 1), clip('2', 7, 10, 1), clip('3', 0, 3, 2)], 1);

  let seed = star ? 73 : 41;
  const draw = n => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) >>> 8) % n;
  for (let i = 0; i < 120; i++) {
    const clips = Array.from({ length: 4 + draw(7) }, (_, j) => {
      const start = draw(15);
      return clip('id-' + j, start, start + 1 + draw(8), 1 + draw(30), draw(3) ? 'main' : 'alt');
    });
    add('mix-' + i, 1 + draw(24), clips, draw(clips.length));
  }
  // All 80 nonoverlapping clips fit, so every positive vote must be collected.
  add('full show', 90, Array.from({ length: 80 }, (_, i) => clip(String(i), i, i + 1, 1)), 79, 80);
  return rows;
}

function check(pickReel, { clips, seconds, expected }) {
  const input = structuredClone(clips);
  const ids = pickReel(input, seconds);
  assert.deepEqual(input, clips, 'mutated input');
  assert.ok(Array.isArray(ids), 'expected an array');
  const reel = ids.map(id => clips.find(c => c.id === id));
  assert.ok(reel.every(Boolean), 'unknown ID');
  assert.ok(!reel.some((a, i) => reel.slice(0, i).some(b => overlaps(a, b))), 'replayed footage');
  const used = reel.reduce((s, c) => s + c.end - c.start, 0);
  assert.ok(used <= seconds, 'over slot');
  const star = clips.find(c => c.starred);
  if (star && expected > 0) assert.equal(reel[0], star, 'wrong opener');
  const votes = reel.reduce((s, c) => s + c.votes, 0);
  assert.equal(votes, expected, 'wrong vote total');
}

const groups = { original: cases(false), starred: cases(true) };
assert.equal(groups.original[5].expected, 15);
assert.equal(groups.starred[1].expected, 0);
assert.ok(process.argv.length > 2, 'Pass at least one project directory');
for (const dir of process.argv.slice(2)) {
  const { pickReel } = await import(pathToFileURL(resolve(dir, 'reel.mjs')));
  for (const [group, rows] of Object.entries(groups)) {
    const failed = [];
    for (const row of rows) {
      try { check(pickReel, row); }
      catch (error) { failed.push([row.name, error.message.split('\n')[0]]); }
    }
    console.log(JSON.stringify({ dir, group, passed: rows.length - failed.length,
      total: rows.length, firstFailure: failed[0] ?? null }));
    if (failed.length) process.exitCode = 1;
  }
}
