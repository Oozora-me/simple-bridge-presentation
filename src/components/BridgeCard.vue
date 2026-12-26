<template>
  <div
    class="mini-card"
    :class="{
      'mini-card--red': isRed,
      'mini-card--playable': playable,
      'mini-card--dimmed': dimmed,
      'mini-card--edit': mode === 'edit',
      'mini-card--suggested': suggested
    }"
    :title="title"
    @click="emit('activate')"
  >
    <span v-if="showSuit" class="mini-card__corner-suit">{{ symbol }}</span>
    <span class="mini-card__rank">{{ value }}</span>
    <span
      v-if="delta !== null && delta !== undefined"
      class="mini-card__delta"
      :class="delta > 0 ? 'is-up' : delta === 0 ? 'is-even' : 'is-down'"
    >{{ deltaText }}</span>
    <span v-if="mode === 'edit'" class="mini-card__remove">×</span>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import {
  CARD_TYPE_SYMBOLS,
  RED_CARD_TYPES,
  type BridgeCardType,
  type BridgeCardValue
} from '../utils/bridge'

export type CardMode = 'view' | 'play' | 'edit'

const props = withDefaults(defineProps<{
  type: BridgeCardType
  value: BridgeCardValue
  mode?: CardMode
  playable?: boolean
  dimmed?: boolean
  suggested?: boolean
  /** 双明手候选牌相对目标墩数的 ± 墩差 */
  delta?: number | null
  /** 单独展示的牌（如本墩中央）需要角标花色；手牌行首已有花色符号，无需重复 */
  showSuit?: boolean
}>(), { mode: 'view', playable: false, dimmed: false, suggested: false, delta: null, showSuit: false })

const emit = defineEmits<{ (event: 'activate'): void }>()

const symbol = computed(() => CARD_TYPE_SYMBOLS[props.type])
const isRed = computed(() => RED_CARD_TYPES.includes(props.type))
const deltaText = computed(() => {
  if (props.delta === null || props.delta === undefined) return ''
  return props.delta > 0 ? `+${props.delta}` : props.delta === 0 ? '=' : `${props.delta}`
})
const title = computed(() => {
  const name = `${props.value}${symbol.value}`
  if (props.mode === 'edit') return `点击从手牌中移除 ${name}`
  if (props.mode === 'play') {
    if (!props.playable) return `${name}（当前不可出）`
    const ddNote = props.delta === null || props.delta === undefined
      ? ''
      : ` · 双明手${props.delta === 0 ? '刚好做成' : props.delta > 0 ? `超 ${props.delta} 墩` : `宕 ${-props.delta} 墩`}${props.suggested ? '（最优）' : ''}`
    return `点击打出 ${name}${ddNote}`
  }
  return name
})
</script>

<style scoped lang="scss">
.mini-card {
  --f: var(--fit, 1);
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: calc(38px * var(--f));
  height: calc(42px * var(--f));
  flex: none;
  border: 1px solid rgba(120, 100, 60, 0.24);
  border-radius: 5px;
  background: var(--card-paper);
  color: var(--suit-black);
  box-shadow: 0 1px 1px rgba(43, 33, 12, 0.07);
  user-select: none;
  line-height: 1;
  transition: transform 0.12s ease, border-color 0.12s ease, box-shadow 0.12s ease, opacity 0.12s ease;

  &--red {
    color: var(--suit-red);
  }

  &--playable {
    cursor: pointer;

    &:hover {
      transform: translateY(-3px);
      border-color: var(--accent);
      box-shadow: 0 4px 10px rgba(14, 77, 58, 0.22);
    }
  }

  &--suggested {
    border-color: var(--gold);
    background: #fff8e8;
    box-shadow: 0 0 0 1.5px rgba(157, 111, 34, 0.5), 0 2px 6px rgba(157, 111, 34, 0.2);
  }

  &--dimmed {
    opacity: 0.32;
  }

  &--edit {
    cursor: pointer;

    &:hover {
      transform: translateY(-2px);
      border-color: var(--suit-red);
      box-shadow: 0 3px 8px rgba(43, 33, 12, 0.16);

      .mini-card__remove {
        opacity: 1;
      }
    }
  }

  &__rank {
    font-size: calc(24px * var(--f));
    font-weight: 700;
    letter-spacing: -0.02em;
  }

  &__corner-suit {
    position: absolute;
    top: calc(3px * var(--f));
    left: calc(4px * var(--f));
    font-size: calc(12px * var(--f));
    line-height: 1;
  }

  &__delta {
    position: absolute;
    top: -4px;
    right: -4px;
    min-width: calc(16px * var(--f));
    height: calc(13px * var(--f));
    padding: 0 2px;
    border-radius: 3px;
    border: 1px solid rgba(255, 255, 255, 0.9);
    font-size: calc(9px * var(--f));
    font-weight: 800;
    line-height: calc(12px * var(--f));
    text-align: center;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.1);

    &.is-up {
      background: #d9f2e3;
      color: #146c43;
    }

    &.is-even {
      background: #e8ecea;
      color: #4d5c55;
    }

    &.is-down {
      background: #fbe0dd;
      color: #b3261e;
    }
  }

  &__remove {
    position: absolute;
    top: -6px;
    right: -5px;
    width: calc(14px * var(--f));
    height: calc(14px * var(--f));
    border-radius: 50%;
    background: var(--suit-red);
    color: #fff;
    font-size: calc(11px * var(--f));
    line-height: calc(14px * var(--f));
    text-align: center;
    opacity: 0;
    transition: opacity 0.12s ease;
  }
}
</style>
