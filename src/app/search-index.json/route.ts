import { getModules } from '@/lib/course'

export const dynamic = 'force-static'

/** Lightweight search index generated from the course data (titles + README outlines). */
export function GET() {
  const entries = getModules().flatMap((m) => [
    { type: 'module', id: m.id, title: m.title, module: m.num, moduleTitle: m.title, keywords: m.description.toLowerCase().slice(0, 300) },
    ...m.lessons.map((l) => ({
      type: 'lesson',
      id: l.id,
      title: l.title,
      module: m.num,
      moduleTitle: m.title,
      kind: l.kind,
      keywords: [...(l.outline ?? []), l.summary ?? ''].join(' ').toLowerCase().slice(0, 600),
    })),
  ])
  return Response.json({ entries }, { headers: { 'cache-control': 'public, max-age=3600' } })
}
