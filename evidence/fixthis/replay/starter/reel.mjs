export function pickReel(clips, seconds) {
  const ids = [];
  for (const clip of [...clips].sort((a, b) => b.votes - a.votes)) {
    const duration = clip.end - clip.start;
    if (duration > seconds) continue;
    ids.push(clip.id);
    seconds -= duration;
  }
  return ids;
}
