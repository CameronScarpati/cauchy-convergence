import { describe, expect, it } from 'vitest'
import { mulberry32 } from '../sim/prng.ts'
import { createRunningMean, mean, meanPush } from '../sim/runningStats.ts'
import { cauchySample } from '../sim/sampling.ts'
import { DEFAULT_MARGIN, drawOffScaleMarkers, labelStarts } from './draw.ts'
import { offScaleEvents } from './offScale.ts'
import { formatReadout, makeXScale, makeYScale } from './scales.ts'

const HEIGHT = 420
/* One character of the 11px mono face. */
const CHAR = 6.6

describe('labelStarts', () => {
  it('puts a label right of its arrow while there is room', () => {
    expect(labelStarts([{ x: 100, width: 50 }], 0, 400)).toEqual([109])
  })

  it('moves a label left where the right side leaves the plot', () => {
    expect(labelStarts([{ x: 380, width: 50 }], 0, 400)).toEqual([321])
    expect(labelStarts([{ x: 341, width: 50 }], 0, 400)).toEqual([350])
    expect(labelStarts([{ x: 342, width: 50 }], 0, 400)).toEqual([283])
  })

  it('leaves a label out where neither side has room', () => {
    expect(labelStarts([{ x: 30, width: 50 }], 0, 80)).toEqual([null])
  })

  it('keeps 9 px clear of the next arrow', () => {
    const next = { x: 168, width: 500 }
    expect(labelStarts([{ x: 100, width: 50 }, next], 0, 400)).toEqual([109, null])
    expect(labelStarts([{ x: 100, width: 51 }, next], 0, 400)).toEqual([40, null])
  })

  it('keeps 9 px clear of the labels already placed', () => {
    const first = { x: 100, width: 50 }
    expect(labelStarts([first, { x: 227, width: 50 }], 0, 280)).toEqual([109, 168])
    expect(labelStarts([first, { x: 226, width: 50 }], 0, 280)).toEqual([109, null])
  })
})

interface Drawn {
  arrows: { x: number; y: number; color: string }[]
  labels: { start: number; end: number; y: number; text: string; color: string }[]
}

/* Draws the markers of a finished seeded run and records what lands where. */
function drawnMarkers(seed: number, width: number, mode: 'symlog' | 'linear'): Drawn {
  const rng = mulberry32(seed)
  const acc = createRunningMean()
  const n = 5000
  const draws = new Float64Array(n)
  const means = new Float64Array(n)
  for (let i = 0; i < n; i++) {
    draws[i] = cauchySample(rng, 0, 1)
    meanPush(acc, draws[i] ?? NaN)
    means[i] = mean(acc)
  }
  const { left, right, top, bottom } = DEFAULT_MARGIN
  const y = makeYScale(mode, 0, 1, [HEIGHT - bottom, top])
  const drawn: Drawn = { arrows: [], labels: [] }
  const ctx = {
    fillStyle: '',
    textAlign: 'left',
    save() {},
    restore() {},
    beginPath() {},
    lineTo() {},
    closePath() {},
    fill() {},
    strokeText() {},
    measureText: (text: string) => ({ width: text.length * CHAR }),
    moveTo(x: number, edge: number) {
      drawn.arrows.push({ x, y: edge, color: this.fillStyle })
    },
    fillText(text: string, x: number, edge: number) {
      const size = text.length * CHAR
      const start = this.textAlign === 'right' ? x - size : x
      drawn.labels.push({ start, end: start + size, y: edge, text, color: this.fillStyle })
    },
  }
  drawOffScaleMarkers(
    ctx as unknown as CanvasRenderingContext2D,
    { width, height: HEIGHT, margin: DEFAULT_MARGIN },
    makeXScale(n, [left, width - right]),
    y,
    offScaleEvents(y, draws, means, n, 5).latest,
    {
      color: 'arrow',
      labelColor: 'label',
      casing: 'casing',
      font: 'mono',
      formatValue: formatReadout,
    },
  )
  return drawn
}

describe('drawOffScaleMarkers', () => {
  /* The widths of the chart on pages 1280 and 390 px wide. */
  it.each([
    [642, 'symlog'],
    [642, 'linear'],
    [324, 'symlog'],
    [324, 'linear'],
  ] as const)('keeps labels apart on seeds 1 to 60 at %i px, %s', (width, mode) => {
    let labels = 0
    for (let seed = 1; seed <= 60; seed++) {
      const drawn = drawnMarkers(seed, width, mode)
      labels += drawn.labels.length
      for (const label of drawn.labels) {
        expect(label.start).toBeGreaterThanOrEqual(DEFAULT_MARGIN.left)
        expect(label.end).toBeLessThanOrEqual(width - DEFAULT_MARGIN.right)
        for (const arrow of drawn.arrows.filter((a) => a.y === label.y)) {
          expect(Math.max(label.start - arrow.x, arrow.x - label.end)).toBeGreaterThan(8.99)
        }
        for (const other of drawn.labels) {
          if (other === label || other.y !== label.y) continue
          expect(
            Math.max(label.start - other.end, other.start - label.end),
          ).toBeGreaterThan(8.99)
        }
      }
    }
    expect(labels).toBeGreaterThan(60)
  })

  it('gives the labels their own color and the arrows the trace color', () => {
    const drawn = drawnMarkers(42, 642, 'symlog')
    expect(new Set(drawn.arrows.map((a) => a.color))).toEqual(new Set(['arrow']))
    expect(new Set(drawn.labels.map((l) => l.color))).toEqual(new Set(['label']))
  })
})
