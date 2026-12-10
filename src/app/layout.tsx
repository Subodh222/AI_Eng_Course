import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import { AppShell } from '@/components/app-shell'
import { THEME_KEY } from '@/components/theme-toggle'
import { getCourse, getNav } from '@/lib/course'
import './globals.css'

const course = getCourse()

export const metadata: Metadata = {
  title: { default: course.title, template: `%s · ${course.title}` },
  description: course.tagline,
}
export const viewport: Viewport = {
  themeColor: [{ media: '(prefers-color-scheme: light)', color: '#ffffff' }, { media: '(prefers-color-scheme: dark)', color: '#0c0e12' }],
}

// Runs before first paint so the saved (or system) theme is applied without a flash.
const themeScript = `(function(){try{var t=localStorage.getItem('${THEME_KEY}');var d=t==='dark'||(t!=='light'&&matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.classList.toggle('dark',d)}catch(e){}})()`

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
      <body>
        <AppShell nav={getNav()} title={course.title} repoUrl={course.source.repo}>{children}</AppShell>
      </body>
    </html>
  )
}
