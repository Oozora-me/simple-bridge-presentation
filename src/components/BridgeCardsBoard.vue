<template>
  <table class="bridge-cards-board">
    <tr
      class="bridge-cards-board-item-row"
      v-for="(row, index) in bridgeCardTypeSignals"
      :key="index"
    >
      <td
        class="bridge-cards-board-item"
        :style="{ height: '40px', textAlign: 'center' }"
        @click="clear"
      >
        {{ row[1] }}
      </td>
      <td
        v-for="(x, index) in values(BridgeCardValue)"
        class="bridge-cards-board-item"
        :class="{ disabled: bridge?.cardsSelectedMap.value[bridge.getCardKey({ cardType: row[0], cardValue: x })]}"
        :prop="x"
        :key="index"
        :style="{ height: '40px', textAlign: 'center' }"
        @click="select({ cardType: row[0], cardValue: x })"
      >
        {{ x }}
      </td>
    </tr>
  </table>
</template>

<script setup lang="ts">
import { values } from 'lodash-es'
import { type BridgeCardPair, bridgeCardTypeSignals, BridgeCardValue } from '../utils/bridge';
import { inject } from 'vue';
import { BRIDGE_INJECTION_KEY } from '../hooks/useBridge';

const emits = defineEmits<{
  (event: 'select', payload: BridgeCardPair): void
  (event: 'clear'): void
}>()


const bridge = inject(BRIDGE_INJECTION_KEY)

function select (card: BridgeCardPair) {
  if (bridge?.cardsSelectedMap.value[bridge?.getCardKey(card)]) {
    return
  }
  emits('select', card)
}
function clear () {
  emits('clear')
}
</script>

<style scoped lang="scss">
.bridge-cards-board {
  table-layout: fixed;
  border-collapse: collapse;

  &-item {
    width: 40px;
    padding: 4px 6px;
    border: 1px solid var(--p-datatable-body-cell-border-color);
    font-size: 22px;
    cursor: default;

    &.disabled {
      background-color: #eee;
      cursor: not-allowed;
    }
  }
}
</style>
