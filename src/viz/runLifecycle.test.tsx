import { beforeEach, expect, it, vi } from 'vitest'
import { DEFAULT_CONFIG } from '../config.ts'
import { useReducedMotion } from '../ui/useReducedMotion.ts'
import { ConvergenceCanvas } from './ConvergenceCanvas.tsx'

/* Refs and effects without a DOM: the canvas holds its whole run in refs
   and skips drawing while there is no element to draw on. */
const hooks = vi.hoisted(() => ({
  slots: [] as { current?: unknown; deps?: readonly unknown[] | undefined }[],
  at: 0,
  effects: [] as (() => void)[],
  frame: (_dt: number) => {},
}))

vi.mock('react', async (original) => ({
  ...(await original<typeof import('react')>()),
  useRef: (initial: unknown) => (hooks.slots[hooks.at++] ??= { current: initial }),
  useEffect: (run: () => void, deps?: readonly unknown[]) => {
    const at = hooks.at++
    const before = hooks.slots[at]?.deps
    if (before && deps?.every((dep, i) => Object.is(dep, before[i]))) return
    hooks.slots[at] = { deps }
    hooks.effects.push(run)
  },
}))
vi.mock('../ui/useReducedMotion.ts', () => ({ useReducedMotion: vi.fn(() => false) }))
vi.mock('./useAnimationLoop.ts', () => ({
  useAnimationLoop: (frame: (dt: number) => void) => {
    hooks.frame = frame
  },
}))

beforeEach(() => {
  hooks.slots = []
  vi.mocked(useReducedMotion).mockReturnValue(false)
  vi.useFakeTimers()
  vi.stubGlobal('window', globalThis)
})

it('a paused run is not emptied when reduced motion is switched on and off', () => {
  let n = 0
  const render = (paused: boolean) => {
    hooks.at = 0
    ConvergenceCanvas({
      config: DEFAULT_CONFIG,
      paused,
      onReadout: (readout) => {
        n = readout.n
      },
    })
    for (const run of hooks.effects.splice(0)) run()
  }
  render(false)
  hooks.frame(100)
  render(true)
  vi.mocked(useReducedMotion).mockReturnValue(true)
  render(true)
  expect(n).toBe(DEFAULT_CONFIG.maxSamples)
  vi.mocked(useReducedMotion).mockReturnValue(false)
  render(true)
  expect(n).toBe(DEFAULT_CONFIG.maxSamples)
})

it.each([
  ['a restart', { restartToken: 1 }],
  ['a new seed', { config: { ...DEFAULT_CONFIG, seed: DEFAULT_CONFIG.seed + 1 } }],
])('starts again on %s', (_name, change) => {
  let n = -1
  const render = (props: object) => {
    hooks.at = 0
    ConvergenceCanvas({
      config: DEFAULT_CONFIG,
      paused: false,
      onReadout: (readout) => {
        n = readout.n
      },
      ...props,
    })
    for (const run of hooks.effects.splice(0)) run()
  }
  render({})
  hooks.frame(100)
  vi.advanceTimersByTime(250)
  expect(n).toBeGreaterThan(0)
  render(change)
  expect(n).toBe(0)
})
