import { afterEach, describe, expect, it, vi } from 'vitest'
import { prefersReducedMotion, watchReducedMotion } from './useReducedMotion.ts'

/* A media query list whose match can change while it is being watched. */
class FakeQuery extends EventTarget {
  matches = false
  change(matches: boolean) {
    this.matches = matches
    this.dispatchEvent(new Event('change'))
  }
}

describe('reduced motion setting', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('follows a change made after load, until the clean-up', () => {
    const query = new FakeQuery()
    const other = new FakeQuery()
    vi.stubGlobal('window', {
      matchMedia: (text: string) =>
        text === '(prefers-reduced-motion: reduce)' ? query : other,
    })
    const seen: boolean[] = []
    const stop = watchReducedMotion(() => seen.push(prefersReducedMotion()))
    expect(prefersReducedMotion()).toBe(false)
    query.change(true)
    query.change(false)
    expect(seen).toEqual([true, false])
    stop()
    query.change(true)
    expect(seen).toEqual([true, false])
  })
})
