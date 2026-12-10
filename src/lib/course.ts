import raw from '../../data/course.json'
import type { Course, Lesson, Module, NavModule } from './types'

/**
 * Single access point for course data. The JSON is generated from the GitHub
 * repository by `npm run sync`; nothing in the UI hardcodes course content.
 */
const course = raw as unknown as Course

export const getCourse = () => course
export const getModules = (): Module[] => course.modules

const lessons: Lesson[] = course.modules.flatMap((m) => m.lessons).sort((a, b) => a.order - b.order)
const byId = new Map(lessons.map((l) => [l.id, l]))
const byUrl = new Map(lessons.map((l) => [normalizeUrl(l.url), l]))
const modulesByNum = new Map(course.modules.map((m) => [m.num, m]))

export function normalizeUrl(url: string) {
  try {
    const u = new URL(url)
    return `${u.origin}${u.pathname.replace(/\/+$/, '')}`
  } catch {
    return url
  }
}

export const getAllLessons = () => lessons
export const totalLessons = lessons.length
export const getLesson = (id: string) => byId.get(id)
export const getLessonByUrl = (url: string) => byUrl.get(normalizeUrl(url))
export const getModule = (num: number) => modulesByNum.get(num)

export function getAdjacent(id: string) {
  const i = lessons.findIndex((l) => l.id === id)
  return { prev: i > 0 ? lessons[i - 1] : undefined, next: i >= 0 && i < lessons.length - 1 ? lessons[i + 1] : undefined }
}

export const lessonHref = (id: string) => `/learn/${id}`
export const moduleHref = (num: number) => `/module/${num}`

export function getNav(): NavModule[] {
  return course.modules.map((m) => ({
    num: m.num,
    title: m.title,
    lessons: m.lessons.map((l) => ({ id: l.id, title: l.title, kind: l.kind })),
  }))
}

export function youtubeId(url: string): string | null {
  try {
    const u = new URL(url)
    if (u.hostname.includes('youtu.be')) return u.pathname.slice(1) || null
    return u.searchParams.get('v')
  } catch {
    return null
  }
}
