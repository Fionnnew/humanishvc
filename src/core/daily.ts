import { hashString } from './rng'

/** Puzzle #1 is this date. Change it to your real launch day. */
export const LAUNCH_DATE = '2026-12-19'

const pad = (n: number) => String(n).padStart(2, '0')

/** The player's local calendar date as YYYY-MM-DD. The puzzle resets at their midnight. */
export function dateKey(d: Date = new Date()): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

function keyToUtcDay(key: string): number {
  const [y, m, d] = key.split('-').map(Number)
  return Math.round(Date.UTC(y, m - 1, d) / 86_400_000)
}

export function puzzleNumber(key: string): number {
  return Math.max(1, keyToUtcDay(key) - keyToUtcDay(LAUNCH_DATE) + 1)
}

export function previousKey(key: string): string {
  const [y, m, d] = key.split('-').map(Number)
  const prev = new Date(Date.UTC(y, m - 1, d - 1))
  return `${prev.getUTCFullYear()}-${pad(prev.getUTCMonth() + 1)}-${pad(prev.getUTCDate())}`
}

/** Seed for one round of one day's puzzle. Practice runs pass a random key. */
export function roundSeed(key: string, roundId: string): number {
  return hashString(`humanish:v1:${key}:${roundId}`)
}

export function msUntilNextPuzzle(now: Date = new Date()): number {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
  return next.getTime() - now.getTime()
}

export function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  return `${pad(h)}:${pad(m)}:${pad(s)}`
}
