/** Calls back when a web font arrives, because canvas text keeps the font it was drawn with. Returns the clean-up. */
export function watchFontLoading(onChange: () => void): () => void {
  document.fonts.addEventListener('loadingdone', onChange)
  return () => {
    document.fonts.removeEventListener('loadingdone', onChange)
  }
}
