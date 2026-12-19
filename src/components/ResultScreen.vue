<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { formatCountdown, msUntilNextPuzzle } from '../core/daily'
import { shareText, TIERS } from '../core/scoring'
import type { SavedResult } from '../core/storage'
import { ROUNDS } from '../rounds'

const props = defineProps<{
  saved: SavedResult
  /** Null for a practice run. */
  puzzle: number | null
  streak: number
  best: number
  canPlayDaily: boolean
}>()
const emit = defineEmits<{ practice: []; daily: []; back: [] }>()

const tier = computed(() => TIERS[props.saved.tierId] ?? TIERS.probably)
const countdown = ref(formatCountdown(msUntilNextPuzzle()))
const copied = ref(false)

const ticker = window.setInterval(() => {
  countdown.value = formatCountdown(msUntilNextPuzzle())
}, 1000)
onBeforeUnmount(() => clearInterval(ticker))

const squares = computed(() => Array.from(props.saved.squares))

async function share() {
  const text = shareText({
    puzzle: props.puzzle,
    total: props.saved.total,
    tier: tier.value,
    squares: props.saved.squares,
    url: location.origin + location.pathname,
  })
  try {
    if (navigator.share) {
      await navigator.share({ text })
      return
    }
  } catch (e) {
    if ((e as DOMException).name === 'AbortError') return
  }
  try {
    await navigator.clipboard.writeText(text)
    copied.value = true
    window.setTimeout(() => (copied.value = false), 2000)
  } catch {
    window.prompt('Copy your result', text)
  }
}
</script>

<template>
  <section class="result">
    <div class="sheet">
      <div class="sheet-head">
        <h2 class="sheet-title">{{ puzzle === null ? 'Practice run' : `Test ${puzzle}` }}</h2>
        <div class="stamp" :class="`stamp-${tier.id}`">
          <span>{{ tier.stamp }}</span>
        </div>
      </div>

      <ul class="ledger">
        <li v-for="(r, i) in ROUNDS" :key="r.id">
          <span class="ledger-name">{{ r.title }}</span>
          <span class="ledger-square" aria-hidden="true">{{ squares[i] }}</span>
          <span class="ledger-score">{{ (saved.rounds[i] ?? 0).toFixed(1) }}</span>
        </li>
        <li class="ledger-total">
          <span class="ledger-name">Total</span>
          <span class="ledger-score">{{ saved.total }}<small>/100</small></span>
        </li>
      </ul>

      <p class="verdict">{{ tier.line }}</p>
    </div>

    <dl v-if="puzzle !== null" class="facts">
      <div>
        <dt>Streak</dt>
        <dd>{{ streak }} {{ streak === 1 ? 'day' : 'days' }}</dd>
      </div>
      <div>
        <dt>Best score</dt>
        <dd>{{ best }}</dd>
      </div>
    </dl>
    <p v-else class="fineprint">Practice runs use a random test and don't count toward your streak.</p>

    <div class="actions">
      <button type="button" class="btn btn-primary" @click="share">
        {{ copied ? 'Copied to clipboard' : 'Share result' }}
      </button>
      <button v-if="canPlayDaily" type="button" class="btn btn-ghost" @click="emit('daily')">
        Take today's test
      </button>
      <button v-else type="button" class="btn btn-ghost" @click="emit('practice')">Play a practice run</button>
      <button v-if="puzzle === null && !canPlayDaily" type="button" class="btn btn-quiet" @click="emit('back')">
        Back to today's result
      </button>
    </div>

    <p v-if="puzzle !== null" class="fineprint">Next test in {{ countdown }}</p>
  </section>
</template>
