import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { DEFAULT_CONFIG } from '../config.ts'
import { ConvergenceCanvas } from './ConvergenceCanvas.tsx'

it('names the location line as it is drawn', () => {
  const html = renderToStaticMarkup(<ConvergenceCanvas config={DEFAULT_CONFIG} />)
  expect(html).toContain('against the dotted location line"')
})
