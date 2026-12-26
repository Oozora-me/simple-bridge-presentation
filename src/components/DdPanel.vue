<template>
  <section class="panel dd-panel">
    <div class="panel__header">
      <h2>双明手分析</h2>
      <span class="panel__meta">
        <template v-if="bridge.anyHandHidden.value">已暂停</template>
        <template v-else-if="!bridge.isCompleteDeal.value">牌型不完整</template>
        <template v-else-if="bridge.ddTableLoading.value">求解中…</template>
        <template v-else-if="bridge.ddTableError.value">求解失败</template>
        <template v-else-if="bridge.ddTable.value">DDS · 已就绪</template>
        <template v-else>等待计算</template>
      </span>
    </div>

    <div class="dd-panel__body">
      <div v-if="bridge.anyHandHidden.value" class="dd-panel__empty">
        <strong>双明手已暂停</strong>
        <p>手牌被遮盖时无法推演四家牌面，恢复显示后自动重新计算。</p>
      </div>

      <template v-else-if="bridge.ddTable.value">
        <div class="dd-panel__hint">
          行 = 将牌，列 = 庄家 · <strong>点格子进入分析</strong>
        </div>

        <table class="dd-grid">
          <thead>
            <tr>
              <th class="dd-grid__corner">定约</th>
              <th v-for="dir in COLS" :key="dir">{{ DIRECTION_LABELS[dir].short }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(strain, rowIndex) in ROWS" :key="strain">
              <th :class="{ 'is-red': isRedStrain(strain) }">{{ STRAIN_SYMBOLS[strain] }}</th>
              <td v-for="(dir, colIndex) in COLS" :key="dir">
                <button
                  type="button"
                  class="dd-grid__cell"
                  :class="{
                    'is-current': isCurrentContract(strain, dir),
                    'is-best': isRowBest(rowIndex, colIndex)
                  }"
                  :title="cellTitle(strain, dir, rowIndex, colIndex)"
                  @click="bridge.applyDdContract(strain, dir, declarerTricksOf(rowIndex, colIndex))"
                >{{ declarerTricksOf(rowIndex, colIndex) }}</button>
              </td>
            </tr>
          </tbody>
        </table>

        <div v-if="bridge.activeContract.value" class="dd-insight">
          <div class="dd-insight__line">
            <span>
              <strong>{{ getBidDescription(bridge.activeContract.value.bid) }}{{ doubleTag }}</strong>
              <small>{{ DIRECTION_LABELS[bridge.activeContract.value.declarer].short }} 主打</small>
            </span>
            <span class="dd-insight__tricks">
              双明手 <strong>{{ currentDdTricks }}</strong> / {{ targetTricks }} 墩
              <em :class="currentDelta >= 0 ? 'is-made' : 'is-down'">{{ formatDelta(currentDelta) }}</em>
            </span>
          </div>
          <div v-if="bridge.phase.value === 'finished'" class="dd-insight__actual">
            实战 {{ bridge.playState.value!.declarerTricks }} 墩
            <template v-if="bridge.playState.value!.declarerTricks !== currentDdTricks">
              · 较双明手 {{ formatDelta(bridge.playState.value!.declarerTricks - currentDdTricks) }}
            </template>
          </div>
        </div>

        <div v-if="bridge.ddPar.value" class="dd-par">
          <div class="dd-par__eyebrow">最佳定约 · PAR</div>
          <div class="dd-par__score">{{ parScoreLabel }}</div>
          <div class="dd-par__contracts">
            <span v-for="contract in bridge.ddPar.value.contracts" :key="contract">{{ contract }}</span>
          </div>
        </div>

        <div v-if="bridge.ddTableError.value" class="dd-panel__footer">
          <button type="button" class="dd-panel__retry" @click="bridge.requestTable()">重试</button>
        </div>
      </template>

      <div v-else-if="bridge.ddTableError.value" class="dd-panel__empty">
        <strong>双明手求解失败</strong>
        <p>{{ bridge.ddTableError.value }}</p>
        <button type="button" class="btn" @click="bridge.requestTable()">重试</button>
      </div>
      <div v-else-if="!bridge.isCompleteDeal.value" class="dd-panel__empty">
        <strong>需要完整 52 张牌</strong>
        <p>四家各 13 张且不重复时，才能计算双明手结果。可在「编辑手牌」中补牌。</p>
      </div>
      <div v-else class="dd-panel__empty">
        <strong>正在计算双明手…</strong>
        <p>首次调用本机 DDS 引擎需要约 1–3 秒。</p>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, inject } from 'vue'
import { BRIDGE_INJECTION_KEY } from '../hooks/useBridge'
import {
  BridgeBidType,
  CLOCKWISE_DIRECTIONS,
  DIRECTION_LABELS,
  Direction,
  getBidDescription,
  type BridgeStrain
} from '../utils/bridge'

const bridge = inject(BRIDGE_INJECTION_KEY)!

const ROWS: BridgeStrain[] = [
  BridgeBidType.NoTrump,
  BridgeBidType.Spade,
  BridgeBidType.Heart,
  BridgeBidType.Diamond,
  BridgeBidType.Club
]
const STRAIN_SYMBOLS: Record<BridgeStrain, string> = {
  [BridgeBidType.NoTrump]: 'NT',
  [BridgeBidType.Spade]: '♠',
  [BridgeBidType.Heart]: '♥',
  [BridgeBidType.Diamond]: '♦',
  [BridgeBidType.Club]: '♣'
}
const COLS = CLOCKWISE_DIRECTIONS

function isRedStrain (strain: BridgeStrain) {
  return strain === BridgeBidType.Heart || strain === BridgeBidType.Diamond
}

/** DDS resTable 每格即该列庄家方（庄家与其同伴）可赢墩数 */
function declarerTricksOf (rowIndex: number, colIndex: number): number {
  return bridge.ddTable.value?.[rowIndex]?.[colIndex] ?? 0
}

function rowBestValue (rowIndex: number): number {
  return Math.max(...COLS.map((_, colIndex) => declarerTricksOf(rowIndex, colIndex)))
}

function isRowBest (rowIndex: number, colIndex: number): boolean {
  return declarerTricksOf(rowIndex, colIndex) === rowBestValue(rowIndex)
}

function isCurrentContract (strain: BridgeStrain, dir: Direction): boolean {
  const contract = bridge.activeContract.value
  return Boolean(contract && contract.bid.bidType === strain && contract.declarer === dir)
}

function cellTitle (strain: BridgeStrain, dir: Direction, rowIndex: number, colIndex: number): string {
  const tricks = declarerTricksOf(rowIndex, colIndex)
  const level = Math.min(7, Math.max(1, tricks - 6))
  const openingLeader = DIRECTION_LABELS[CLOCKWISE_DIRECTIONS[(CLOCKWISE_DIRECTIONS.indexOf(dir) + 1) % 4]].short
  return `以 ${level}${STRAIN_SYMBOLS[strain]} 开始出牌分析（${DIRECTION_LABELS[dir].short} 主打，${openingLeader} 首攻）`
}

const doubleTag = computed(() => {
  const contract = bridge.activeContract.value
  return contract?.redoubled ? 'XX' : contract?.doubled ? 'X' : ''
})

const targetTricks = computed(() => 6 + (bridge.activeContract.value?.bid.bidLevel ?? 1))

const currentDdTricks = computed(() => {
  const contract = bridge.activeContract.value
  if (!contract) return 0
  if (bridge.dda.value?.plays === bridge.plays.value.length) {
    return bridge.dda.value.declarerTricks
  }
  const rowIndex = ROWS.indexOf(contract.bid.bidType as BridgeStrain)
  const colIndex = COLS.indexOf(contract.declarer)
  if (rowIndex < 0 || colIndex < 0) return 0
  return declarerTricksOf(rowIndex, colIndex)
})

const currentDelta = computed(() => currentDdTricks.value - targetTricks.value)

const parScoreLabel = computed(() => {
  const score = bridge.ddPar.value?.score ?? 0
  if (score === 0) return '0'
  return score > 0 ? `NS +${score}` : `EW +${-score}`
})

function formatDelta (delta: number): string {
  return delta > 0 ? `+${delta}` : delta === 0 ? '=' : `${delta}`
}
</script>

<style scoped lang="scss">
.dd-panel {
  flex: none;

  &__body {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 8px 12px 10px;
  }

  &__hint {
    font-size: 10.5px;
    line-height: 1.4;
    color: var(--muted);

    strong {
      color: var(--accent);
    }
  }

  &__footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 10px;
    color: var(--muted);
  }

  &__retry {
    border: none;
    background: none;
    color: var(--gold);
    font-size: 11px;
    text-decoration: underline;
    cursor: pointer;
  }

  &__empty {
    padding: 16px 6px;
    text-align: center;

    strong {
      font-size: 13px;
      color: var(--text);
    }

    p {
      margin: 5px 0 8px;
      font-size: 11px;
      line-height: 1.5;
      color: var(--muted);
    }
  }
}

.dd-grid {
  width: 100%;
  border-collapse: separate;
  border-spacing: 2px;
  text-align: center;
  font-variant-numeric: tabular-nums;

  th {
    padding: 2px 0;
    font-size: 12px;
    font-weight: 600;
    color: var(--muted);

    &.is-red {
      color: var(--suit-red);
    }
  }

  &__corner {
    text-align: left !important;
    padding-left: 2px !important;
    font-size: 10px !important;
  }

  &__cell {
    width: 100%;
    height: 22px;
    border: 1px solid transparent;
    border-radius: 6px;
    background: var(--surface-soft);
    color: var(--text);
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    transition: background-color 0.12s ease, color 0.12s ease, border-color 0.12s ease;

    &:hover {
      background: var(--gold);
      color: #fff8e8;
    }

    &.is-best {
      background: var(--gold-soft);
      border-color: rgba(157, 111, 34, 0.45);
      color: #7a5413;
      font-weight: 700;
    }

    &.is-current {
      background: var(--accent);
      color: #f7f2e6;
      font-weight: 700;
      border-color: var(--accent);
    }
  }
}

.dd-insight {
  padding: 6px 10px;
  border: 1px solid var(--accent-border);
  border-radius: 8px;
  background: var(--accent-soft);
  font-size: 11.5px;

  &__line {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;

    strong {
      font-size: 14px;
      color: var(--accent);
    }

    small {
      margin-left: 5px;
      font-size: 11px;
      color: var(--muted);
    }
  }

  &__tricks {
    white-space: nowrap;
    color: var(--muted);

    strong {
      color: var(--text);
    }

    em {
      margin-left: 3px;
      padding: 1px 5px;
      border-radius: 999px;
      font-size: 10px;
      font-style: normal;
      font-weight: 700;

      &.is-made {
        background: #d9f2e3;
        color: #146c43;
      }

      &.is-down {
        background: #fbe0dd;
        color: #b3261e;
      }
    }
  }

  &__actual {
    margin-top: 4px;
    padding-top: 4px;
    border-top: 1px dashed var(--accent-border);
    font-size: 11px;
    color: var(--muted);
  }
}

.dd-par {
  padding: 6px 10px;
  border: 1px solid rgba(157, 111, 34, 0.35);
  border-radius: 8px;
  background: linear-gradient(135deg, var(--gold-soft) 0%, var(--surface) 100%);

  &__eyebrow {
    font-size: 10px;
    font-weight: 600;
    letter-spacing: 0.12em;
    color: var(--gold);
  }

  &__score {
    margin-top: 2px;
    font-family: var(--font-display);
    font-size: 20px;
    font-weight: 700;
    color: var(--text);
    line-height: 1.1;
    font-variant-numeric: tabular-nums;
  }

  &__contracts {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
    margin-top: 3px;

    span {
      padding: 1px 7px;
      border: 1px solid rgba(157, 111, 34, 0.35);
      border-radius: 999px;
      background: var(--surface);
      font-size: 11px;
      color: var(--text);
    }
  }
}
</style>
