import { isOffScale, type NumericScale } from './scales.ts'

export interface OffScaleEvent {
  n: number
  value: number
}

/* What a sample is marked with: the draw itself when it leaves the axis,
   else the running mean when that does, else nothing. */
export function runawayValue(scale: NumericScale, draw: number, mean: number): number | null {
  if (isOffScale(scale, draw)) return draw
  return isOffScale(scale, mean) ? mean : null
}

/*
 * The off-scale samples among the first n of a run, judged on the given axis:
 * how many there are, and the latest few to mark. draws[i] and means[i] belong
 * to sample i + 1.
 */
export function offScaleEvents(
  scale: NumericScale,
  draws: Float64Array,
  means: Float64Array,
  n: number,
  keep: number,
): { count: number; latest: OffScaleEvent[] } {
  let count = 0
  const latest: OffScaleEvent[] = []
  for (let i = 0; i < n; i++) {
    const value = runawayValue(scale, draws[i] ?? NaN, means[i] ?? NaN)
    if (value === null) continue
    count += 1
    latest.push({ n: i + 1, value })
    if (latest.length > keep) latest.shift()
  }
  return { count, latest }
}
