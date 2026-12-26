<template>
  <div class="auction-status">
    <template v-if="state.ended">
      <div class="auction-status__result">
        {{ state.passedOut ? '全部不叫' : '叫牌结束' }}
      </div>
      <div v-if="state.contract" class="auction-status__bid">
        {{ getBidDescription(state.contract.bid) }}<em>{{ state.contract.redoubled ? 'XX' : state.contract.doubled ? 'X' : '' }}</em>
      </div>
      <div v-if="state.contract" class="auction-status__sub">
        {{ DIRECTION_LABELS[state.contract.declarer].short }} 主打
      </div>
    </template>

    <template v-else>
      <span class="auction-status__eyebrow">轮到</span>
      <div class="auction-status__turn">
        <strong>{{ DIRECTION_LABELS[state.currentTurn!].short }}</strong>
      </div>
      <div v-if="state.highestBid" class="auction-status__sub">
        当前 {{ getBidDescription(state.highestBid) }}
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { inject } from 'vue'
import { BRIDGE_INJECTION_KEY } from '../hooks/useBridge'
import { DIRECTION_LABELS, getBidDescription } from '../utils/bridge'

const bridge = inject(BRIDGE_INJECTION_KEY)!
const state = bridge.auctionState
</script>

<style scoped lang="scss">
.auction-status {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  width: 100%;
  max-width: 220px;
  padding: 14px 20px;
  border-radius: 12px;
  border: 1px solid rgba(232, 196, 120, 0.36);
  background: linear-gradient(180deg, rgba(8, 36, 27, 0.82) 0%, rgba(5, 26, 19, 0.9) 100%);
  box-shadow: 0 10px 24px -14px rgba(0, 0, 0, 0.6);
  color: #f7f1e0;
  text-align: center;

  &__eyebrow {
    font-size: 11px;
    letter-spacing: 0.16em;
    color: rgba(247, 241, 224, 0.6);
  }

  &__turn {
    display: flex;
    align-items: baseline;
    gap: 8px;
    line-height: 1;

    strong {
      color: #fdf8ea;
      font-family: var(--font-display);
      font-size: 38px;
      font-weight: 700;
    }
  }

  &__result {
    font-size: 13px;
    color: rgba(247, 241, 224, 0.72);
  }

  &__bid {
    font-family: var(--font-display);
    font-size: 34px;
    font-weight: 700;
    color: #fdf8ea;
    line-height: 1;
    font-variant-numeric: tabular-nums;

    em {
      font-style: normal;
      color: #f0b35a;
      margin-left: 2px;
    }
  }

  &__sub {
    font-size: 12px;
    color: rgba(247, 241, 224, 0.72);
    font-variant-numeric: tabular-nums;
  }
}
</style>
