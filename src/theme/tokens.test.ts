/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { TRACE_TOKENS } from './theme.ts'

const css = readFileSync(new URL('./tokens.css', import.meta.url), 'utf8')
const styles = readFileSync(new URL('../index.css', import.meta.url), 'utf8')

/* The hex value of a token in one theme; dark falls back to the light value. */
function token(name: string, theme: 'light' | 'dark'): string {
  const split = css.indexOf(":root[data-theme='dark']")
  expect(split).toBeGreaterThan(0)
  const find = (block: string) =>
    new RegExp(`${name}:\\s*(#[0-9a-f]{6});`, 'i').exec(block)?.[1]
  const light = find(css.slice(0, split))
  const value = theme === 'dark' ? (find(css.slice(split)) ?? light) : light
  if (value === undefined) throw new Error(`No color for ${name}`)
  return value
}

/* Relative luminance and contrast ratio as WCAG defines them. */
function luminance(hex: string): number {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((i) => {
    const c = Number.parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contrast(a: string, b: string): number {
  const [hi = 0, lo = 0] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

describe('labels on the chart', () => {
  it.each([
    ['cauchy', 'light'],
    ['cauchy', 'dark'],
    ['normal', 'light'],
    ['normal', 'dark'],
  ] as const)('%s values hold 4.5:1 on the %s surface', (distribution, theme) => {
    const text = token(TRACE_TOKENS[distribution].text, theme)
    expect(contrast(text, token('--surface', theme))).toBeGreaterThanOrEqual(4.5)
  })
})

/* The color token that a rule of index.css uses for a property. */
function tokenOf(selector: string, property: string): string {
  const start = styles.indexOf(`\n${selector} {`)
  const body = start < 0 ? '' : styles.slice(start, styles.indexOf('}', start))
  const match = new RegExp(`\\s${property}:[^;]*var\\((--[\\w-]+)\\);`).exec(body)
  if (!match?.[1]) throw new Error(`No ${property} token in ${selector}`)
  return match[1]
}

describe.each(['light', 'dark'] as const)('controls in the %s theme hold 3:1', (theme) => {
  it.each([
    ['.segmented input:checked:focus-visible + span', 'outline-color', '--text'],
    ['.seed-field input', 'border', '--surface'],
    ["input[type='range']::-webkit-slider-runnable-track", 'background', '--surface'],
    ["input[type='range']::-moz-range-track", 'background', '--surface'],
  ])('%s', (selector, property, behind) => {
    const front = token(tokenOf(selector, property), theme)
    expect(contrast(front, token(behind, theme))).toBeGreaterThanOrEqual(3)
  })
})
