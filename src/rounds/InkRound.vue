<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { mulberry32 } from '../core/rng'
import { ROUND_MAX, type RoundResult } from '../core/scoring'

const props = defineProps<{ seed: number }>()
const emit = defineEmits<{ done: [RoundResult] }>()

const DURATION = 20_000
const TARGET = 16 // net correct answers that earn full marks

const COLOURS = [
  { id: 'red', word: 'RED', hex: '#ff5a3c', key: 'r' },
  { id: 'blue', word: 'BLUE', hex: '#4d8dff', key: 'b' },
  { id: 'green', word: 'GREEN', hex: '#22c58b', key: 'g' },
  { id: 'yellow', word: 'YELLOW', hex: '#ffd23f', key: 'y' },
] as const

// Daily sequence. Four in five words are printed in a colour that doesn't match.
const rng = mulberry32(props.seed)
const items = Array.from({ length: 80 }, () => {
  const word = Math.floor(rng() * 4)
  const clash = rng() < 0.8
  let ink = word
  if (clash) ink = (word + 1 + Math.floor(rng() * 3)) % 4
  return { word, ink }
})

const started = ref(false)
const index = ref(0)
const correct = ref(0)
const wrong = ref(0)
const remaining = ref(DURATION)
const flash = ref<'' | 'ok' | 'bad'>('')
const item = computed(() => items[index.value % items.length])

let raf = 0
let t0 = 0
let startTimer = 0
let flashTimer = 0
let finished = false

function tick(now: number) {
  remaining.value = Math.max(0, DURATION - (now - t0))
  if (remaining.value <= 0) return finish()
  raf = requestAnimationFrame(tick)
}

function answer(colour: number) {
  if (!started.value || finished) return
  const ok = colour === item.value.ink
  if (ok) correct.value++
  else wrong.value++
  flash.value = ok ? 'ok' : 'bad'
  clearTimeout(flashTimer)
  flashTimer = window.setTimeout(() => (flash.value = ''), 140)
  index.value++
}

function finish() {
  if (finished) return
  finished = true
  cancelAnimationFrame(raf)
  const net = Math.max(0, correct.value - 2 * wrong.value)
  const score = Math.round(ROUND_MAX * Math.min(1, net / TARGET) * 10) / 10
  emit('done', { score })
}

function onKey(e: KeyboardEvent) {
  const i = COLOURS.findIndex((c) => c.key === e.key.toLowerCase())
  if (i >= 0 && !e.repeat) answer(i)
}

onMounted(() => {
  window.addEventListener('keydown', onKey)
  startTimer = window.setTimeout(() => {
    started.value = true
    t0 = performance.now()
    raf = requestAnimationFrame(tick)
  }, 900)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey)
  cancelAnimationFrame(raf)
  clearTimeout(startTimer)
  clearTimeout(flashTimer)
})
</script>

<template>
  <div class="round">
    <p class="round-status" aria-live="polite">
      {{ started ? `${correct} right, ${wrong} wrong` : 'Get ready' }}
    </p>
    <div class="stage stage-wide ink-stage" :class="flash">
      <p
        v-if="started"
        class="ink-word"
        :style="{ color: COLOURS[item.ink].hex }"
        :aria-label="`The word ${COLOURS[item.word].word}, printed in ${COLOURS[item.ink].id}`"
      >
        {{ COLOURS[item.word].word }}
      </p>
      <div class="timebar" aria-hidden="true">
        <span :style="{ width: (remaining / DURATION) * 100 + '%' }" />
      </div>
    </div>
    <div class="choices choices-ink">
      <button
        v-for="(c, i) in COLOURS"
        :key="c.id"
        type="button"
        class="choice choice-ink"
        :style="{ '--swatch': c.hex }"
        :aria-label="c.id"
        :disabled="!started"
        @click="answer(i)"
      >
        <span class="swatch" />
        <span class="keyhint" aria-hidden="true">{{ c.key }}</span>
      </button>
    </div>
    <p class="round-hint">Pick the colour of the ink, not the word. Keys R, B, G and Y work too.</p>
  </div>
</template>
