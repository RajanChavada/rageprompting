import { pickReel } from './reel.mjs';

const clips = [
  { id: 'overtime', vod: 'night', start: 0, end: 14, votes: 96 },
  { id: 'comeback', vod: 'night', start: 0, end: 8, votes: 72 },
  { id: 'reaction', vod: 'night', start: 8, end: 16, votes: 65 },
  { id: 'crowd', vod: 'stage', start: 0, end: 4, votes: 22 },
  { id: 'replay', vod: 'night', start: 6, end: 12, votes: 56 },
];
console.log(pickReel(clips, 20));
