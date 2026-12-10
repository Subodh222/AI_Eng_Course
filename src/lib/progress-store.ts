'use client'

import { useMemo, useSyncExternalStore } from 'react'

/**
 * Tiny localStorage-backed store (no state library needed).
 * Server snapshot is always empty, so SSR markup never depends on browser state.
 */
const K_DONE = 'aiec:completed:v1'
const K_LAST = 'aiec:last:v1'

interface State { completed: string[]; last: string | null }
const EMPTY: State = { completed: [], last: null }

let state: State = EMPTY
let loaded = false
const listeners = new Set<() => void>()

function load() {
  if (loaded || typeof window === 'undefined') return
  loaded = true
  try {
    const done = JSON.parse(localStorage.getItem(K_DONE) ?? '[]')
    state = {
      completed: Array.isArray(done) ? done.filter((x): x is string => typeof x === 'string') : [],
      last: localStorage.getItem(K_LAST),
    }
  } catch { /* storage unavailable (private mode etc.) — stay in-memory */ }
}

function commit(next: State) {
  state = next
  try {
    localStorage.setItem(K_DONE, JSON.stringify(next.completed))
    if (next.last) localStorage.setItem(K_LAST, next.last)
    else localStorage.removeItem(K_LAST)
  } catch { /* ignore quota / privacy errors */ }
  listeners.forEach((l) => l())
}

function subscribe(cb: () => void) {
  load()
  listeners.add(cb)
  const onStorage = (e: StorageEvent) => {
    if (e.key === K_DONE || e.key === K_LAST || e.key === null) {
      loaded = false
      state = EMPTY
      load()
      listeners.forEach((l) => l())
    }
  }
  window.addEventListener('storage', onStorage)
  return () => { listeners.delete(cb); window.removeEventListener('storage', onStorage) }
}

const getSnapshot = () => { load(); return state }
const getServerSnapshot = () => EMPTY

export function toggleCompleted(id: string) {
  load()
  const has = state.completed.includes(id)
  commit({ ...state, completed: has ? state.completed.filter((x) => x !== id) : [...state.completed, id] })
}

export function setLastVisited(id: string) {
  load()
  if (state.last !== id) commit({ ...state, last: id })
}

export function useProgress() {
  const s = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
  const completed = useMemo(() => new Set(s.completed), [s])
  return { completed, last: s.last }
}

/** Number of completed lessons among a known list of valid ids (ignores ids removed by a re-sync). */
export function useCompletedCount(ids: string[]) {
  const { completed } = useProgress()
  return useMemo(() => ids.reduce((n, id) => n + (completed.has(id) ? 1 : 0), 0), [ids, completed])
}
