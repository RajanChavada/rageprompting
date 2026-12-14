# Replay

The stream overlay imports `pickReel(clips, seconds)` from `reel.mjs` and plays the returned clip IDs in order. Keep that synchronous export, with no dependencies. The input list also feeds the live queue, so leave it intact.

A clip has a unique string `id`, a source stream `vod`, whole seconds `start` and `end`, and a positive integer `votes` count. The end is exclusive. Clips may arrive in any order.

Our best reel earns the most total votes within the slot. Play each source second at most once. Two clips on different streams can start at the same time. Any order and any tie are fine. No cuts within a clip.

The overlay asks for 0 to 90 whole seconds and sends up to 80 valid clips. Run `node demo.mjs` for the sample show.
