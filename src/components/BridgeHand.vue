<template>
  <div
    ref="handRef"
    class="hand"
    :class="{ 'hand--turn': isTurn, 'hand--hidden': hidden }"
  >
    <div class="hand__header">
      <div class="hand__identity">
        <span class="hand__direction">{{ DIRECTION_LABELS[direction].short }}</span>
        <span v-if="isDealer" class="hand__badge">发牌</span>
        <span v-if="isDeclarer" class="hand__badge hand__badge--declarer">庄家</span>
        <span v-if="isDummy" class="hand__badge hand__badge--dummy">明手</span>
      </div>

      <div class="hand__meta">
        <span v-if="!hidden" class="hand__hcp" :title="`大牌点 ${hcp} HCP`">{{ hcp }} <small>HCP</small></span>
        <button
          type="button"
          class="hand__visibility"
          :title="hidden ? '显示这家的手牌' : '隐藏这家的手牌'"
          @click.stop="emit('toggleHidden')"
        >{{ hidden ? '显示' : '隐藏' }}</button>
        <div v-if="mode === 'edit'" class="hand__tools">
          <button
            class="icon-btn"
            type="button"
            title="手动添加一张牌"
            @click="pickerOpen = !pickerOpen"
          >+</button>
          <button
            class="icon-btn icon-btn--danger"
            type="button"
            title="清空这一家的手牌"
            :disabled="cards.length === 0"
            @click="bridge.clearGamerCards(direction)"
          >×</button>
        </div>
      </div>
    </div>

    <div class="hand__body">
      <div class="hand__suits">
        <div
          v-for="row in sortedCards"
          :key="row.cardType"
          class="hand__suit-row"
          :class="{ 'hand__suit-row--empty': row.cards.length === 0 }"
        >
          <span
            class="hand__suit-symbol"
            :class="{ 'hand__suit-symbol--red': isRed(row.cardType) }"
          >{{ CARD_TYPE_SYMBOLS[row.cardType] }}</span>
          <div class="hand__cards">
            <BridgeCard
              v-for="card in row.cards"
              :key="getCardKey(card)"
              :type="card.cardType"
              :value="card.cardValue"
              :mode="mode"
              :playable="isPlayable(card)"
              :dimmed="mode === 'play' && bridge.playState.value?.currentTurn === props.direction && !isPlayable(card)"
              :suggested="isSuggested(card)"
              :delta="candidateDelta(card)"
              @activate="onCardActivate(card)"
            />
          </div>
        </div>
      </div>

      <div v-if="hidden" class="hand__cover"><span>已隐藏</span></div>
    </div>

    <div v-if="pickerOpen && mode === 'edit'" class="card-picker" @click.stop>
      <div class="card-picker__header">
        <span>添加手牌 · {{ DIRECTION_LABELS[direction].short }}</span>
        <button type="button" class="icon-btn" @click="pickerOpen = false">×</button>
      </div>
      <div class="card-picker__row" v-for="[cardType, symbol] in bridgeCardTypeSignals" :key="cardType">
        <span
          class="card-picker__suit"
          :class="{ 'card-picker__suit--red': isRed(cardType) }"
        >{{ symbol }}</span>
        <button
          v-for="value in values(BridgeCardValue)"
          :key="value"
          type="button"
          class="card-picker__cell"
          :class="{ 'card-picker__cell--red': isRed(cardType) }"
          :disabled="bridge.cardsSelectedMap.value[bridge.getCardKey({ cardType, cardValue: value })]"
          @click="addCard({ cardType, cardValue: value })"
        >{{ value }}</button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, inject, ref, watch } from 'vue'
import { onClickOutside } from '@vueuse/core'
import { values } from 'lodash-es'
import BridgeCard, { type CardMode } from './BridgeCard.vue'
import { BRIDGE_INJECTION_KEY } from '../hooks/useBridge'
import {
  bridgeCardTypeSignals,
  BridgeCardValue,
  CARD_TYPE_SYMBOLS,
  DIRECTION_LABELS,
  Direction,
  getCardKey,
  getHcp,
  RED_CARD_TYPES,
  sortCards,
  type BridgeCardPair,
  type BridgeCardType
} from '../utils/bridge'

const props = withDefaults(defineProps<{
  direction: Direction
  cards: BridgeCardPair[]
  isTurn: boolean
  isDealer: boolean
  isDeclarer: boolean
  isDummy?: boolean
  mode?: CardMode
  hidden?: boolean
}>(), { isDummy: false, mode: 'view', hidden: false })

const emit = defineEmits<{ (event: 'toggleHidden'): void }>()
const bridge = inject(BRIDGE_INJECTION_KEY)!
const handRef = ref<HTMLElement>()
const pickerOpen = ref(false)

onClickOutside(handRef, () => { pickerOpen.value = false })
watch(() => props.mode, (mode) => {
  if (mode !== 'edit') pickerOpen.value = false
})

const sortedCards = computed(() => sortCards(props.cards))
const hcp = computed(() => getHcp(props.cards))

function isRed (cardType: BridgeCardType) {
  return RED_CARD_TYPES.includes(cardType)
}

function isPlayable (card: BridgeCardPair) {
  return props.mode === 'play' && bridge.canPlayCard(props.direction, card)
}

function isSuggested (card: BridgeCardPair) {
  if (props.mode !== 'play') return false
  const key = getCardKey(card)
  return (bridge.dda.value?.bestCards ?? []).some((c) => getCardKey(c) === key)
}

function candidateDelta (card: BridgeCardPair): number | null {
  if (props.mode !== 'play' || !isPlayable(card)) return null
  return bridge.candidates.value[getCardKey(card)]?.delta ?? null
}

function onCardActivate (card: BridgeCardPair) {
  if (props.mode === 'edit') {
    bridge.removeGamerCard(props.direction, card)
  } else if (props.mode === 'play') {
    bridge.playCard(props.direction, card)
  }
}

function addCard (card: BridgeCardPair) {
  bridge.insertGamerCards(props.direction, [card])
  // 52 张牌还有剩余时保持选牌面板打开，便于连续补牌
  if (values(bridge.cardsSelectedMap.value).every(Boolean)) pickerOpen.value = false
}
</script>

<style scoped lang="scss">
.hand {
  --f: var(--fit, 1);
  position: relative;
  padding: calc(7px * var(--f)) calc(12px * var(--f)) calc(8px * var(--f));
  border: 1px solid rgba(120, 100, 60, 0.2);
  border-radius: 10px;
  background: linear-gradient(180deg, var(--card-paper) 0%, var(--card-paper-2) 100%);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.16), 0 10px 22px -14px rgba(0, 0, 0, 0.5);
  transition: border-color 0.15s ease, box-shadow 0.15s ease;

  &--turn {
    border-color: rgba(232, 196, 120, 0.9);
    box-shadow: 0 0 0 2px rgba(232, 196, 120, 0.55), 0 10px 22px -14px rgba(0, 0, 0, 0.5);
  }

  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: calc(12px * var(--f));
    padding-bottom: calc(5px * var(--f));
    margin-bottom: calc(5px * var(--f));
    border-bottom: 1px solid var(--border-soft);
  }

  &__identity,
  &__meta {
    display: flex;
    align-items: center;
    gap: calc(6px * var(--f));
  }

  &__direction {
    font-size: calc(18px * var(--f));
    font-weight: 700;
    color: var(--text);
  }

  &__badge {
    font-size: calc(10px * var(--f));
    font-weight: 600;
    color: #6f6a5d;
    background: rgba(180, 140, 60, 0.14);
    border: 1px solid rgba(160, 120, 45, 0.32);
    border-radius: 999px;
    padding: 1px calc(7px * var(--f));

    &--declarer {
      color: #7a5413;
      background: var(--gold-soft);
      border-color: rgba(157, 111, 34, 0.45);
    }

    &--dummy {
      color: #5c5346;
      background: rgba(120, 100, 60, 0.12);
      border-color: rgba(120, 100, 60, 0.3);
    }

  }

  &__hcp {
    font-size: calc(14px * var(--f));
    font-weight: 700;
    color: var(--text);
    font-variant-numeric: tabular-nums;

    small {
      font-size: calc(10px * var(--f));
      font-weight: 600;
      color: var(--muted);
    }
  }

  &__visibility {
    height: calc(20px * var(--f));
    padding: 0 calc(7px * var(--f));
    border: 1px solid rgba(120, 100, 60, 0.24);
    border-radius: 999px;
    background: var(--surface-soft);
    color: var(--muted);
    font-size: calc(10px * var(--f));
    font-weight: 600;
    cursor: pointer;

    &:hover {
      border-color: var(--gold);
      color: var(--gold);
    }
  }

  &__tools {
    display: flex;
    gap: 4px;
    margin-left: 4px;
  }

  &__body {
    position: relative;
  }

  &__cover {
    position: absolute;
    inset: -2px;
    display: flex;
    align-items: center;
    justify-content: center;
    border: 1px solid rgba(120, 100, 60, 0.16);
    border-radius: 6px;
    background: linear-gradient(180deg, #f2ebdb 0%, #eae1cd 100%);
    color: var(--muted);
    font-size: 12px;
    font-weight: 600;
    letter-spacing: 0.12em;
    user-select: none;
  }

  &__suits {
    display: flex;
    flex-direction: column;
    gap: calc(4px * var(--f));
  }

  &__suit-row {
    display: flex;
    align-items: center;
    gap: calc(10px * var(--f));
    min-height: calc(44px * var(--f));

    &--empty .hand__suit-symbol {
      opacity: 0.3;
    }
  }

  &__suit-symbol {
    width: calc(24px * var(--f));
    text-align: center;
    font-size: calc(24px * var(--f));
    line-height: 1;
    color: var(--suit-black);

    &--red {
      color: var(--suit-red);
    }
  }

  &__cards {
    display: flex;
    flex-wrap: nowrap;
    gap: calc(4px * var(--f));
    align-items: center;
    padding-right: calc(4px * var(--f));
  }

}

.icon-btn {
  width: 22px;
  height: 22px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 1px solid rgba(120, 100, 60, 0.24);
  border-radius: 5px;
  background: var(--card-paper);
  color: var(--muted);
  font-size: 15px;
  line-height: 1;
  cursor: pointer;
  transition: all 0.12s ease;

  &:hover:not(:disabled) {
    border-color: var(--gold);
    color: var(--gold);
    background: var(--gold-soft);
  }

  &--danger:hover:not(:disabled) {
    border-color: var(--suit-red);
    color: var(--suit-red);
    background: #f6e1dc;
  }

  &:disabled {
    opacity: 0.35;
    cursor: not-allowed;
  }
}

.card-picker {
  position: absolute;
  top: 40px;
  right: 8px;
  z-index: 30;
  width: 296px;
  padding: 10px;
  border: 1px solid var(--border);
  border-radius: 10px;
  background: #fff;
  box-shadow: var(--shadow-lg);

  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 8px;
    font-size: 12px;
    font-weight: 600;
    color: var(--muted);
  }

  &__row {
    display: grid;
    grid-template-columns: 22px repeat(13, 1fr);
    gap: 2px;
    align-items: center;
    margin-bottom: 3px;
  }

  &__suit {
    font-size: 16px;
    text-align: center;
    color: var(--suit-black);

    &--red {
      color: var(--suit-red);
    }
  }

  &__cell {
    height: 24px;
    padding: 0;
    border: 1px solid var(--border);
    border-radius: 4px;
    background: var(--card-paper);
    color: var(--text);
    font-size: 11px;
    font-weight: 600;
    cursor: pointer;

    &--red {
      color: var(--suit-red);
    }

    &:hover:not(:disabled) {
      border-color: var(--gold);
      background: var(--gold-soft);
    }

    &:disabled {
      color: #bdb4a2;
      background: var(--surface-soft);
      cursor: not-allowed;
    }
  }
}
</style>
