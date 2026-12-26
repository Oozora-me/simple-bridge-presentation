<template>
  <section
    class="panel auction-table"
    :class="{ 'is-clickable': bidding }"
    @click="bidding && emit('openBid')"
  >
    <div class="panel__header">
      <h2>叫牌记录</h2>
      <button v-if="bidding" type="button" class="auction-table__open" @click.stop="emit('openBid')">
        叫牌 <span>▾</span>
      </button>
      <span v-else class="panel__meta">{{ bridge.calls.value.length }} 次叫品</span>
    </div>

    <div ref="scrollRef" class="auction-table__scroll">
      <table class="auction-table__grid">
        <thead>
          <tr>
            <th v-for="dir in COLUMNS" :key="dir" :class="{ 'is-dealer': dir === bridge.dealer.value }">
              {{ DIRECTION_LABELS[dir].short }}
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(row, rowIndex) in rows" :key="rowIndex">
            <td v-for="(cell, colIndex) in row" :key="colIndex">
              <span
                class="auction-table__cell"
                :class="{
                  'is-current': cell.isCurrent,
                  'is-last': cell.isLast,
                  'is-empty': !cell.bid
                }"
              >
                <template v-if="cell.bid">{{ getBidDescription(cell.bid) }}</template>
                <span v-else-if="cell.isCurrent" class="auction-table__cursor"></span>
              </span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-if="bridge.assumedContract.value || state.ended" class="auction-table__summary">
      <template v-if="bridge.assumedContract.value">
        <span class="auction-table__summary-label">假设定约</span>
        <strong>{{ getBidDescription(bridge.assumedContract.value.bid) }}</strong>
        <span>· 庄家 {{ DIRECTION_LABELS[bridge.assumedContract.value.declarer].short }} · 首攻 {{ DIRECTION_LABELS[getOpeningLeader(bridge.assumedContract.value.declarer)].short }}</span>
        <button type="button" class="auction-table__restore" @click.stop="bridge.restoreOriginalContract()">恢复原定约</button>
      </template>
      <template v-else-if="state.ended && state.contract">
        <span class="auction-table__summary-label">定约</span>
        <strong>{{ getBidDescription(state.contract.bid) }}{{ state.contract.redoubled ? 'XX' : state.contract.doubled ? 'X' : '' }}</strong>
        <span>· 庄家 {{ DIRECTION_LABELS[state.contract.declarer].short }} · 首攻 {{ DIRECTION_LABELS[getOpeningLeader(state.contract.declarer)].short }}</span>
      </template>
      <template v-else-if="state.ended">
        <span class="auction-table__summary-label">结果</span>
        <strong>全部不叫</strong>
        <span>· 双方 0 分</span>
      </template>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, inject, nextTick, ref, watch } from 'vue'
import { BRIDGE_INJECTION_KEY } from '../hooks/useBridge'
import {
  DIRECTION_LABELS,
  Direction,
  getBidDescription,
  getOpeningLeader,
  type BridgeBid
} from '../utils/bridge'

interface CallCell {
  direction: Direction
  bid?: BridgeBid
  isCurrent: boolean
  isLast: boolean
}

/** 列顺序固定 S W N E，不随发牌者旋转 */
const COLUMNS = [Direction.South, Direction.West, Direction.North, Direction.East]

withDefaults(defineProps<{ bidding?: boolean }>(), { bidding: false })
const emit = defineEmits<{ (event: 'openBid'): void }>()

const bridge = inject(BRIDGE_INJECTION_KEY)!
const scrollRef = ref<HTMLElement>()
const state = bridge.auctionState

const rows = computed<CallCell[][]>(() => {
  const calls = bridge.calls.value
  const rounds: CallCell[][] = []
  let round: CallCell[] = []

  for (let i = 0; i < calls.length; i++) {
    if (round.length === 4) {
      rounds.push(round)
      round = []
    }
    const call = calls[i]
    round.push({
      direction: call.direction,
      bid: call.bid,
      isCurrent: false,
      isLast: i === calls.length - 1
    })
  }

  if (!state.value.ended && state.value.currentTurn) {
    if (round.length === 4) {
      rounds.push(round)
      round = []
    }
    round.push({ direction: state.value.currentTurn, bid: undefined, isCurrent: true, isLast: false })
  }

  rounds.push(round)

  // 每行按固定列顺序 S W N E 对齐
  return rounds.map((cells) =>
    COLUMNS.map((dir) =>
      cells.find((cell) => cell.direction === dir) ?? {
        direction: dir,
        bid: undefined,
        isCurrent: false,
        isLast: false
      }
    )
  )
})

watch(
  () => bridge.calls.value.length,
  async () => {
    await nextTick()
    if (scrollRef.value) {
      scrollRef.value.scrollTop = scrollRef.value.scrollHeight
    }
  }
)
</script>

<style scoped lang="scss">
.auction-table {
  flex: 0 1 auto;
  min-height: 0;

  &__scroll {
    overflow-y: auto;
    max-height: clamp(92px, 24vh, 210px);
  }

  &__grid {
    width: 100%;
    border-collapse: collapse;
    table-layout: fixed;
    font-variant-numeric: tabular-nums;

    th {
      padding: 5px 2px;
      background: var(--surface-soft);
      border-bottom: 1px solid var(--border);
      font-size: 13px;
      font-weight: 700;
      color: var(--muted);
      text-align: center;

      &.is-dealer {
        color: var(--accent);
      }
    }

    td {
      height: 32px;
      padding: 2px;
      border-bottom: 1px solid var(--border-soft);
      border-right: 1px solid var(--border-soft);
      text-align: center;

      &:last-child {
        border-right: none;
      }
    }
  }

  &__cell {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    height: 100%;
    border-radius: 6px;
    font-size: 15px;
    font-weight: 600;
    color: var(--text);

    &.is-last {
      background: var(--accent-soft);
      color: var(--accent);
    }

    &.is-current {
      background: var(--gold-soft);
      box-shadow: inset 0 0 0 1.5px var(--gold);
    }
  }

  &.is-clickable {
    cursor: pointer;
  }

  &__open {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    height: 24px;
    padding: 0 10px;
    border: 1px solid var(--accent-border);
    border-radius: 999px;
    background: var(--accent-soft);
    color: var(--accent);
    font-size: 11px;
    font-weight: 700;
    cursor: pointer;

    &:hover {
      background: var(--accent);
      color: #f7f2e6;
    }
  }

  &__cursor {
    display: inline-block;
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--gold);
  }

  &__summary {
    display: flex;
    align-items: center;
    gap: 5px;
    flex-wrap: wrap;
    padding: 6px 12px;
    border-top: 1px solid var(--border);
    background: var(--surface-soft);
    font-size: 11px;
    color: var(--muted);

    strong {
      font-size: 13px;
      color: var(--accent);
      font-variant-numeric: tabular-nums;
    }
  }

  &__summary-label {
    font-weight: 600;
    color: var(--text);
  }

  &__restore {
    margin-left: auto;
    padding: 2px 9px;
    border: 1px solid var(--accent-border);
    border-radius: 999px;
    background: var(--surface);
    color: var(--accent);
    font-size: 11px;
    font-weight: 600;
    cursor: pointer;

    &:hover {
      background: var(--accent);
      color: #f7f2e6;
    }
  }
}
</style>
