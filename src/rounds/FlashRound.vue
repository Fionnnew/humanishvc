<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { mulberry32 } from '../core/rng'
import { ROUND_MAX, type RoundResult } from '../core/scoring'

const props = defineProps<{ seed: number }>()
const emit = defineEmits<{ done: [RoundResult] }>()

const MIN = 3
const MAX = 8

// One daily sequence of 8. Level N replays the first N steps. No repeats back to back.
const rng = mulberry32(props.seed)
const sequence: number[] = []
while (sequence.length < MAX) {
  const next = Math.floor(rng() * 9)
  if (next !== sequence[sequence.length - 1]) sequence.push(next)
}

const level = ref(MIN)
const lit = ref(-1)
const phase = ref<'show' | 'input' | 'between' | 'over'>('show')
const status = ref('Watch closely')
const step = ref(0)
const wrongCell = ref(-1)

let dead = false
let best = 0
const timers = new Set<number>()

function sleep(ms: number) {
  return new Promise<void>((resolve) => {
    const id = window.setTimeout(() => {
      timers.delete(id)
      resolve()
    }, ms)
    timers.add(id)
  })
}

async function play() {
  phase.value = 'show'
  step.value = 0
  wrongCell.value = -1
  status.value = `Watch closely. ${level.value} steps.`
  await sleep(700)
  for (let i = 0; i < level.value; i++) {
    if (dead) return
    lit.value = sequence[i]
    await sleep(430)
    lit.value = -1
    await sleep(190)
  }
  if (dead) return
  phase.value = 'input'
  status.value = 'Your turn'
}

async function press(cell: number) {
  if (phase.value !== 'input') return
  lit.value = cell
  window.setTimeout(() => (lit.value = -1), 140)

  if (cell !== sequence[step.value]) {
    phase.value = 'over'
    wrongCell.value = cell
    status.value = `Missed step ${step.value + 1}`
    await sleep(1100)
    return finish()
  }
  step.value++
  if (step.value < level.value) return

  best = level.value
  if (level.value >= MAX) {
    phase.value = 'over'
    status.value = 'Perfect memory'
    await sleep(900)
    return finish()
  }
  phase.value = 'between'
  status.value = 'Got it. One more step.'
  await sleep(700)
  if (dead) return
  level.value++
  play()
}

function finish() {
  if (dead) return
  const score = Math.round(ROUND_MAX * (best / MAX) * 10) / 10
  emit('done', { score })
}

onMounted(play)
onBeforeUnmount(() => {
  dead = true
  timers.forEach(clearTimeout)
})
</script>

<template>
  <div class="round">
    <p class="round-status" aria-live="polite">{{ status }}</p>
    <div class="stage stage-square flash-grid" role="group" aria-label="Nine tiles. Repeat the order they light up.">
      <button
        v-for="n in 9"
        :key="n"
        type="button"
        class="tile"
        :class="{ lit: lit === n - 1, miss: wrongCell === n - 1 }"
        :aria-label="`Tile ${n}`"
        :disabled="phase !== 'input'"
        @click="press(n - 1)"
      />
    </div>
    <p class="round-hint">Level {{ level }} of {{ MAX }}. The sequence is the same for everyone today.</p>
  </div>
</template>
