export type ThemeName = 'light' | 'dark'

/* Structural subset of Element so the logic stays testable without a DOM. */
type ThemeRoot = Pick<Element, 'getAttribute' | 'setAttribute'>

const THEME_KEY = 'cauchy-theme'

export function setTheme(theme: ThemeName, root: ThemeRoot = document.documentElement): void {
  root.setAttribute('data-theme', theme)
  syncThemeColor(root)
}

/* The theme-color metas in index.html are picked by the system scheme, which an
   in-page switch does not change. Both take the page's current --bg, so the one
   the browser reads matches the page. Outside a document there are none. */
function syncThemeColor(root: ThemeRoot): void {
  if (typeof document === 'undefined') return
  const background = readToken('--bg', root as Element)
  /* No token means no stylesheet yet: the authored colours are the better ones. */
  if (!background) return
  for (const meta of document.querySelectorAll('meta[name="theme-color"]')) {
    meta.setAttribute('content', background)
  }
}

export function getTheme(root: ThemeRoot = document.documentElement): ThemeName {
  return root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'
}

/** Calls back when the theme changes, by a click or by the system. Returns the clean-up. */
export function watchTheme(onChange: () => void): () => void {
  const observer = new MutationObserver(onChange)
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme'],
  })
  return () => {
    observer.disconnect()
  }
}

export function systemTheme(): ThemeName {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

type ThemeStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

/* A browser that blocks site data throws a SecurityError when the page reads
   window.localStorage, before any method is called. Every default storage
   argument below comes from here; null means the page runs without one. */
export function themeStorage(open: () => ThemeStorage = () => localStorage): ThemeStorage | null {
  try {
    return open()
  } catch {
    return null
  }
}

/* Missing storage and a read that throws both count as no stored choice. */
export function storedTheme(storage: Pick<Storage, 'getItem'> | null): ThemeName | null {
  let value: string | null = null
  try {
    value = storage?.getItem(THEME_KEY) ?? null
  } catch {
    return null
  }
  return value === 'dark' || value === 'light' ? value : null
}

/* A stored choice wins over the system preference at boot. Without storage
   the page still boots, on the system preference. */
export function initTheme(
  storage: Pick<Storage, 'getItem'> | null = themeStorage(),
  root: ThemeRoot = document.documentElement,
  system: ThemeName = systemTheme(),
): void {
  setTheme(storedTheme(storage) ?? system, root)
}

/* Structural subset of MediaQueryList so the logic stays testable without a DOM. */
type SchemeQuery = {
  addEventListener: (type: 'change', listener: (event: { matches: boolean }) => void) => void
}

/* While no choice is stored, the app follows live OS theme changes (sunset
   auto-switch); a stored choice wins and the listener leaves it alone.
   Without storage no choice can be stored, so the app always follows. */
export function watchSystemTheme(
  media: SchemeQuery = window.matchMedia('(prefers-color-scheme: dark)'),
  storage: Pick<Storage, 'getItem'> | null = themeStorage(),
  root: ThemeRoot = document.documentElement,
): void {
  media.addEventListener('change', (event) => {
    if (storedTheme(storage) === null) setTheme(event.matches ? 'dark' : 'light', root)
  })
}

export function toggleTheme(
  storage: Pick<Storage, 'setItem' | 'removeItem'> | null = themeStorage(),
  root: ThemeRoot = document.documentElement,
  system: ThemeName = systemTheme(),
): ThemeName {
  const next: ThemeName = getTheme(root) === 'dark' ? 'light' : 'dark'
  setTheme(next, root)
  /* Landing back on the system's own theme clears the stored choice, so the
     app resumes following the OS instead of freezing one answer forever. */
  try {
    if (next === system) storage?.removeItem(THEME_KEY)
    else storage?.setItem(THEME_KEY, next)
  } catch {
    /* The write was refused: the choice holds until the page reloads. */
  }
  return next
}

/* The color tokens of each distribution on the chart. Small text takes its own
   token, because the hue of the Cauchy traces is too light for it. */
export const TRACE_TOKENS = {
  cauchy: { line: '--cauchy', text: '--cauchy-text' },
  normal: { line: '--normal', text: '--normal' },
} as const

/* Canvas code cannot use CSS custom properties directly, so it reads the
   computed token values off the themed root element. */
export function readToken(name: string, el: Element = document.documentElement): string {
  return getComputedStyle(el).getPropertyValue(name).trim()
}
