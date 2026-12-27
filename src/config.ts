import type { YMode } from './viz/scales.ts'

export type Distribution = 'cauchy' | 'normal'

export interface SimConfig {
  distribution: Distribution
  /* x0 for Cauchy, mu for Normal */
  location: number
  /* gamma for Cauchy, sigma for Normal */
  scale: number
  seed: number
  samplesPerSecond: number
  maxSamples: number
  yMode: YMode
  /* independent overlaid runs, seeded deterministically from the base seed */
  runs: number
}

export const DEFAULT_CONFIG: SimConfig = {
  distribution: 'cauchy',
  location: 0,
  scale: 1,
  seed: 42,
  samplesPerSecond: 250,
  maxSamples: 5000,
  yMode: 'symlog',
  runs: 1,
}

/* The settings that start a new run when they change. The speed and the
   vertical axis act on the run that is on the chart. */
export function runKey(config: SimConfig): string {
  const { distribution, location, scale, seed, runs, maxSamples } = config
  return [distribution, location, scale, seed, runs, maxSamples].join('|')
}

/* What the sliders can express. Presets bypass the sliders, so they must stay
   inside these too. */
export const LIMITS = {
  location: { min: -5, max: 5, step: 0.1 },
  scale: { min: 0.1, max: 5, step: 0.1 },
  runs: { min: 1, max: 5, step: 1 },
} as const

export const SPEED_STOPS = [25, 50, 100, 250, 500, 1000, 2000]

/* Snapshot of the primary run, throttled out of the draw loop for React. */
export interface Readout {
  n: number
  mean: number
  median: number
  lastValue: number
  offScaleCount: number
  done: boolean
}

/* One-click classroom scenarios: each cues a complete, reproducible story
   a teacher can talk over without touching the sliders. */
export interface Preset {
  label: string
  note: string
  config: SimConfig
}

export const PRESETS: Preset[] = [
  {
    label: 'One bad draw',
    note: 'One draw of about -2200 near sample 580 knocks the running mean off the location line, a second soon after drags it to about -12, and thousands of samples later it has still not returned.',
    config: {
      distribution: 'cauchy',
      location: 0,
      scale: 1,
      seed: 42,
      samplesPerSecond: 250,
      maxSamples: 5000,
      yMode: 'symlog',
      runs: 1,
    },
  },
  {
    label: 'Averaging buys nothing',
    note: 'Five independent Cauchy runs give five wandering means, so the jumping is not a one-off.',
    config: {
      distribution: 'cauchy',
      location: 0,
      scale: 1,
      seed: 7,
      samplesPerSecond: 500,
      maxSamples: 5000,
      yMode: 'symlog',
      runs: 5,
    },
  },
  {
    label: 'The law holds here',
    note: 'The running mean of Normal draws settles inside the tightening 95 percent band, which is what the Law of Large Numbers usually looks like.',
    config: {
      distribution: 'normal',
      location: 0,
      scale: 1,
      seed: 42,
      samplesPerSecond: 250,
      maxSamples: 5000,
      yMode: 'linear',
      runs: 1,
    },
  },
]
