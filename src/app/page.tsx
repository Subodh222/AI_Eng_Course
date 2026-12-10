import { ModuleRows, OverallProgress, ResumeButton } from '@/components/course-lists'
import { getAllLessons, getCourse, getModules } from '@/lib/course'

export default function HomePage() {
  const course = getCourse()
  const lessons = getAllLessons()
  const modules = getModules()
  const ids = lessons.map((l) => l.id)

  return (
    <div className="mx-auto max-w-3xl px-5 py-10 sm:px-8 sm:py-14">
      <h1 className="text-balance text-4xl font-semibold leading-[1.1] tracking-tight sm:text-5xl">{course.title}</h1>
      <p className="mt-5 max-w-2xl font-read text-lg leading-relaxed text-muted">{course.tagline}</p>

      <div className="mt-8"><ResumeButton lessons={lessons.map((l) => [l.id, l.title])} /></div>
      <OverallProgressBlock ids={ids} moduleCount={modules.length} />

      <h2 className="mb-3 mt-12 text-lg font-semibold">Modules</h2>
      <ModuleRows modules={modules.map((m) => ({ num: m.num, title: m.title, description: m.description, ids: m.lessons.map((l) => l.id) }))} />

      <p className="mt-10 text-sm text-muted">
        Course structure is read from the{' '}
        <a className="text-accent-fg underline decoration-accent/30 underline-offset-4 hover:decoration-current" href={course.source.repo} target="_blank" rel="noopener noreferrer">GitHub repository</a>
        . Lessons are written by Amit Shekhar and published at Outcome School.
      </p>
    </div>
  )
}

function OverallProgressBlock({ ids, moduleCount }: { ids: string[]; moduleCount: number }) {
  return (
    <div className="mt-8 max-w-md">
      <OverallProgress ids={ids} />
      <p className="mt-2 text-xs text-faint">{moduleCount} modules · {ids.length} lessons. Progress is saved in this browser.</p>
    </div>
  )
}
