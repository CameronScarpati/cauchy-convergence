import { afterEach, expect, it, vi } from 'vitest'
import { watchFontLoading } from './watchFontLoading.ts'

afterEach(() => {
  vi.unstubAllGlobals()
})

it('calls back for every font that arrives, until the clean-up', () => {
  const fonts = new EventTarget()
  vi.stubGlobal('document', { fonts })
  const redraw = vi.fn()
  const stop = watchFontLoading(redraw)
  expect(redraw).not.toHaveBeenCalled()
  fonts.dispatchEvent(new Event('loadingdone'))
  fonts.dispatchEvent(new Event('loadingdone'))
  expect(redraw).toHaveBeenCalledTimes(2)
  stop()
  fonts.dispatchEvent(new Event('loadingdone'))
  expect(redraw).toHaveBeenCalledTimes(2)
})
