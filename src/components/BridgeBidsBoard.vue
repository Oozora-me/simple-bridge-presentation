<template>
  <table class="bridge-bids-board">
    <thead>
      <tr>
        <th width="20%"></th>
        <th width="20%"></th>
        <th width="20%"></th>
        <th width="20%"></th>
        <th width="20%"></th>
      </tr>
    </thead>
    <tr
      class="bridge-bids-board-item-row"
      v-for="(row, index) in rows"
      :key="index"
    >
      <td
        v-for="(x, index) in row"
        :colspan="x.bidType === BridgeBidType.Pass ? 2 : 1"
        class="bridge-bids-board-item"
        :prop="x"
        :key="index"
        :style="{ width: '20%', height: '40px', textAlign: 'center' }"
        @click="select(x)"
      >
        {{ getBidDescription(x) }}
      </td>
      <td
        v-if="index === rows.length - 1"
        class="bridge-bids-board-item"
        :style="{ width: '20%', height: '40px', textAlign: 'center' }"
        @click="clear"
      >
        Reset
      </td>
    </tr>
  </table>
</template>

<script setup lang="ts">
import { chunk } from 'lodash-es'
import { allBids, type BridgeBid, BridgeBidType, getBidDescription } from '../utils/bridge';

const emits = defineEmits<{
  (event: 'select', payload: BridgeBid): void
  (event: 'clear'): void
}>()

const rows = chunk(allBids, 5)

function select (bid: BridgeBid) {
  emits('select', bid)
}
function clear () {
  emits('clear')
}
</script>

<style scoped lang="scss">
.bridge-bids-board {
  table-layout: fixed;
  border-collapse: collapse;

  &-item {
    font-size: 20px;
    border: 1px solid var(--p-datatable-body-cell-border-color);
    cursor: default;
  }
}
</style>
