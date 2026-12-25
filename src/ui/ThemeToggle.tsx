import { useSyncExternalStore } from 'react'
import { getTheme, toggleTheme, watchTheme } from '../theme/theme.ts'

export function ThemeToggle() {
  /* The theme also changes without a click, when the system switches. */
  const theme = useSyncExternalStore(watchTheme, () => getTheme())
  const dark = theme === 'dark'
  return (
    <button type="button" className="theme-toggle" onClick={() => toggleTheme()}>
      {dark ? 'Light mode' : 'Dark mode'}
    </button>
  )
}
