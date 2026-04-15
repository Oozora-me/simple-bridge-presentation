<template>
  <div class="bridge-auction-board">
    <DataTable
      :value="xs"
      showGridlines
      :tableStyle="{ tableLayout: 'fixed' }"
      scrollable
      scrollHeight="300px"
    >
      <Column
        v-for="x in orders"
        :prop="x"
        :key="x"
        :header="head(x)"
        :style="{ width: '25%', height: '50px', padding: 0, textAlign: 'center', fontSize: '22px' }"
      >
        <template #body="{ data }">
          <div class="bridge-auction-board-item" @click="triggerBid(data[x], $event)">
            {{ data[x].bid ? getBidDescription(data[x].bid) : '' }}
          </div>
        </template>
      </Column>
    </DataTable>

    <Popover ref="op">
      <BridgeBidsBoard
        class="bridge-auction-board-bids"
        @select="selectBid"
        @clear="selectBid"
      ></BridgeBidsBoard>
    </Popover>
  </div>
</template>

<script setup lang="ts">
import { chunk, head } from 'lodash-es'
import { Column, DataTable, Popover } from 'primevue';
import { type BridgeAuction, type BridgeBid, Direction, getBidDescription } from '../utils/bridge';
import { computed, inject, nextTick, ref } from 'vue';
import BridgeBidsBoard from './BridgeBidsBoard.vue';
import { BRIDGE_INJECTION_KEY } from '../hooks/useBridge';

/**
 * 竞叫：
 * Dealer 开始，假如不考虑Dealer状态的维护，那就把第一个叫牌的认为是Dealer
 * Dealer 开叫的之前的位置都应该是空白的
 * 后续每个叫品中间如果有空缺的 都可以认为是 Pass
 * 在最后一个叫品之后的 都可以认为是空白的
 * 
 * 1. 初始化最少展示 20个格子
 * 2. 所需要的格子数 x = 之前的空白位置 + 所有的叫品填充的数量
 * 3. 如果 x < 20，那就是 20，反之 就是 x
 * 
 * 所以这个组件就是要计算所有的格子就好
 * 
 * 但是有个问题，演示的时候其实要看顺序，所以直接全量渲染就好了，然后直接渲染格子
 * 这里就要看，最多有多少个格子，因为两个有效实质叫品之间可能存在Pass/X/XX，所以极端情况下应该是 35 X 4 = 140个格子
 * 比如 1C -> X -> XX -> Pass -> 1D
 */

const props = defineProps<{
  auctions: Array<BridgeAuction>
}>()

const bridge = inject(BRIDGE_INJECTION_KEY)

const xs = computed(
  () => chunk(props.auctions, 4)
    .map((x) => x.reduce((acc, y) => {
      acc[y.direction] = y

      return acc
    }, {} as Record<Direction, BridgeAuction>))
)

const orders = [Direction.South, Direction.West, Direction.North, Direction.East]
const currentAuction = ref<BridgeAuction>()

const op = ref<InstanceType<typeof Popover>>()
function triggerBid (x: BridgeAuction, event: Event) {
  currentAuction.value = x
  op.value?.hide()
  
  nextTick(() => op.value?.show(event))
}

function selectBid (bid?: BridgeBid) {
  if (!currentAuction.value) {
    return
  }
  
  bridge?.insertAuction(currentAuction.value, bid)
  op.value?.hide()
}
</script>

<style scoped lang="scss">
.bridge-auction-board {
  &-item {
    width: 100%;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  :deep(.p-datatable-column-header-content) {
    text-align: center;
    justify-content: center;
  }

  &-bids {
    width: 280px;
  }
}
</style>
