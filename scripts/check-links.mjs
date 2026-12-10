#!/usr/bin/env node
/**
 * Verifies that every lesson URL in data/course.json responds (HEAD, falling back to GET).
 * Run from a machine with normal internet access:  npm run check-links
 */
import { readFile } from 'node:fs/promises'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const file = resolve(dirname(fileURLToPath(import.meta.url)), '../data/course.json')
const course = JSON.parse(await readFile(file, 'utf8'))
const lessons = course.modules.flatMap((m) => m.lessons.map((l) => ({ ...l, mod: m.num })))
const UA = 'AIEngineeringCourseReader/1.0 (link check)'
const bad = []
let done = 0

async function check(l) {
  for (const method of ['HEAD', 'GET']) {
    try {
      const res = await fetch(l.url, { method, redirect: 'follow', headers: { 'user-agent': UA }, signal: AbortSignal.timeout(20000) })
      if (res.ok) return null
      if (method === 'GET') return `HTTP ${res.status}`
    } catch (e) {
      if (method === 'GET') return e.message
    }
  }
}

const queue = [...lessons]
await Promise.all(Array.from({ length: 8 }, async () => {
  while (queue.length) {
    const l = queue.shift()
    const err = await check(l)
    if (err) bad.push(`  ✗ ${l.number} ${l.title}\n      ${l.url}  (${err})`)
    if (++done % 50 === 0) console.log(`  checked ${done}/${lessons.length}…`)
  }
}))

console.log(bad.length ? `\n${bad.length} of ${lessons.length} links failed:\n${bad.join('\n')}` : `\n✓ All ${lessons.length} lesson links are reachable`)
process.exit(bad.length ? 1 : 0)
