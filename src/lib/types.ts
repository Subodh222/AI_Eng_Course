export type LessonKind = 'article' | 'video' | 'external'

export interface VideoLink { title: string; url: string }

export interface Lesson {
  /** URL-safe, unique id. For blog lessons this is the blog slug. */
  id: string
  title: string
  /** Original source (blog post, YouTube video or repository). */
  url: string
  kind: LessonKind
  /** 1-based position across the whole course. */
  order: number
  module: number
  /** Display number such as "3.7". */
  number: string
  summary?: string
  outline?: string[]
  videos?: VideoLink[]
}

export interface Resource { title: string; url: string; type: string }

export interface Module {
  id: string
  num: number
  title: string
  description: string
  outcome: string
  lessons: Lesson[]
  resources: Resource[]
}

export interface Course {
  title: string
  tagline: string
  source: { repo: string; readme: string; branch: string; syncedAt: string }
  modules: Module[]
}

/** Slim shapes sent to client components (keeps the RSC payload small). */
export interface NavLesson { id: string; title: string; kind: LessonKind }
export interface NavModule { num: number; title: string; lessons: NavLesson[] }
