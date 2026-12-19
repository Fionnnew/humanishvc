/**
 * Each shape is an SVG path in a 100x100 box. The same path draws the answer
 * buttons (as <svg>) and the hidden mask (as Path2D on a canvas).
 */

function starPath(): string {
  const cx = 50
  const cy = 52
  const pts: string[] = []
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 40 : 17
    const a = ((-90 + i * 36) * Math.PI) / 180
    pts.push(`${(cx + r * Math.cos(a)).toFixed(2)} ${(cy + r * Math.sin(a)).toFixed(2)}`)
  }
  return `M${pts.join(' L')} Z`
}

function hexagonPath(): string {
  const pts: string[] = []
  for (let i = 0; i < 6; i++) {
    const a = ((-90 + i * 60) * Math.PI) / 180
    pts.push(`${(50 + 40 * Math.cos(a)).toFixed(2)} ${(50 + 40 * Math.sin(a)).toFixed(2)}`)
  }
  return `M${pts.join(' L')} Z`
}

export const SHAPES: Record<string, { name: string; d: string }> = {
  circle: { name: 'Circle', d: 'M15 50 a35 35 0 1 0 70 0 a35 35 0 1 0 -70 0 Z' },
  triangle: { name: 'Triangle', d: 'M50 14 L88 82 L12 82 Z' },
  square: { name: 'Square', d: 'M20 20 H80 V80 H20 Z' },
  diamond: { name: 'Diamond', d: 'M50 8 L92 50 L50 92 L8 50 Z' },
  plus: { name: 'Plus', d: 'M38 12 H62 V38 H88 V62 H62 V88 H38 V62 H12 V38 H38 Z' },
  star: { name: 'Star', d: starPath() },
  heart: { name: 'Heart', d: 'M50 86 C8 56 12 20 33 17 C43 16 48 22 50 30 C52 22 57 16 67 17 C88 20 92 56 50 86 Z' },
  arrow: { name: 'Arrow', d: 'M50 8 L88 48 H64 V90 H36 V48 H12 Z' },
  hexagon: { name: 'Hexagon', d: hexagonPath() },
}

export const SHAPE_IDS = Object.keys(SHAPES)
