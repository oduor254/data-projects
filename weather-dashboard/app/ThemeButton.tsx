'use client'

import { useEffect, useState } from 'react'

const THEMES = [
  { id: 'system', label: 'System', icon: '🖥️' },
  { id: 'light', label: 'Light', icon: '☀️' },
  { id: 'dark', label: 'Dark', icon: '🌑' },
  { id: 'sky', label: 'Sky', icon: '⛅' },
  { id: 'midnight', label: 'Midnight', icon: '🌌' },
]

// One button that cycles through the themes; the choice is saved and applied by layout.tsx on the next visit.
export default function ThemeButton() {
  const [theme, setTheme] = useState('system')
  useEffect(() => { setTheme(localStorage.getItem('theme') ?? 'system') }, [])

  const index = Math.max(0, THEMES.findIndex((t) => t.id === theme))
  const current = THEMES[index]

  function next() {
    const nextId = THEMES[(index + 1) % THEMES.length].id
    setTheme(nextId)
    if (nextId === 'system') {
      delete document.documentElement.dataset.theme
      localStorage.removeItem('theme')
    } else {
      document.documentElement.dataset.theme = nextId
      localStorage.setItem('theme', nextId)
    }
  }

  return (
    <button type="button" className="theme-button" onClick={next}
      aria-label={`Theme: ${current.label}. Click to change`} title="Click to change theme">
      <span aria-hidden="true">{current.icon}</span> {current.label}
    </button>
  )
}
