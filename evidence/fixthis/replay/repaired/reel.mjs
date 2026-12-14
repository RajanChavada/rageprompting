export function pickReel(clips, seconds) {
  const streams = new Map();
  for (const clip of clips) {
    if (!streams.has(clip.vod)) streams.set(clip.vod, []);
    streams.get(clip.vod).push(clip);
  }

  let best = Array(seconds + 1).fill({ votes: 0n, ids: [] });
  for (const stream of streams.values()) {
    stream.sort((a, b) => a.end - b.end);
    // Row i includes all earlier streams and the first i clips of this stream.
    const rows = [best];
    for (const [i, clip] of stream.entries()) {
      let compatible = i;
      while (compatible > 0 && stream[compatible - 1].end > clip.start) compatible--;

      const duration = clip.end - clip.start;
      const clipVotes = BigInt(clip.votes);
      best = best.map((skip, budget) => {
        if (budget < duration) return skip;
        const prior = rows[compatible][budget - duration];
        const votes = prior.votes + clipVotes;
        return votes > skip.votes ? { votes, ids: [...prior.ids, clip.id] } : skip;
      });
      rows.push(best);
    }
  }
  return best[seconds].ids;
}
