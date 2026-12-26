<template>
  <section class="panel bid-panel">
    <div class="panel__header">
      <h2>选择叫品</h2>
      <span class="panel__meta">{{ state.currentTurn ? `${DIRECTION_LABELS[state.currentTurn].short} 叫牌` : '叫牌结束' }}</span>
    </div>

    <div v-if="state.ended" class="bid-panel__done">
      <div class="bid-panel__result">
        {{ state.passedOut ? '全部不叫' : `定约 ${getBidDescription(state.contract!.bid)}${state.contract!.redoubled ? 'XX' : state.contract!.doubled ? 'X' : ''}` }}
      </div>
      <p v-if="state.contract" class="bid-panel__declarer">
        庄家：{{ DIRECTION_LABELS[state.contract.declarer].short }}
      </p>
    </div>

    <div v-else class="bid-panel__body">
      <div v-for="level in 7" :key="level" class="bid-panel__row">
        <button
          v-for="strain in STRAIN_ORDER"
          :key="strain"
          type="button"
          class="bid-btn"
          :class="{ 'is-minimum': isMinimumBid({ bidType: strain, bidLevel: level as BridgeBidLevel }) }"
          :disabled="!canCall({ bidType: strain, bidLevel: level as BridgeBidLevel })"
          :title="`${level}${STRAIN_SYMBOLS[strain]}`"
          @click="call({ bidType: strain, bidLevel: level as BridgeBidLevel })"
        >{{ level }}<span :class="{ 'is-red': isRedStrain(strain) }">{{ STRAIN_SYMBOLS[strain] }}</span></button>
      </div>

      <div class="bid-panel__row bid-panel__row--specials">
        <button
          type="button"
          class="bid-btn bid-btn--pass"
          :disabled="!canCall({ bidType: BridgeBidType.Pass })"
          @click="call({ bidType: BridgeBidType.Pass })"
        >Pass</button>
        <button
          type="button"
          class="bid-btn"
          :disabled="!canCall({ bidType: BridgeBidType.Double })"
          @click="call({ bidType: BridgeBidType.Double })"
        >X</button>
        <button
          type="button"
          class="bid-btn"
          :disabled="!canCall({ bidType: BridgeBidType.Redouble })"
          @click="call({ bidType: BridgeBidType.Redouble })"
        >XX</button>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, inject } from 'vue'
import { BRIDGE_INJECTION_KEY } from '../hooks/useBridge'
import {
  BridgeBidLevel,
  BridgeBidType,
  DIRECTION_LABELS,
  getBidDescription,
  getBidSortKey,
  isLegalCall,
  normalBids,
  STRAIN_ORDER,
  STRAIN_SYMBOLS,
  type BridgeBid,
  type BridgeStrain
} from '../utils/bridge'

const bridge = inject(BRIDGE_INJECTION_KEY)!
const state = bridge.auctionState

const minimumLegalKey = computed(() => {
  const legal = normalBids
    .map((bid) => getBidSortKey(bid))
    .filter((key): key is number => key !== null && isLegalCall(
      normalBids.find((bid) => getBidSortKey(bid) === key)!,
      state.value
    ))
  return legal.length ? Math.min(...legal) : null
})

function isRedStrain (strain: BridgeStrain) {
  return strain === BridgeBidType.Heart || strain === BridgeBidType.Diamond
}

function canCall (bid: BridgeBid) {
  return isLegalCall(bid, state.value)
}

function isMinimumBid (bid: BridgeBid) {
  const key = getBidSortKey(bid)
  return key !== null && key === minimumLegalKey.value
}

function call (bid: BridgeBid) {
  bridge.placeBid(bid)
}
</script>

<style scoped lang="scss">
.bid-panel {
  flex: none;
  box-shadow: var(--shadow-lg);

  &__body {
    padding: 10px 12px;
    display: flex;
    flex-direction: column;
    gap: 5px;
  }

  &__row {
    display: grid;
    grid-template-columns: repeat(5, 1fr);
    gap: 4px;

    &--specials {
      margin-top: 4px;
      padding-top: 8px;
      border-top: 1px solid var(--border-soft);
      grid-template-columns: 2fr 1fr 1fr;
    }
  }

  &__done {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
    padding: 20px 16px;
    text-align: center;
  }

  &__result {
    font-family: var(--font-display);
    font-size: 24px;
    font-weight: 700;
    color: var(--accent);
  }

  &__declarer {
    margin: 0;
    font-size: 12px;
    color: var(--muted);
  }
}

.bid-btn {
  height: 32px;
  padding: 0;
  border: 1px solid rgba(120, 100, 60, 0.28);
  border-radius: 6px;
  background: var(--card-paper);
  color: var(--text);
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  font-variant-numeric: tabular-nums;
  transition: border-color 0.12s ease, background-color 0.12s ease, color 0.12s ease;

  &:hover:not(:disabled) {
    border-color: var(--gold);
    background: var(--gold-soft);
    color: #7a5413;
  }

  &:active:not(:disabled) {
    background: var(--accent);
    border-color: var(--accent);
    color: #f7f2e6;
  }

  &.is-minimum {
    border-color: var(--accent-border);
    background: var(--accent-soft);
    color: var(--accent);
    box-shadow: inset 0 0 0 1px rgba(14, 77, 58, 0.16);
  }

  span.is-red {
    color: var(--suit-red);
  }

  &:hover:not(:disabled) span.is-red,
  &.is-minimum span.is-red {
    color: var(--suit-red);
  }

  &:disabled,
  &:disabled span.is-red {
    color: #c4bba9;
    background: var(--surface-soft);
    border-color: var(--border-soft);
    cursor: not-allowed;
  }
}
</style>
