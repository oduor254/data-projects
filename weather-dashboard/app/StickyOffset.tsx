'use client'

import { useEffect } from 'react'

// Publishes the top bar's height as --topbar-h so sticky tabs sit right under it (it grows when links wrap on phones).
export default function StickyOffset() {
  useEffect(() => {
    const bar = document.querySelector<HTMLElement>('.topbar')
    if (!bar) return
    const observer = new ResizeObserver(() => document.documentElement.style.setProperty('--topbar-h', `${bar.offsetHeight}px`))
    observer.observe(bar)
    return () => observer.disconnect()
  }, [])
  return null
}
