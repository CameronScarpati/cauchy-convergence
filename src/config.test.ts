import { describe, expect, it } from 'vitest'
import {
  DEFAULT_CONFIG,
  LIMITS,
  PRESETS,
  SPEED_STOPS,
  runKey,
  type SimConfig,
} from './config.ts'

/* Presets bypass the sliders, so they must stay inside the ranges the
   sliders can express or the controls desync from the running config. */
describe('classroom presets', () => {
  it('has unique labels', () => {
    const labels = PRESETS.map((p) => p.label)
    expect(new Set(labels).size).toBe(labels.length)
  })

  it.each(PRESETS.map((p) => [p.label, p] as const))('%s stays in control range', (_, preset) => {
    const { config } = preset
    for (const key of ['location', 'scale', 'runs'] as const) {
      expect(config[key]).toBeGreaterThanOrEqual(LIMITS[key].min)
      expect(config[key]).toBeLessThanOrEqual(LIMITS[key].max)
    }
    expect(SPEED_STOPS).toContain(config.samplesPerSecond)
    expect(config.seed).toBeGreaterThanOrEqual(0)
    expect(config.maxSamples).toBeGreaterThan(0)
  })

  it('describes the Normal preset by its running mean', () => {
    const normal = PRESETS.find((p) => p.config.distribution === 'normal')
    expect(normal?.note).toMatch(/^The running mean of Normal draws settles/)
  })

  it('pairs each distribution with its natural axis', () => {
    for (const preset of PRESETS) {
      expect(preset.config.yMode).toBe(
        preset.config.distribution === 'normal' ? 'linear' : 'symlog',
      )
    }
  })
})

describe('runKey', () => {
  const other: SimConfig = {
    distribution: 'normal',
    location: 1,
    scale: 2,
    seed: 43,
    samplesPerSecond: 500,
    maxSamples: 4000,
    yMode: 'linear',
    runs: 2,
  }
  const settings = Object.keys(DEFAULT_CONFIG) as (keyof SimConfig)[]
  const startsNewRun = (setting: keyof SimConfig) =>
    runKey({ ...DEFAULT_CONFIG, [setting]: other[setting] }) !== runKey(DEFAULT_CONFIG)

  it('changes with every setting but the speed and the vertical axis', () => {
    expect(settings.filter((setting) => !startsNewRun(setting))).toEqual([
      'samplesPerSecond',
      'yMode',
    ])
  })
})
