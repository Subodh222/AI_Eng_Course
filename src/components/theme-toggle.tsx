'use client'

import { Moon, Sun } from 'lucide-react'
import { Button } from '@/components/ui/button'

export const THEME_KEY = 'aiec:theme'

export function ThemeToggle() {
  const toggle = () => {
    const next = document.documentElement.classList.contains('dark') ? 'light' : 'dark'
    document.documentElement.classList.toggle('dark', next === 'dark')
    try { localStorage.setItem(THEME_KEY, next) } catch { /* ignore */ }
  }
  // Both icons render; CSS picks one, so there is no hydration mismatch and no flash.
  return (
    <Button variant="ghost" size="icon" onClick={toggle} aria-label="Toggle light and dark theme" title="Toggle theme">
      <Sun className="hidden h-[18px] w-[18px] dark:block" />
      <Moon className="h-[18px] w-[18px] dark:hidden" />
    </Button>
  )
}
