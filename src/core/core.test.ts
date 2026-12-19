import { describe, expect, it } from 'vitest'
import { hashString, mulberry32, shuffle } from './rng'
import { LAUNCH_DATE, dateKey, formatCountdown, previousKey, puzzleNumber, roundSeed } from './daily'
import { shareText, squareFor, tierFor, totalScore } from './scoring'
import { bestScore, currentStreak, loadStore, saveResult, type KV, type SavedResult } from './storage'

function fakeKV(): KV & { data: Map<string, string> } {
  const data = new Map<string, string>()
  return { data, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v) }
}

const result = (total: number): SavedResult => ({ total, rounds: [0, 0, 0, 0], squares: '🟥🟥🟥🟥', tierId: 'beep' })

describe('seeded randomness', () => {
  it('gives the same sequence for the same seed', () => {
    const a = mulberry32(123)
    const b = mulberry32(123)
    expect([a(), a(), a()]).toEqual([b(), b(), b()])
  })
  it('gives different sequences for different seeds', () => {
    expect(mulberry32(1)()).not.toBe(mulberry32(2)())
  })
  it('hashes strings stably', () => {
    expect(hashString('humanish')).toBe(hashString('humanish'))
    expect(hashString('a')).not.toBe(hashString('b'))
  })
  it('shuffles without losing items or mutating input', () => {
    const input = [1, 2, 3, 4, 5, 6]
    const out = shuffle(mulberry32(9), input)
    expect(out.slice().sort()).toEqual(input)
    expect(input).toEqual([1, 2, 3, 4, 5, 6])
  })
})

describe('daily puzzle', () => {
  it('numbers puzzles from launch day', () => {
    expect(puzzleNumber(LAUNCH_DATE)).toBe(1)
    expect(puzzleNumber('2026-12-20')).toBe(2)
    expect(puzzleNumber('2027-01-01')).toBe(14)
  })
  it('never goes below 1', () => {
    expect(puzzleNumber('2020-01-01')).toBe(1)
  })
  it('finds the previous day across month and year ends', () => {
    expect(previousKey('2027-01-01')).toBe('2026-12-31')
    expect(previousKey('2026-03-01')).toBe('2026-02-28')
  })
  it('formats local dates', () => {
    expect(dateKey(new Date(2026, 11, 9))).toBe('2026-12-09')
  })
  it('gives each round and day its own seed', () => {
    expect(roundSeed('2026-12-19', 'shape')).toBe(roundSeed('2026-12-19', 'shape'))
    expect(roundSeed('2026-12-19', 'shape')).not.toBe(roundSeed('2026-12-19', 'beat'))
    expect(roundSeed('2026-12-19', 'shape')).not.toBe(roundSeed('2026-12-20', 'shape'))
  })
  it('formats the countdown', () => {
    expect(formatCountdown(3_661_000)).toBe('01:01:01')
    expect(formatCountdown(-5)).toBe('00:00:00')
  })
})

describe('scoring', () => {
  it('picks tiers at the boundaries', () => {
    expect(tierFor(100).id).toBe('certified')
    expect(tierFor(90).id).toBe('certified')
    expect(tierFor(89).id).toBe('human')
    expect(tierFor(70).id).toBe('human')
    expect(tierFor(69).id).toBe('probably')
    expect(tierFor(45).id).toBe('probably')
    expect(tierFor(44).id).toBe('slow')
    expect(tierFor(20).id).toBe('slow')
    expect(tierFor(19).id).toBe('beep')
  })
  it('lets the too-perfect flag override the score', () => {
    expect(tierFor(100, true).id).toBe('perfect')
  })
  it('colours squares by share of the round maximum', () => {
    expect(squareFor(25)).toBe('🟩')
    expect(squareFor(20)).toBe('🟩')
    expect(squareFor(19.9)).toBe('🟨')
    expect(squareFor(11.25)).toBe('🟨')
    expect(squareFor(11)).toBe('🟥')
  })
  it('totals and rounds', () => {
    expect(totalScore([20.4, 10.2, 5.1, 0.6])).toBe(36)
  })
  it('builds a share message', () => {
    const text = shareText({ puzzle: 3, total: 87, tier: tierFor(87), squares: '🟩🟨🟩🟩', url: 'https://x.test/' })
    expect(text).toBe('Humanish #3: 87/100, human\n🟩🟨🟩🟩\nhttps://x.test/')
    expect(shareText({ puzzle: null, total: 5, tier: tierFor(5), squares: '🟥', url: 'u' })).toContain('practice')
  })
})

describe('storage and streaks', () => {
  it('round-trips results', () => {
    const kv = fakeKV()
    saveResult('2026-12-19', result(70), kv)
    expect(loadStore(kv).results['2026-12-19'].total).toBe(70)
  })
  it('survives corrupt data', () => {
    const kv = fakeKV()
    kv.setItem('humanish:v1', '{nope')
    expect(loadStore(kv)).toEqual({ results: {} })
  })
  it('counts consecutive days', () => {
    const r = { '2026-12-17': result(1), '2026-12-18': result(1), '2026-12-19': result(1) }
    expect(currentStreak(r, '2026-12-19')).toBe(3)
  })
  it('keeps the streak alive until the end of the next day', () => {
    const r = { '2026-12-17': result(1), '2026-12-18': result(1) }
    expect(currentStreak(r, '2026-12-19')).toBe(2)
    expect(currentStreak(r, '2026-12-20')).toBe(0)
  })
  it('breaks the streak on a gap', () => {
    const r = { '2026-12-15': result(1), '2026-12-19': result(1) }
    expect(currentStreak(r, '2026-12-19')).toBe(1)
  })
  it('finds the best score', () => {
    expect(bestScore({ a: result(40), b: result(88), c: result(61) })).toBe(88)
    expect(bestScore({})).toBe(0)
  })
})
