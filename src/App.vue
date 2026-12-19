<script setup lang="ts">
import { computed, ref } from 'vue'
import { ROUNDS } from './rounds'
import { dateKey, puzzleNumber, roundSeed } from './core/daily'
import { squareFor, tierFor, totalScore, type RoundResult } from './core/scoring'
import { bestScore, currentStreak, loadStore, saveResult, type SavedResult } from './core/storage'
import ResultScreen from './components/ResultScreen.vue'

type Screen = 'home' | 'intro' | 'play' | 'result'

const todayKey = dateKey()
const puzzleNo = puzzleNumber(todayKey)

const store = ref(loadStore())
const screen = ref<Screen>(store.value.results[todayKey] ? 'result' : 'home')
const practice = ref(false)
const seedKey = ref(todayKey)
const roundIndex = ref(0)
const collected = ref<RoundResult[]>([])
const shown = ref<SavedResult | null>(store.value.results[todayKey] ?? null)

const streak = computed(() => currentStreak(store.value.results, todayKey))
const best = computed(() => bestScore(store.value.results))
const playedToday = computed(() => !!store.value.results[todayKey])
const round = computed(() => ROUNDS[roundIndex.value])
const seed = computed(() => roundSeed(seedKey.value, round.value.id))

function begin(isPractice: boolean) {
  practice.value = isPractice
  seedKey.value = isPractice ? `practice-${Math.random().toString(36).slice(2)}` : todayKey
  roundIndex.value = 0
  collected.value = []
  screen.value = 'intro'
}

function onDone(r: RoundResult) {
  collected.value.push(r)
  if (roundIndex.value + 1 < ROUNDS.length) {
    roundIndex.value++
    screen.value = 'intro'
    return
  }
  const rounds = collected.value.map((c) => Math.round(c.score * 10) / 10)
  const total = totalScore(rounds)
  const tier = tierFor(total, collected.value.some((c) => c.tooPerfect))
  const saved: SavedResult = { total, rounds, squares: rounds.map(squareFor).join(''), tierId: tier.id }
  if (!practice.value) store.value = saveResult(todayKey, saved)
  shown.value = saved
  screen.value = 'result'
}

function showToday() {
  shown.value = store.value.results[todayKey] ?? null
  practice.value = false
  screen.value = shown.value ? 'result' : 'home'
}
</script>

<template>
  <!-- Roughens the edges of the result stamp so it reads as ink on paper. -->
  <svg width="0" height="0" style="position: absolute" aria-hidden="true" focusable="false">
    <filter id="rough" x="-5%" y="-5%" width="110%" height="110%">
      <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" seed="3" result="noise" />
      <feDisplacementMap in="SourceGraphic" in2="noise" scale="2.5" result="disp" />
      <feTurbulence type="fractalNoise" baseFrequency="0.35" numOctaves="3" seed="8" result="blot" />
      <feColorMatrix in="blot" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.8 1.6" result="holes" />
      <feComposite in="disp" in2="holes" operator="in" />
    </filter>
  </svg>

  <div class="shell">
    <header class="masthead">
      <span class="wordmark">Humanish</span>
      <span v-if="practice && screen !== 'home'" class="masthead-note">Practice run</span>
      <span v-else class="masthead-note">Test {{ puzzleNo }}</span>
    </header>

    <main class="screen">
      <!-- Home -->
      <section v-if="screen === 'home'" class="home">
        <h1 class="hero">How human are you today?</h1>
        <p class="lede">
          Four short tasks that are easy for people and awkward for machines. Everyone gets the same
          test each day.
        </p>
        <div class="actions">
          <button type="button" class="btn btn-primary" @click="begin(false)">Take today's test</button>
          <button type="button" class="btn btn-ghost" @click="begin(true)">Try a practice run first</button>
        </div>
        <p v-if="streak > 0" class="fineprint">You're on a {{ streak }}-day streak. Keep it alive.</p>
        <p class="fineprint">It's a game, not a security check. A determined script can beat it.</p>
      </section>

      <!-- Round intro -->
      <section v-else-if="screen === 'intro'" class="intro">
        <div class="progress" role="img" :aria-label="`Round ${roundIndex + 1} of ${ROUNDS.length}`">
          <span
            v-for="(r, i) in ROUNDS"
            :key="r.id"
            :class="{ done: i < roundIndex, now: i === roundIndex }"
          />
        </div>
        <h2 class="round-title">{{ round.title }}</h2>
        <p class="lede">{{ round.how }}</p>
        <div class="actions">
          <button type="button" class="btn btn-primary" @click="screen = 'play'">Start</button>
        </div>
      </section>

      <!-- Playing -->
      <section v-else-if="screen === 'play'" class="play">
        <div class="progress" role="img" :aria-label="`Round ${roundIndex + 1} of ${ROUNDS.length}`">
          <span
            v-for="(r, i) in ROUNDS"
            :key="r.id"
            :class="{ done: i < roundIndex, now: i === roundIndex }"
          />
        </div>
        <component :is="round.component" :key="`${seedKey}-${roundIndex}`" :seed="seed" @done="onDone" />
      </section>

      <!-- Result -->
      <ResultScreen
        v-else-if="screen === 'result' && shown"
        :saved="shown"
        :puzzle="practice ? null : puzzleNo"
        :streak="streak"
        :best="best"
        :can-play-daily="practice && !playedToday"
        @practice="begin(true)"
        @daily="begin(false)"
        @back="showToday"
      />
    </main>
  </div>
</template>
