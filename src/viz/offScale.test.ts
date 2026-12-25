import { describe, expect, it } from 'vitest'
import { mulberry32 } from '../sim/prng.ts'
import { createRunningMean, mean, meanPush } from '../sim/runningStats.ts'
import { cauchySample, normalSample } from '../sim/sampling.ts'
import { offScaleEvents } from './offScale.ts'
import { makeYScale } from './scales.ts'

const N = 5000
const range: [number, number] = [400, 0]

/* The seed 42 run of the chart: its draws and its running means. */
function run(sample: typeof cauchySample) {
  const rng = mulberry32(42)
  const acc = createRunningMean()
  const draws = new Float64Array(N)
  const means = new Float64Array(N)
  for (let i = 0; i < N; i++) {
    const value = sample(rng, 0, 1)
    meanPush(acc, value)
    draws[i] = value
    means[i] = mean(acc)
  }
  return { draws, means }
}

describe('offScaleEvents', () => {
  const log = makeYScale('symlog', 0, 1, range)

  it('judges the same Cauchy run anew on each axis', () => {
    const { draws, means } = run(cauchySample)
    const onLog = offScaleEvents(log, draws, means, N, 5)
    expect(onLog.count).toBe(4)
    expect(onLog.latest.map((e) => e.n)).toEqual([578, 582, 1072, 2585])
    expect(onLog.latest[0]?.value).toBeCloseTo(-2200.081, 3)

    const linear = offScaleEvents(makeYScale('linear', 0, 1, range), draws, means, N, 5)
    expect(linear.count).toBe(442)
    expect(linear.latest).toHaveLength(5)
  })

  it('judges the same Normal run anew on each axis', () => {
    const { draws, means } = run(normalSample)
    const linear = makeYScale('linear', 0, 1, range, 2.5)
    expect(offScaleEvents(linear, draws, means, N, 5).count).toBe(71)
    expect(offScaleEvents(log, draws, means, N, 5)).toEqual({ count: 0, latest: [] })
  })

  it('looks only at the samples drawn so far', () => {
    const { draws, means } = run(cauchySample)
    expect(offScaleEvents(log, draws, means, 581, 5).count).toBe(1)
  })

  it('marks the running mean where the draw itself is on the axis', () => {
    const draws = Float64Array.of(5000, 1)
    const means = Float64Array.of(5000, 2500.5)
    expect(offScaleEvents(log, draws, means, 2, 5).latest).toEqual([
      { n: 1, value: 5000 },
      { n: 2, value: 2500.5 },
    ])
  })
})
