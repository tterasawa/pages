// ACE take 928174. Downbeats measured on the rendered audio, in seconds.
const cues = [0, 2.86, 5.73, 8.575, 11.43, 14.285, 17.14, 20.015, 22.87]
export const duration = 22.7
export function beatAt(t) {
  const bar = Math.min(
    cues.length - 2,
    Math.max(
      0,
      cues.findLastIndex((s) => s <= t),
    ),
  )
  return 8 * (bar + (t - cues[bar]) / (cues[bar + 1] - cues[bar]))
}
