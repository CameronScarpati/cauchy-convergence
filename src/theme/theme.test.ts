import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  getTheme,
  initTheme,
  setTheme,
  storedTheme,
  themeStorage,
  toggleTheme,
  watchSystemTheme,
  watchTheme,
} from './theme.ts'

function fakeRoot() {
  const attrs = new Map<string, string>()
  return {
    getAttribute: (name: string) => attrs.get(name) ?? null,
    setAttribute: (name: string, value: string) => {
      attrs.set(name, value)
    },
  }
}

function fakeStorage() {
  const items = new Map<string, string>()
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => {
      items.set(key, value)
    },
    removeItem: (key: string) => {
      items.delete(key)
    },
  }
}

/* A browser that blocks site data throws a SecurityError on storage access. */
function denied(): never {
  throw new DOMException('The operation is insecure.', 'SecurityError')
}

function deniedStorage() {
  return { getItem: denied, setItem: denied, removeItem: denied }
}

describe('theme', () => {
  it('defaults to light when no data-theme is set', () => {
    expect(getTheme(fakeRoot())).toBe('light')
  })

  it('round-trips the data-theme attribute', () => {
    const root = fakeRoot()
    setTheme('dark', root)
    expect(root.getAttribute('data-theme')).toBe('dark')
    expect(getTheme(root)).toBe('dark')
    setTheme('light', root)
    expect(getTheme(root)).toBe('light')
  })

  it('reads only valid stored themes', () => {
    const storage = fakeStorage()
    expect(storedTheme(storage)).toBeNull()
    storage.setItem('cauchy-theme', 'dark')
    expect(storedTheme(storage)).toBe('dark')
    storage.setItem('cauchy-theme', 'purple')
    expect(storedTheme(storage)).toBeNull()
  })

  it('toggles and persists while the choice differs from the system theme', () => {
    const root = fakeRoot()
    const storage = fakeStorage()
    expect(toggleTheme(storage, root, 'light')).toBe('dark')
    expect(getTheme(root)).toBe('dark')
    expect(storedTheme(storage)).toBe('dark')
  })

  it('clears the stored choice when a toggle lands on the system theme', () => {
    const root = fakeRoot()
    const storage = fakeStorage()
    expect(toggleTheme(storage, root, 'light')).toBe('dark')
    expect(storedTheme(storage)).toBe('dark')
    expect(toggleTheme(storage, root, 'light')).toBe('light')
    expect(storedTheme(storage)).toBeNull()
  })

  it('follows live system changes only while no choice is stored', () => {
    const root = fakeRoot()
    const storage = fakeStorage()
    let fire: (event: { matches: boolean }) => void = () => {}
    const media = {
      addEventListener: (_type: 'change', listener: (event: { matches: boolean }) => void) => {
        fire = listener
      },
    }
    watchSystemTheme(media, storage, root)
    fire({ matches: true })
    expect(getTheme(root)).toBe('dark')
    storage.setItem('cauchy-theme', 'light')
    fire({ matches: true })
    expect(getTheme(root)).toBe('dark')
    fire({ matches: false })
    expect(getTheme(root)).toBe('dark')
  })

  it('reports no storage when reading the storage object throws', () => {
    expect(themeStorage(denied)).toBeNull()
    const storage = fakeStorage()
    expect(themeStorage(() => storage)).toBe(storage)
  })

  it('reads no stored theme when storage is missing or denied', () => {
    expect(storedTheme(null)).toBeNull()
    expect(storedTheme(deniedStorage())).toBeNull()
  })

  it('boots on the stored choice, and on the system theme without storage', () => {
    const storage = fakeStorage()
    storage.setItem('cauchy-theme', 'dark')
    const stored = fakeRoot()
    initTheme(storage, stored, 'light')
    expect(getTheme(stored)).toBe('dark')

    const missing = fakeRoot()
    initTheme(null, missing, 'dark')
    expect(missing.getAttribute('data-theme')).toBe('dark')

    const blocked = fakeRoot()
    initTheme(deniedStorage(), blocked, 'dark')
    expect(blocked.getAttribute('data-theme')).toBe('dark')
  })

  it('still toggles when the choice cannot be stored', () => {
    const missing = fakeRoot()
    expect(toggleTheme(null, missing, 'light')).toBe('dark')
    expect(getTheme(missing)).toBe('dark')

    const blocked = fakeRoot()
    expect(toggleTheme(deniedStorage(), blocked, 'light')).toBe('dark')
    expect(getTheme(blocked)).toBe('dark')
    expect(toggleTheme(deniedStorage(), blocked, 'light')).toBe('light')
    expect(getTheme(blocked)).toBe('light')
  })

  it('follows live system changes when storage is missing or denied', () => {
    for (const storage of [null, deniedStorage()]) {
      const root = fakeRoot()
      let fire: (event: { matches: boolean }) => void = () => {}
      const media = {
        addEventListener: (_type: 'change', listener: (event: { matches: boolean }) => void) => {
          fire = listener
        },
      }
      watchSystemTheme(media, storage, root)
      fire({ matches: true })
      expect(getTheme(root)).toBe('dark')
      fire({ matches: false })
      expect(getTheme(root)).toBe('light')
    }
  })
})

describe('theme watch', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('reports every theme change on the root until the clean-up', () => {
    const watchers = new Set<() => void>()
    const root = fakeRoot()
    vi.stubGlobal('document', { documentElement: root, querySelectorAll: () => [] })
    vi.stubGlobal('getComputedStyle', () => ({ getPropertyValue: () => '' }))
    vi.stubGlobal(
      'MutationObserver',
      class {
        private readonly callback: () => void
        constructor(callback: () => void) {
          this.callback = callback
        }
        observe(target: unknown, options: MutationObserverInit) {
          if (target === root && options.attributeFilter?.includes('data-theme')) {
            watchers.add(this.callback)
          }
        }
        disconnect() {
          watchers.delete(this.callback)
        }
      },
    )
    const seen: string[] = []
    const stop = watchTheme(() => seen.push(getTheme()))
    setTheme('dark')
    for (const notify of watchers) notify()
    expect(seen).toEqual(['dark'])
    stop()
    expect(watchers.size).toBe(0)
  })
})

/* A page with the two theme-color metas of index.html, whose --bg follows the
   data-theme of its root as tokens.css does. Any other selector finds nothing
   and any other token is empty, as in a browser. */
function fakePage() {
  const root = fakeRoot()
  const metas = ['#F6F7F6', '#101418'].map((color) => {
    const meta = fakeRoot()
    meta.setAttribute('content', color)
    return meta
  })
  vi.stubGlobal('document', {
    documentElement: root,
    querySelectorAll: (selector: string) =>
      selector === 'meta[name="theme-color"]' ? metas : [],
  })
  const background = () => (getTheme(root) === 'dark' ? ' #101418' : ' #F6F7F6')
  vi.stubGlobal('getComputedStyle', () => ({
    getPropertyValue: (name: string) => (name === '--bg' ? background() : ''),
  }))
  const colors = () => metas.map((meta) => meta.getAttribute('content'))
  return { root, colors }
}

describe('browser theme colour', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('follows the in-page switch whichever system scheme the metas match', () => {
    const { root, colors } = fakePage()
    const storage = fakeStorage()
    toggleTheme(storage, root, 'light')
    expect(colors()).toEqual(['#101418', '#101418'])
    toggleTheme(storage, root, 'light')
    expect(colors()).toEqual(['#F6F7F6', '#F6F7F6'])
  })

  it('takes a stored choice at boot', () => {
    const { root, colors } = fakePage()
    const storage = fakeStorage()
    storage.setItem('cauchy-theme', 'dark')
    initTheme(storage, root, 'light')
    expect(colors()).toEqual(['#101418', '#101418'])
  })

  it('follows a live system change while no choice is stored', () => {
    const { root, colors } = fakePage()
    let fire: (event: { matches: boolean }) => void = () => {}
    const media = {
      addEventListener: (_type: 'change', listener: (event: { matches: boolean }) => void) => {
        fire = listener
      },
    }
    watchSystemTheme(media, fakeStorage(), root)
    fire({ matches: true })
    expect(colors()).toEqual(['#101418', '#101418'])
  })

  it('keeps the authored colours when the background token is empty', () => {
    const { root, colors } = fakePage()
    vi.stubGlobal('getComputedStyle', () => ({ getPropertyValue: () => '' }))
    setTheme('dark', root)
    expect(colors()).toEqual(['#F6F7F6', '#101418'])
  })
})
