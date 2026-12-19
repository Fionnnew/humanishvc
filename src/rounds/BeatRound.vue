<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { mulberry32, randInt } from '../core/rng'
import { ROUND_MAX, type RoundResult } from '../core/scoring'

const props = defineProps<{ seed: number }>()
const emit = defineEmits<{ done: [RoundResult] }>()

const SIZE = 300
const TRIALS = 5
const TARGET_R = 44
const START_R = 140
const GRACE = 350 // ms after the beat before a trial counts as missed
const PER_TRIAL = ROUND_MAX / TRIALS

const rng = mulberry32(props.seed)
const durations = Array.from({ length: TRIALS }, () => randInt(rng, 900, 1500))

const trial = ref(0)
const phase = ref<'ready' | 'run' | 'result' | 'done'>('ready')
const message = ref('Get ready')

const canvas = ref<HTMLCanvasElement | null>(null)
let ctx: CanvasRenderingContext2D | null = null
let raf = 0
let runStart = -1
let frozenAt: number | null = null
let timer = 0
const errors: number[] = [] // signed ms, negative = early
const points: number[] = []

function radiusAt(t: number, d: number): number {
  const r = TARGET_R + (START_R - TARGET_R) * (1 - t / d)
  return Math.max(3, r)
}

function draw(t: number | null) {
  if (!ctx) return
  ctx.fillStyle = '#0d1138'
  ctx.fillRect(0, 0, SIZE, SIZE)
  const c = SIZE / 2
  ctx.lineWidth = 3
  ctx.strokeStyle = '#ffffff'
  ctx.beginPath()
  ctx.arc(c, c, TARGET_R, 0, Math.PI * 2)
  ctx.stroke()
  if (t !== null) {
    ctx.lineWidth = 6
    ctx.strokeStyle = '#ffd23f'
    ctx.beginPath()
    ctx.arc(c, c, radiusAt(t, durations[trial.value]), 0, Math.PI * 2)
    ctx.stroke()
  }
}

function loop(now: number) {
  if (phase.value !== 'run') return
  if (runStart < 0) runStart = now
  const t = frozenAt ?? now - runStart
  draw(t)
  if (frozenAt === null && t > durations[trial.value] + GRACE) {
    finishTrial(null)
    return
  }
  raf = requestAnimationFrame(loop)
}

function begin() {
  phase.value = 'ready'
  message.value = `Ring ${trial.value + 1} of ${TRIALS}`
  frozenAt = null
  draw(null)
  timer = window.setTimeout(() => {
    phase.value = 'run'
    runStart = -1
    raf = requestAnimationFrame(loop)
  }, 700 + Math.random() * 600)
}

function finishTrial(err: number | null) {
  cancelAnimationFrame(raf)
  phase.value = 'result'
  if (err === null) {
    errors.push(GRACE)
    points.push(0)
    message.value = 'Missed it'
  } else {
    const abs = Math.abs(err)
    errors.push(err)
    points.push(PER_TRIAL * Math.exp(-((abs / 110) ** 2)))
    const ms = Math.round(abs)
    message.value = ms < 5 ? 'Spot on' : `${ms} ms ${err < 0 ? 'early' : 'late'}`
  }
  timer = window.setTimeout(() => {
    if (trial.value + 1 >= TRIALS) {
      phase.value = 'done'
      const hits = errors.filter((e) => Math.abs(e) < GRACE)
      const meanAbs = hits.reduce((a, e) => a + Math.abs(e), 0) / Math.max(1, hits.length)
      const score = Math.round(points.reduce((a, b) => a + b, 0) * 10) / 10
      emit('done', { score, tooPerfect: hits.length === TRIALS && meanAbs < 6 })
    } else {
      trial.value++
      begin()
    }
  }, 900)
}

function tap(timeStamp: number) {
  if (phase.value !== 'run' || runStart < 0) return
  const t = timeStamp - runStart
  frozenAt = t
  draw(t)
  finishTrial(Math.max(-GRACE, Math.min(GRACE, t - durations[trial.value])))
}

function onKey(e: KeyboardEvent) {
  if (e.code === 'Space' && !e.repeat) {
    e.preventDefault()
    tap(e.timeStamp)
  }
}

onMounted(() => {
  const el = canvas.value!
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  el.width = el.height = SIZE * dpr
  ctx = el.getContext('2d')!
  ctx.scale(dpr, dpr)
  window.addEventListener('keydown', onKey)
  begin()
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey)
  cancelAnimationFrame(raf)
  clearTimeout(timer)
})
</script>

<template>
  <div class="round">
    <p class="round-status" aria-live="polite">{{ message }}</p>
    <canvas
      ref="canvas"
      class="stage stage-square stage-tap"
      role="button"
      tabindex="0"
      aria-label="Tap when the moving ring meets the white ring. Space bar also works."
      @pointerdown.prevent="tap($event.timeStamp)"
    />
    <p class="round-hint">Tap the circle, or press space, the moment the rings match.</p>
  </div>
</template>
