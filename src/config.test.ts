import { describe, expect, it } from 'vitest'
import { LIMITS, PRESETS, SPEED_STOPS } from './config.ts'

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
