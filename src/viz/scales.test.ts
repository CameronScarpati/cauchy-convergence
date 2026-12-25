import { describe, expect, it } from 'vitest'
import {
  SYMLOG_LIMIT,
  formatReadout,
  formatTick,
  isOffScale,
  makeXScale,
  makeYScale,
  yTickValues,
} from './scales.ts'

describe('makeXScale', () => {
  it('maps sample 1 to the left edge and the max to the right edge', () => {
    const x = makeXScale(5000, [0, 800])
    expect(x(1)).toBe(0)
    expect(x(5000)).toBe(800)
  })

  it('spreads decades evenly in log mode', () => {
    const x = makeXScale(10000, [0, 800], 'log')
    expect(x(1)).toBeCloseTo(0, 9)
    expect(x(10000)).toBeCloseTo(800, 9)
    expect(x(100)).toBeCloseTo(400, 9)
  })
})

describe('makeYScale symlog', () => {
  const y = makeYScale('symlog', 0, 1, [400, 0])

  it('is symmetric about the vertical center', () => {
    expect(y(0)).toBe(200)
    expect(y(50) + y(-50)).toBeCloseTo(400, 9)
  })

  it('is monotone from bottom to top', () => {
    expect(y(10)).toBeLessThan(y(1))
    expect(y(-10)).toBeGreaterThan(y(-1))
  })

  it('clamps astronomical draws to the range edge', () => {
    expect(y(1e15)).toBe(0)
    expect(y(-1e15)).toBe(400)
  })

  it.each([
    [0.1, 15.05],
    [1, 20.07],
    [5, 26.14],
  ])('keeps a draw one scale unit out clear of the center at scale %s', (gamma, px) => {
    const scaled = makeYScale('symlog', 0, gamma, [400, 0])
    expect(200 - scaled(gamma)).toBeCloseTo(px, 2)
  })
})

describe('makeYScale linear', () => {
  const y = makeYScale('linear', -1, 0.5, [400, 0])

  it('centers the location parameter and spans ten scale units each way', () => {
    expect(y(-1)).toBe(200)
    expect(y(4)).toBe(0)
    expect(y(-6)).toBe(400)
  })

  it('clamps beyond the span', () => {
    expect(y(1000)).toBe(0)
    expect(y(-1000)).toBe(400)
  })

  it('honors a tighter span factor for the Normal view', () => {
    const tight = makeYScale('linear', 0, 1, [400, 0], 3)
    expect(tight(0)).toBe(200)
    expect(tight(3)).toBe(0)
    expect(tight(-3)).toBe(400)
    expect(tight(50)).toBe(0)
  })
})

describe('isOffScale', () => {
  it('flags values outside the domain in either mode', () => {
    const sym = makeYScale('symlog', 0, 1, [400, 0])
    expect(isOffScale(sym, SYMLOG_LIMIT * 2)).toBe(true)
    expect(isOffScale(sym, -SYMLOG_LIMIT * 2)).toBe(true)
    expect(isOffScale(sym, 500)).toBe(false)

    const lin = makeYScale('linear', 0, 1, [400, 0])
    expect(isOffScale(lin, 11)).toBe(true)
    expect(isOffScale(lin, -11)).toBe(true)
    expect(isOffScale(lin, 9)).toBe(false)
  })
})

describe('yTickValues', () => {
  it('returns signed decades plus zero for symlog', () => {
    const sym = makeYScale('symlog', 0, 1, [400, 0])
    expect(yTickValues('symlog', sym)).toEqual([
      -1e3, -100, -10, -1, 0, 1, 10, 100, 1e3,
    ])
  })

  it('keeps labels 11 px apart at every scale and plot height', () => {
    for (const height of [270, 372, 552]) {
      for (let step = 1; step <= 50; step++) {
        const sym = makeYScale('symlog', 0, step / 10, [height, 0])
        const ticks = yTickValues('symlog', sym)
        expect(ticks).toContain(0)
        expect(ticks).toContain(SYMLOG_LIMIT)
        for (let i = 1; i < ticks.length; i++) {
          const gap = sym(ticks[i - 1] ?? NaN) - sym(ticks[i] ?? NaN)
          expect(gap).toBeGreaterThanOrEqual(11)
        }
      }
    }
  })

  it('returns nice linear ticks covering the domain', () => {
    const lin = makeYScale('linear', 0, 1, [400, 0])
    const ticks = yTickValues('linear', lin)
    expect(ticks.length).toBeGreaterThan(3)
    expect(Math.min(...ticks)).toBe(-10)
    expect(Math.max(...ticks)).toBe(10)
  })
})

describe('formatting', () => {
  it('formats ticks compactly', () => {
    expect(formatTick(0)).toBe('0')
    expect(formatTick(-100)).toBe('-100')
    expect(formatTick(1e6)).toBe('1e6')
    expect(formatTick(-1e4)).toBe('-1e4')
    expect(formatTick(0.5)).toBe('0.5')
    expect(formatTick(5000)).toBe('5000')
  })

  it('formats readouts with fixed digits and scientific fallback', () => {
    expect(formatReadout(Number.NaN)).toBe('n/a')
    expect(formatReadout(1.5)).toBe('1.500')
    expect(formatReadout(0)).toBe('0.000')
    expect(formatReadout(123456)).toBe('1.23e+5')
    expect(formatReadout(-0.0004)).toBe('-4.00e-4')
  })
})
