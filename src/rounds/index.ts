import type { Component } from 'vue'
import ShapeRound from './ShapeRound.vue'
import BeatRound from './BeatRound.vue'
import InkRound from './InkRound.vue'
import FlashRound from './FlashRound.vue'

export interface RoundMeta {
  id: string
  title: string
  how: string
  component: Component
}

/**
 * To add a round: make a component that takes a `seed` prop and emits
 * `done` with { score: 0..25 }, then list it here. Everything else follows.
 */
export const ROUNDS: RoundMeta[] = [
  {
    id: 'shape',
    title: 'Hidden shape',
    how: 'Dots drift up and down. A shape is moving against the crowd. Spot it three times; it gets harder each time.',
    component: ShapeRound,
  },
  {
    id: 'beat',
    title: 'Beat',
    how: 'A ring shrinks toward a white target. Tap the instant they match. Five rings.',
    component: BeatRound,
  },
  {
    id: 'ink',
    title: 'Ink',
    how: 'Words appear in coloured ink. Tap the colour of the ink, not the colour the word spells. You have 20 seconds.',
    component: InkRound,
  },
  {
    id: 'flash',
    title: 'Flash',
    how: 'Tiles light up in order. Repeat the order. Each level adds one step.',
    component: FlashRound,
  },
]
