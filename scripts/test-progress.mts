/** Logic tests for the localStorage progress store (run: npx tsx scripts/test-progress.mts). */
import assert from 'node:assert/strict'

// Minimal browser stubs.
const data = new Map<string, string>()
const handlers: Record<string, ((e: unknown) => void)[]> = {}
;(globalThis as any).window = {
  addEventListener: (t: string, h: any) => (handlers[t] ??= []).push(h),
  removeEventListener: (t: string, h: any) => (handlers[t] = (handlers[t] ?? []).filter((x) => x !== h)),
}
;(globalThis as any).localStorage = { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v), removeItem: (k: string) => void data.delete(k) }

// Corrupt data must not crash the store.
data.set('aiec:completed:v1', '{not json')
const store = await import('../src/lib/progress-store')
// The persisted localStorage value is the contract, so assertions read it directly.
const snap = () => JSON.parse(data.get('aiec:completed:v1') ?? '[]') as string[]
let n = 0
const t = (name: string, fn: () => void) => { fn(); n++; console.log('  ✓', name) }

t('survives corrupt stored JSON and recovers on first write', () => { store.toggleCompleted('a'); assert.deepEqual(snap(), ['a']) })
t('toggle adds and removes', () => { store.toggleCompleted('b'); assert.deepEqual(snap(), ['a', 'b']); store.toggleCompleted('a'); assert.deepEqual(snap(), ['b']) })
t('remembers last visited lesson', () => { store.setLastVisited('b'); assert.equal(data.get('aiec:last:v1'), 'b') })
t('setLastVisited is a no-op when unchanged (no write churn)', () => {
  let writes = 0; const orig = (globalThis as any).localStorage.setItem
  ;(globalThis as any).localStorage.setItem = (k: string, v: string) => { writes++; orig(k, v) }
  store.setLastVisited('b'); assert.equal(writes, 0); ;(globalThis as any).localStorage.setItem = orig
})
console.log(`\n${n} checks passed`)
