<template>
  <div class="trick-board">
    <div class="trick-board__top">
      <span>第 {{ state.currentTrickNumber }} 墩</span>
    </div>

    <div class="trick-board__grid">
      <div class="trick-board__slot trick-board__slot--north">
        <span class="trick-board__dir">N</span>
        <BridgeCard v-if="cardOf(Direction.North)" v-bind="cardOf(Direction.North)!" mode="view" show-suit />
        <span v-else class="trick-board__placeholder">·</span>
      </div>

      <div class="trick-board__slot trick-board__slot--west">
        <span class="trick-board__dir">W</span>
        <BridgeCard v-if="cardOf(Direction.West)" v-bind="cardOf(Direction.West)!" mode="view" show-suit />
        <span v-else class="trick-board__placeholder">·</span>
      </div>

      <div class="trick-board__center">
        <div class="trick-board__contract">
          {{ getBidDescription(state.contract.bid) }}<em>{{ doubleTag }}</em>
        </div>
      </div>

      <div class="trick-board__slot trick-board__slot--east">
        <span class="trick-board__dir">E</span>
        <BridgeCard v-if="cardOf(Direction.East)" v-bind="cardOf(Direction.East)!" mode="view" show-suit />
        <span v-else class="trick-board__placeholder">·</span>
      </div>

      <div class="trick-board__slot trick-board__slot--south">
        <span class="trick-board__dir">S</span>
        <BridgeCard v-if="cardOf(Direction.South)" v-bind="cardOf(Direction.South)!" mode="view" show-suit />
        <span v-else class="trick-board__placeholder">·</span>
      </div>
    </div>

    <div class="trick-board__bottom">
      <span>庄家方 <strong>{{ state.declarerTricks }}</strong></span>
      <span class="trick-board__sep">·</span>
      <span>防守方 <strong>{{ 13 - state.declarerTricks }}</strong></span>
    </div>

    <div class="trick-board__actions">
      <template v-if="!state.completed">
        <button
          type="button"
          class="trick-board__btn trick-board__btn--primary"
          :disabled="!bridge.dda.value?.bestCard"
          @click="bridge.playBestCard()"
        >最优</button>
        <button
          type="button"
          class="trick-board__btn"
          :class="{ 'is-active': bridge.autoPlay.value }"
          @click="bridge.toggleAutoPlay()"
        >{{ bridge.autoPlay.value ? '停止' : '自动打完' }}</button>
      </template>
      <button
        type="button"
        class="trick-board__btn"
        :disabled="bridge.plays.value.length === 0"
        @click="bridge.undoPlay()"
      >撤销一张</button>
      <button type="button" class="trick-board__btn" @click="bridge.resetPlay()">重打</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, inject } from 'vue'
import BridgeCard from './BridgeCard.vue'
import { BRIDGE_INJECTION_KEY } from '../hooks/useBridge'
import {
  Direction,
  getBidDescription,
  type BridgeCardPair,
  type BridgeCardType,
  type BridgeCardValue
} from '../utils/bridge'

const bridge = inject(BRIDGE_INJECTION_KEY)!
const state = computed(() => bridge.playState.value!)

const doubleTag = computed(() =>
  state.value.contract.redoubled ? 'XX' : state.value.contract.doubled ? 'X' : ''
)

const visiblePlays = computed(() =>
  state.value.completed && state.value.lastCompletedTrick
    ? state.value.lastCompletedTrick.plays
    : state.value.currentTrick
)

function cardOf (direction: Direction): { type: BridgeCardType; value: BridgeCardValue } | null {
  const card: BridgeCardPair | undefined = visiblePlays.value.find((p) => p.direction === direction)?.card
  return card ? { type: card.cardType, value: card.cardValue } : null
}

</script>

<style scoped lang="scss">
.trick-board {
  --f: var(--fit, 1);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: calc(8px * var(--f));
  width: 100%;
  max-width: calc(340px * var(--f));
  padding: calc(12px * var(--f)) calc(14px * var(--f));
  border-radius: 12px;
  border: 1px solid rgba(232, 196, 120, 0.36);
  background: linear-gradient(180deg, rgba(8, 36, 27, 0.86) 0%, rgba(5, 26, 19, 0.92) 100%);
  box-shadow: 0 10px 24px -14px rgba(0, 0, 0, 0.6);
  color: #f7f1e0;
  text-align: center;

  &__top,
  &__bottom {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: calc(8px * var(--f));
    font-size: calc(11px * var(--f));
    color: rgba(247, 241, 224, 0.72);
    font-variant-numeric: tabular-nums;
  }

  &__grid {
    display: grid;
    grid-template-columns: 1fr 1.2fr 1fr;
    grid-template-rows: auto auto auto;
    align-items: center;
    justify-items: center;
    gap: calc(4px * var(--f)) calc(8px * var(--f));
    width: 100%;
  }

  &__slot {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: calc(2px * var(--f));
    min-width: calc(44px * var(--f));

    &--north { grid-column: 2; grid-row: 1; }
    &--west { grid-column: 1; grid-row: 2; }
    &--east { grid-column: 3; grid-row: 2; }
    &--south { grid-column: 2; grid-row: 3; }
  }

  &__dir {
    font-size: calc(10px * var(--f));
    color: rgba(247, 241, 224, 0.55);
  }

  &__placeholder {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: calc(38px * var(--f));
    height: calc(42px * var(--f));
    border: 1px dashed rgba(247, 241, 224, 0.24);
    border-radius: 5px;
    color: rgba(247, 241, 224, 0.32);
    font-size: calc(14px * var(--f));
  }

  &__center {
    grid-column: 2;
    grid-row: 2;
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: calc(4px * var(--f)) calc(10px * var(--f));
    border-radius: 8px;
    background: rgba(255, 255, 255, 0.05);
  }

  &__contract {
    font-family: var(--font-display);
    font-size: calc(28px * var(--f));
    font-weight: 700;
    color: #fdf8ea;
    line-height: 1;
    font-variant-numeric: tabular-nums;

    em {
      font-style: normal;
      color: #f0b35a;
      margin-left: 1px;
    }
  }

  &__sep {
    opacity: 0.4;
  }

  &__bottom strong {
    color: #f0d194;
    font-size: calc(13px * var(--f));
  }

  &__actions {
    display: flex;
    align-items: center;
    justify-content: center;
    flex-wrap: wrap;
    gap: calc(5px * var(--f));
    width: 100%;
    padding-top: calc(6px * var(--f));
    border-top: 1px solid rgba(232, 196, 120, 0.22);
  }

  &__btn {
    width: calc(72px * var(--f));
    height: calc(24px * var(--f));
    padding: 0;
    border: 1px solid rgba(232, 196, 120, 0.34);
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.06);
    color: #f0e4c7;
    font-size: calc(11px * var(--f));
    font-weight: 600;
    cursor: pointer;
    white-space: nowrap;

    &:hover:not(:disabled) {
      background: rgba(232, 196, 120, 0.2);
      border-color: rgba(232, 196, 120, 0.7);
    }

    &:disabled {
      opacity: 0.38;
      cursor: not-allowed;
    }

    &.is-active {
      background: rgba(232, 196, 120, 0.28);
      border-color: #e8c478;
      color: #fff6df;
    }

    &--primary {
      background: rgba(232, 196, 120, 0.2);
      border-color: rgba(232, 196, 120, 0.6);
      color: #fff3d6;
    }
  }
}
</style>
