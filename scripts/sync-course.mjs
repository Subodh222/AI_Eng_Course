#!/usr/bin/env node
/**
 * Syncs the course structure from the GitHub repository (single source of truth).
 *
 *   node scripts/sync-course.mjs            # fetch README from GitHub
 *   node scripts/sync-course.mjs ./README.md  # parse a local copy
 *
 * Output: data/course.json  (modules -> lessons, with URLs, order, summaries)
 */
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const REPO = 'amitshekhariitbhu/ai-engineering-course'
const BRANCH = 'main'
const README_URL = `https://raw.githubusercontent.com/${REPO}/${BRANCH}/README.md`
const OUT = resolve(dirname(fileURLToPath(import.meta.url)), '../data/course.json')

const kindOf = (url) =>
  /youtube\.com|youtu\.be/.test(url) ? 'video' : /outcomeschool\.com\/blog\//.test(url) ? 'article' : 'external'

const slugify = (s) =>
  s.toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80)

const slugFor = (title, url) => {
  if (kindOf(url) === 'article') return new URL(url).pathname.split('/').filter(Boolean).pop()
  return slugify(title)
}

async function loadReadme() {
  const local = process.argv[2]
  if (local) return readFile(local, 'utf8')
  const res = await fetch(README_URL)
  if (!res.ok) throw new Error(`Failed to fetch README: ${res.status}`)
  return res.text()
}

/** Collect per-lesson detail blocks ("### 1.4 Title") keyed by lesson URL. */
function parseSections(lines) {
  const byUrl = new Map()
  for (let i = 0; i < lines.length; i++) {
    const h = lines[i].match(/^### (\d+)\.(\d+) (.+)$/)
    if (!h) continue
    const block = []
    for (let j = i + 1; j < lines.length && !/^(### |## |---\s*$)/.test(lines[j]); j++) block.push(lines[j])
    const text = block.join('\n')
    const url = text.match(/Let's get started: \[.*?\]\((https?:\/\/[^)]+)\)/)?.[1]
    if (!url) continue
    const introLines = []
    for (const l of block) {
      if (!l.trim()) { if (introLines.length) break; else continue }
      if (/^(We will cover|Let's get started|Watch the video)/.test(l)) break
      introLines.push(l.trim())
    }
    const outline = []
    const start = block.findIndex((l) => /^We will cover the following/.test(l))
    if (start >= 0) {
      for (let k = start + 1; k < block.length; k++) {
        const m = block[k].match(/^\s*[-*]\s+(.+)$/)
        if (m) outline.push(m[1].trim())
        else if (block[k].trim() && outline.length) break
      }
    }
    const videos = [...text.matchAll(/Watch the video: \[(.+?)\]\((https?:\/\/[^)]+)\)/g)].map((m) => ({ title: m[1], url: m[2] }))
    byUrl.set(url, { intro: introLines.join(' '), outline, videos })
  }
  return byUrl
}

function parse(md) {
  const lines = md.split('\n')
  const sections = parseSections(lines)

  const tagline = (lines.find((l) => l.startsWith('**AI Engineering Course - ')) ?? '')
    .replace(/^\*\*AI Engineering Course - /, '')
    .replace(/\*\*$/, '')
    .replace(/\s*Every lesson comes with.*$/, '')
    .trim()

  const modules = []
  let cur = null
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i]
    const m = l.match(/^## Module (\d+): (.+)$/)
    if (m) { cur = { num: +m[1], title: m[2].trim(), body: [] }; modules.push(cur); continue }
    if (/^## /.test(l)) { cur = null; continue }
    if (cur) cur.body.push(l)
  }

  const used = new Set()
  const uniqueSlug = (s) => { let out = s, n = 2; while (used.has(out)) out = `${s}-${n++}`; used.add(out); return out }

  let order = 0
  const result = modules.map((mod) => {
    const body = mod.body
    const listStart = body.findIndex((l) => /^\*\*Lessons in this module:\*\*/.test(l))
    const intro = body.slice(0, listStart >= 0 ? listStart : body.length)
      .filter((l) => l.trim() && !/^(---|\[#)/.test(l) && !/^[-*] \*\*/.test(l))
    const paragraphs = intro.filter((l) => !l.startsWith('>'))
    const description = paragraphs[0]?.trim() ?? ''
    const outcome = paragraphs.find((l) => /^By the end/.test(l))?.trim() ?? ''

    // Lessons: numbered list; modules without one (0, last) expose a single link instead.
    let items = []
    for (const l of body) {
      const x = l.match(/^\s*\d+\.\s+\[(.+?)\]\((https?:\/\/[^)]+)\)\s*$/)
      if (x) items.push({ title: x[1], url: x[2] })
    }
    if (!items.length) {
      const one = body.join('\n').match(/one video: \[(.+?)\]\((https?:\/\/[^)]+)\)/) ??
        body.join('\n').match(/^- \[(.+?)\]\((https?:\/\/[^)]+)\)\s*$/m)
      if (one) items.push({ title: one[1], url: one[2] })
    }

    const lessons = items.map((it, idx) => {
      const sec = sections.get(it.url)
      order += 1
      return {
        id: uniqueSlug(slugFor(it.title, it.url)),
        title: it.title,
        url: it.url,
        kind: kindOf(it.url),
        order,
        module: mod.num,
        number: `${mod.num}.${idx + 1}`,
        summary: sec?.intro || undefined,
        outline: sec?.outline?.length ? sec.outline : undefined,
        videos: sec?.videos?.length ? sec.videos : undefined,
      }
    })

    const resources = []
    const rStart = body.findIndex((l) => /^\*\*Videos and more resources/.test(l))
    if (rStart >= 0) {
      for (let k = rStart + 1; k < body.length; k++) {
        const r = body[k].match(/^- \[(.+?)\]\((https?:\/\/[^)]+)\)\s*\((\w+)\)/)
        if (r) resources.push({ title: r[1], url: r[2], type: r[3].toLowerCase() })
      }
    }
    return { id: `module-${mod.num}`, num: mod.num, title: mod.title, description, outcome, lessons, resources }
  })
  return { tagline, modules: result }
}

const md = await loadReadme()
const { tagline, modules } = parse(md)
const total = modules.reduce((n, m) => n + m.lessons.length, 0)

// Cross-check against the README's own "Curriculum at a Glance" table.
const table = [...md.matchAll(/^\|\s*(\d+)\s*\|\s*\[.+?\]\(#.+?\)\s*\|\s*(\d+)\s*\|/gm)].map((m) => [+m[1], +m[2]])
let mismatches = 0
for (const [num, count] of table) {
  const got = modules.find((m) => m.num === num)?.lessons.length
  if (got !== count) { mismatches++; console.warn(`! Module ${num}: README table says ${count}, parsed ${got}`) }
}
const urls = modules.flatMap((m) => m.lessons.map((l) => l.url))
if (new Set(urls).size !== urls.length) throw new Error('Duplicate lesson URLs found')

const data = {
  title: 'AI Engineering Course',
  tagline,
  source: { repo: `https://github.com/${REPO}`, readme: README_URL, branch: BRANCH, syncedAt: new Date().toISOString() },
  modules,
}
await mkdir(dirname(OUT), { recursive: true })
await writeFile(OUT, JSON.stringify(data, null, 2) + '\n')
const withSummary = modules.flatMap((m) => m.lessons).filter((l) => l.summary).length
console.log(`✓ ${modules.length} modules, ${total} lessons (${withSummary} with README summaries) -> data/course.json`)
console.log(mismatches ? `✗ ${mismatches} module count mismatch(es) vs README table` : '✓ Counts match README curriculum table')
