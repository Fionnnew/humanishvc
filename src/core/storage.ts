import { previousKey } from './daily'

const STORE_KEY = 'humanish:v1'

export interface SavedResult {
  total: number
  rounds: number[]
  squares: string
  tierId: string
}

export interface Store {
  results: Record<string, SavedResult>
}

/** The tiny slice of localStorage we use, so tests can pass a fake. */
export interface KV {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

function memoryKV(): KV {
  const m = new Map<string, string>()
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v) }
}

let fallback: KV | null = null

/** localStorage can throw (private mode, blocked cookies), so fall back to memory. */
export function defaultKV(): KV {
  try {
    const ls = globalThis.localStorage
    if (ls) {
      ls.setItem('humanish:probe', '1')
      ls.removeItem('humanish:probe')
      return ls
    }
  } catch {
    /* fall through */
  }
  return (fallback ??= memoryKV())
}

export function loadStore(kv: KV = defaultKV()): Store {
  try {
    const raw = kv.getItem(STORE_KEY)
    if (!raw) return { results: {} }
    const parsed = JSON.parse(raw)
    if (parsed && typeof parsed === 'object' && parsed.results) return parsed as Store
  } catch {
    /* corrupt data: start fresh */
  }
  return { results: {} }
}

export function saveResult(key: string, result: SavedResult, kv: KV = defaultKV()): Store {
  const store = loadStore(kv)
  store.results[key] = result
  try {
    kv.setItem(STORE_KEY, JSON.stringify(store))
  } catch {
    /* storage full or blocked: the result still shows this session */
  }
  return store
}

/** Consecutive days played. Stays alive until the end of the day after your last game. */
export function currentStreak(results: Record<string, SavedResult>, todayKey: string): number {
  let key = results[todayKey] ? todayKey : previousKey(todayKey)
  let n = 0
  while (results[key]) {
    n++
    key = previousKey(key)
  }
  return n
}

export function bestScore(results: Record<string, SavedResult>): number {
  return Object.values(results).reduce((best, r) => Math.max(best, r.total), 0)
}
