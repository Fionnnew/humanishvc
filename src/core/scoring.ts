export const ROUND_MAX = 25

export interface RoundResult {
  /** 0 to ROUND_MAX */
  score: number
  /** Playful anti-bot tell: timing so exact that no human could produce it. */
  tooPerfect?: boolean
}

export interface Tier {
  id: string
  stamp: string
  line: string
}

export const TIERS: Record<string, Tier> = {
  perfect: { id: 'perfect', stamp: 'TOO PERFECT', line: 'Nobody taps that precisely. Nice try, robot.' },
  certified: { id: 'certified', stamp: 'CERTIFIED HUMAN', line: 'Reflexes, eyes and memory all check out.' },
  human: { id: 'human', stamp: 'HUMAN', line: 'Nothing here suggests otherwise.' },
  probably: { id: 'probably', stamp: 'PROBABLY HUMAN', line: 'Mostly convincing. A few wobbles.' },
  slow: { id: 'slow', stamp: 'SUSPICIOUSLY SLOW', line: 'Were you waiting on a screenshot?' },
  beep: { id: 'beep', stamp: 'BEEP BOOP', line: 'Try again with the lights on.' },
}

export function tierFor(total: number, tooPerfect = false): Tier {
  if (tooPerfect) return TIERS.perfect
  if (total >= 90) return TIERS.certified
  if (total >= 70) return TIERS.human
  if (total >= 45) return TIERS.probably
  if (total >= 20) return TIERS.slow
  return TIERS.beep
}

export function squareFor(score: number): string {
  const ratio = score / ROUND_MAX
  if (ratio >= 0.8) return '🟩'
  if (ratio >= 0.45) return '🟨'
  return '🟥'
}

export function totalScore(scores: number[]): number {
  return Math.round(scores.reduce((a, b) => a + b, 0))
}

export function shareText(opts: {
  puzzle: number | null
  total: number
  tier: Tier
  squares: string
  url: string
}): string {
  const head = opts.puzzle === null ? 'Humanish practice' : `Humanish #${opts.puzzle}`
  return `${head}: ${opts.total}/100, ${opts.tier.stamp.toLowerCase()}\n${opts.squares}\n${opts.url}`
}
