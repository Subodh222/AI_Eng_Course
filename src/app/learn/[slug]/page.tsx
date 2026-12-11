import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { Breadcrumbs } from '@/components/breadcrumbs'
import { LessonCompletionButton } from '@/components/lesson-completion-button'
import { LessonContent, LessonToc } from '@/components/lesson-content'
import { LessonNavigation } from '@/components/lesson-navigation'
import { LessonTracker } from '@/components/lesson-tracker'
import { getAdjacent, getCourse, getLesson, getModule } from '@/lib/course'

// Articles are fetched live (and cached by the data cache), so these pages must never be prerendered at build time.
export const dynamic = 'force-dynamic'

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const lesson = getLesson((await params).slug)
  return lesson ? { title: lesson.title, description: lesson.summary } : { title: 'Lesson not found' }
}

export default async function LessonPage({ params }: Props) {
  const { slug } = await params
  const lesson = getLesson(slug)
  if (!lesson) notFound()
  const mod = getModule(lesson.module)!
  const { prev, next } = getAdjacent(lesson.id)

  return (
    <div className="mx-auto max-w-[70rem] px-5 py-8 sm:px-8 xl:grid xl:grid-cols-[minmax(0,44rem)_13rem] xl:justify-center xl:gap-14">
      <article className="min-w-0">
        <LessonTracker id={lesson.id} />
        <Breadcrumbs course={getCourse().title} module={mod} lesson={lesson.title} />
        <header className="mb-8">
          <p className="text-sm text-muted">Lesson {lesson.number}</p>
          <h1 className="mt-1.5 text-balance text-[1.85rem] font-semibold leading-[1.2] tracking-tight sm:text-[2.35rem]">{lesson.title}</h1>
          <div className="mt-5 flex flex-wrap items-center gap-2">
            <LessonCompletionButton id={lesson.id} size="sm" />
            <a href={lesson.url} target="_blank" rel="noopener noreferrer" className="inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-[13px] text-muted transition-colors hover:bg-fg/5 hover:text-fg">
              Original source <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>
        </header>

        <LessonContent lesson={lesson} />

        <div className="mt-12 flex justify-center border-t border-line pt-8">
          <LessonCompletionButton id={lesson.id} />
        </div>
        <LessonNavigation current={lesson} prev={prev} next={next} />
      </article>

      <aside className="hidden xl:block" aria-label="Table of contents">
        <div className="sticky top-20 pt-[7.5rem]">
          <Suspense fallback={null}><LessonToc lesson={lesson} /></Suspense>
        </div>
      </aside>
    </div>
  )
}

export const maxDuration = 30
