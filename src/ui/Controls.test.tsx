import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_CONFIG, PRESETS, type SimConfig } from '../config.ts'
import { Controls } from './Controls.tsx'
import { useReducedMotion } from './useReducedMotion.ts'

vi.mock('./useReducedMotion.ts', () => ({ useReducedMotion: vi.fn(() => false) }))

const noop = () => {}

function panel(config: SimConfig = DEFAULT_CONFIG): string {
  return renderToStaticMarkup(
    <Controls
      config={config}
      paused={false}
      onChange={noop}
      onPreset={noop}
      onTogglePause={noop}
      onRestart={noop}
      onReseed={noop}
    />,
  )
}

/* Every element of one tag: its attributes, and its text without tags. */
function elements(html: string, tag: string) {
  return [...html.matchAll(new RegExp(`<${tag}\\b([^>]*)>(.*?)</${tag}>`, 'g'))].map((m) => ({
    attrs: m[1] ?? '',
    text: (m[2] ?? '').replace(/<[^>]*>/g, ''),
  }))
}

function attr(attrs: string, name: string): string | undefined {
  return new RegExp(`(?:^|\\s)${name}="([^"]*)"`).exec(attrs)?.[1]
}

function sliders(html: string): string[] {
  return [...html.matchAll(/<input\b([^>]*)>/g)]
    .map((m) => m[1] ?? '')
    .filter((attrs) => attr(attrs, 'type') === 'range')
}

function slider(html: string, label: string): string | undefined {
  const owner = elements(html, 'label').find((l) => l.text.startsWith(label))
  const id = owner && attr(owner.attrs, 'for')
  return id === undefined ? undefined : sliders(html).find((s) => attr(s, 'id') === id)
}

beforeEach(() => {
  vi.mocked(useReducedMotion).mockReturnValue(false)
})

describe('sliders', () => {
  it('are each named by the label that points at them', () => {
    const html = panel()
    const named = ['Location', 'Scale', 'Speed', 'Overlaid runs'].map((l) => slider(html, l))
    expect(named).not.toContain(undefined)
    expect(new Set(named).size).toBe(4)
    expect(sliders(html)).toHaveLength(4)
  })

  it('announces the speed itself rather than the position of the slider', () => {
    const speed = slider(panel(), 'Speed') ?? ''
    expect(attr(speed, 'aria-valuetext')).toBe('250 samples per second')
  })
})

describe('presets', () => {
  const pressed = (config: SimConfig) =>
    elements(panel(config), 'button')
      .filter((b) => attr(b.attrs, 'aria-pressed') === 'true')
      .map((b) => b.text)

  it.each(PRESETS.map((p) => [p.label, p.config] as const))(
    '%s is the only one pressed while it runs',
    (label, config) => {
      expect(pressed(config)).toEqual([label])
    },
  )

  it('are all reported unpressed once a setting differs', () => {
    const html = panel({ ...DEFAULT_CONFIG, seed: 43 })
    const states = elements(html, 'button').map((b) => attr(b.attrs, 'aria-pressed'))
    expect(states.filter((s) => s === 'false')).toHaveLength(PRESETS.length)
    expect(states).not.toContain('true')
  })
})

describe('controls of the animation', () => {
  const disabled = (html: string) => [
    ...elements(html, 'button')
      .filter((b) => attr(b.attrs, 'disabled') !== undefined)
      .map((b) => b.text),
    ...['Location', 'Scale', 'Speed', 'Overlaid runs'].filter(
      (label) => attr(slider(html, label) ?? '', 'disabled') !== undefined,
    ),
  ]

  it('are off with reduced motion, where the chart is drawn at once', () => {
    vi.mocked(useReducedMotion).mockReturnValue(true)
    expect(disabled(panel())).toEqual(['Pause', 'Restart', 'Speed'])
  })

  it('are all on without it', () => {
    expect(disabled(panel())).toEqual([])
  })
})
