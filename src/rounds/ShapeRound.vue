<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { mulberry32, shuffle } from '../core/rng'
import { ROUND_MAX, type RoundResult } from '../core/scoring'
import { SHAPES, SHAPE_IDS } from './shapes'

const props = defineProps<{ seed: number }>()
const emit = defineEmits<{ done: [RoundResult] }>()

const SIZE = 300 // logical canvas size in px
const DOTS = 900
const SPEED = 0.11 // px per ms
const NOISE = [0.1, 0.25, 0.4] // share of dots that move at random; rises each trial
const TRIALS = NOISE.length

// Daily choices: which shapes, and which wrong answers sit beside each one.
const rng = mulberry32(props.seed)
const answers = shuffle(rng, SHAPE_IDS).slice(0, TRIALS)
const optionSets = answers.map((answer) => {
  const wrong = shuffle(rng, SHAPE_IDS.filter((id) => id !== answer)).slice(0, 3)
  return shuffle(rng, [answer, ...wrong])
})

const trial = ref(0)
const phase = ref<'ask' | 'feedback' | 'done'>('ask')
const picked = ref<string | null>(null)
const options = computed(() => optionSets[Math.min(trial.value, TRIALS - 1)])
const answer = computed(() => answers[Math.min(trial.value, TRIALS - 1)])

const canvas = ref<HTMLCanvasElement | null>(null)
let ctx: CanvasRenderingContext2D | null = null
let raf = 0
let last = 0
let trialStart = 0
let feedbackTimer = 0
let revealPath: Path2D | null = null

// Dot field
const xs = new Float32Array(DOTS)
const ys = new Float32Array(DOTS)
const life = new Float32Array(DOTS) // ms remaining
const angle = new Float32Array(DOTS) // heading for noise dots
const isNoise = new Uint8Array(DOTS)
let mask: Uint8Array = new Uint8Array(SIZE * SIZE)

const points: number[] = []

function buildMask(shapeId: string): Uint8Array {
  const off = document.createElement('canvas')
  off.width = off.height = SIZE
  const c = off.getContext('2d', { willReadFrequently: true })!
  c.scale(SIZE / 100, SIZE / 100)
  c.fillStyle = '#000'
  c.fill(new Path2D(SHAPES[shapeId].d))
  const data = c.getImageData(0, 0, SIZE, SIZE).data
  const m = new Uint8Array(SIZE * SIZE)
  for (let i = 0; i < m.length; i++) m[i] = data[i * 4 + 3] > 128 ? 1 : 0
  return m
}

const wrap = (v: number) => {
  v %= SIZE
  return v < 0 ? v + SIZE : v
}

function insideAt(x: number, y: number): boolean {
  const px = Math.min(SIZE - 1, x | 0)
  const py = Math.min(SIZE - 1, y | 0)
  return mask[py * SIZE + px] === 1
}

/**
 * Dots inside the shape drift down, dots outside drift up. A dot that would cross
 * the edge instead loops within its own region (down-movers return to the top of
 * their column inside the shape; up-movers hop over the shape). That keeps dot
 * density even everywhere, so no single frame shows the outline, only the motion does.
 */
function moveSignalDot(i: number, step: number) {
  const x = xs[i]
  const y = ys[i]
  const inside = insideAt(x, y)
  const ny = wrap(y + (inside ? step : -step))
  if (insideAt(x, ny) === inside) {
    ys[i] = ny
    return
  }
  let yy = inside ? y : ny
  if (inside) {
    // Leaving through the bottom: go back to the top of this stretch of the shape.
    for (let g = 0; g < SIZE && insideAt(x, wrap(yy - 1)); g++) yy = wrap(yy - 1)
  } else {
    // Entering from below: hop over the shape and carry on from its top edge.
    for (let g = 0; g < SIZE && insideAt(x, yy); g++) yy = wrap(yy - 1)
  }
  ys[i] = yy
}

function spawn(i: number, noiseShare: number) {
  xs[i] = Math.random() * SIZE
  ys[i] = Math.random() * SIZE
  life[i] = 350 + Math.random() * 600
  angle[i] = Math.random() * Math.PI * 2
  isNoise[i] = Math.random() < noiseShare ? 1 : 0
}

function startTrial() {
  mask = buildMask(answer.value)
  revealPath = null
  picked.value = null
  phase.value = 'ask'
  for (let i = 0; i < DOTS; i++) {
    spawn(i, NOISE[trial.value])
    life[i] = Math.random() * 900 // stagger so dots don't all respawn together
  }
  trialStart = performance.now()
}

function frame(now: number) {
  raf = requestAnimationFrame(frame)
  if (!ctx) return
  const dt = Math.min(now - last, 50)
  last = now
  const step = SPEED * dt

  ctx.fillStyle = '#0d1138'
  ctx.fillRect(0, 0, SIZE, SIZE)
  ctx.fillStyle = '#ffffff'

  for (let i = 0; i < DOTS; i++) {
    if (isNoise[i]) {
      xs[i] = wrap(xs[i] + Math.cos(angle[i]) * step)
      ys[i] = wrap(ys[i] + Math.sin(angle[i]) * step)
    } else {
      moveSignalDot(i, step)
    }
    life[i] -= dt
    if (life[i] <= 0) spawn(i, NOISE[Math.min(trial.value, TRIALS - 1)])
    ctx.fillRect(xs[i], ys[i], 2.2, 2.2)
  }

  if (revealPath) {
    ctx.save()
    ctx.scale(SIZE / 100, SIZE / 100)
    ctx.fillStyle = 'rgba(255, 210, 63, 0.28)'
    ctx.fill(revealPath)
    ctx.restore()
  }
}

function choose(id: string) {
  if (phase.value !== 'ask') return
  const elapsed = performance.now() - trialStart
  const correct = id === answer.value
  // Right answer is worth 65%; the other 35% fades out between 1.5s and 10.5s.
  const speed = Math.min(1, Math.max(0, 1 - (elapsed - 1500) / 9000))
  points.push(correct ? (ROUND_MAX / TRIALS) * (0.65 + 0.35 * speed) : 0)

  picked.value = id
  phase.value = 'feedback'
  revealPath = new Path2D(SHAPES[answer.value].d)

  feedbackTimer = window.setTimeout(() => {
    if (trial.value + 1 >= TRIALS) {
      phase.value = 'done'
      const score = Math.round(points.reduce((a, b) => a + b, 0) * 10) / 10
      emit('done', { score })
    } else {
      trial.value++
      startTrial()
    }
  }, 900)
}

onMounted(() => {
  const el = canvas.value!
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  el.width = el.height = SIZE * dpr
  ctx = el.getContext('2d')!
  ctx.scale(dpr, dpr)
  startTrial()
  last = performance.now()
  raf = requestAnimationFrame(frame)
})

onBeforeUnmount(() => {
  cancelAnimationFrame(raf)
  clearTimeout(feedbackTimer)
})
</script>

<template>
  <div class="round">
    <p class="round-status" aria-live="polite">
      Shape {{ Math.min(trial + 1, TRIALS) }} of {{ TRIALS }}. Which one is hiding in the dots?
    </p>
    <canvas
      ref="canvas"
      class="stage stage-square"
      role="img"
      aria-label="A field of moving dots. A shape is hidden in the motion."
    />
    <div class="choices choices-shapes">
      <button
        v-for="id in options"
        :key="id"
        type="button"
        class="choice"
        :class="{
          right: phase === 'feedback' && id === answer,
          wrong: phase === 'feedback' && id === picked && id !== answer,
        }"
        :aria-label="SHAPES[id].name"
        :disabled="phase !== 'ask'"
        @click="choose(id)"
      >
        <svg viewBox="0 0 100 100" aria-hidden="true"><path :d="SHAPES[id].d" fill="currentColor" /></svg>
      </button>
    </div>
  </div>
</template>
