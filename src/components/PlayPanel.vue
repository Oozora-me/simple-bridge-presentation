<template>
  <section class="panel play-panel">
    <div class="panel__header">
      <h2>{{ bridge.phase.value === 'finished' ? '本副结算' : '打牌' }}</h2>
      <span class="panel__meta">
        {{ bridge.phase.value === 'finished' ? '13 墩已打完' : `第 ${state.currentTrickNumber} 墩` }}
      </span>
    </div>

    <div v-if="bridge.phase.value === 'passedOut'" class="play-panel__passed">
      <div class="play-panel__big">全部不叫</div>
      <p>本副无人叫牌，重新叫牌或发一副新牌。</p>
      <div class="play-panel__actions">
        <button type="button" class="btn btn--primary" @click="bridge.resetAuction()">重新叫牌</button>
        <button type="button" class="btn" @click="bridge.deal()">发新牌</button>
      </div>
    </div>

    <div v-else class="play-panel__body">
      <div v-if="bridge.phase.value === 'finished' && state.score" class="play-panel__result">
        <div class="play-panel__score" :class="{ 'is-defender': state.score.side === 'defender' }">
          {{ state.score.side === 'declarer' ? '定约方' : '防守方' }} +{{ state.score.points }}
        </div>
        <p class="play-panel__summary">{{ state.score.summary }}</p>
        <div class="play-panel__tricks">
          <span>庄家方 <strong>{{ state.declarerTricks }}</strong> / {{ state.score.targetTricks }} 墩</span>
          <span>防守方 <strong>{{ 13 - state.declarerTricks }}</strong> 墩</span>
        </div>
      </div>

      <template v-else>
        <div class="play-panel__turn">
          <span>轮到 <strong>{{ DIRECTION_LABELS[state.currentTurn!].zh }}</strong></span>
          <span class="play-panel__lead">
            {{ state.currentTrick.length === 0 ? '首攻任意' : `须跟 ${CARD_TYPE_SYMBOLS[state.currentTrick[0].card.cardType]}` }}
          </span>
        </div>
        <div v-if="state.lastCompletedTrick" class="play-panel__last">
          上一墩 {{ DIRECTION_LABELS[state.lastCompletedTrick.winner].zh }} 赢
        </div>
      </template>

      <div v-if="bridge.assumedContract.value" class="assumed-bar">
        <span>假设定约 <strong>{{ getBidDescription(bridge.assumedContract.value.bid) }}</strong> · {{ DIRECTION_LABELS[bridge.assumedContract.value.declarer].zh }} 主打</span>
        <button type="button" @click="bridge.restoreOriginalContract()">恢复原定约</button>
      </div>

      <!-- 当前局面的双明手推演；完整 20 定约表见下方「双明手分析」面板 -->
      <div v-if="bridge.phase.value === 'playing'" class="dda-box">
        <div class="dda-box__title">
          <span>当前局面分析</span>
          <small>DDS</small>
        </div>

        <div v-if="bridge.ddaLoading.value" class="dda-box__loading">分析中…</div>
        <div v-else-if="bridge.dda.value?.error" class="dda-box__loading">
          {{ bridge.dda.value.error }}
          <button type="button" class="text-btn" @click="bridge.requestDda()">重试</button>
        </div>
        <template v-else-if="bridge.dda.value">
          <div class="dda-box__tricks">
            <span>庄家方最多 <strong>{{ bridge.dda.value.declarerTricks }}</strong> 墩</span>
            <span class="dda-box__divider">·</span>
            <span>防守方 {{ bridge.dda.value.defenderTricks }} 墩</span>
          </div>
          <div v-if="bridge.dda.value.bestCard" class="dda-box__best">
            建议 {{ DIRECTION_LABELS[state.currentTurn!].zh }} 出
            <strong :class="{ 'is-red': isRed(bridge.dda.value.bestCard.cardType) }">
              {{ bridge.dda.value.bestCard.cardValue }}{{ CARD_TYPE_SYMBOLS[bridge.dda.value.bestCard.cardType] }}
            </strong>
          </div>
          <div class="dda-box__actions">
            <button
              type="button"
              class="btn btn--primary"
              :disabled="!bridge.dda.value.bestCard"
              @click="bridge.playBestCard()"
            >按最优出牌</button>
            <button
              type="button"
              class="btn"
              :class="{ 'btn--primary': bridge.autoPlay.value }"
              @click="bridge.toggleAutoPlay()"
            >{{ bridge.autoPlay.value ? '停止自动' : '自动打完' }}</button>
          </div>
        </template>
        <div v-else class="dda-box__loading">等待局面…</div>
      </div>

      <div class="play-panel__actions">
        <button type="button" class="btn" :disabled="bridge.plays.value.length === 0" @click="bridge.undoPlay()">
          撤销一张
        </button>
        <button type="button" class="btn" @click="bridge.resetPlay()">重打本副</button>
        <button type="button" class="btn" @click="bridge.resetAuction()">重新叫牌</button>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, inject } from 'vue'
import { BRIDGE_INJECTION_KEY } from '../hooks/useBridge'
import {
  CARD_TYPE_SYMBOLS,
  DIRECTION_LABELS,
  RED_CARD_TYPES,
  getBidDescription,
  type BridgeCardType
} from '../utils/bridge'

const bridge = inject(BRIDGE_INJECTION_KEY)!
const state = computed(() => bridge.playState.value!)

function isRed (cardType: BridgeCardType) {
  return RED_CARD_TYPES.includes(cardType)
}
</script>

<style scoped lang="scss">
.play-panel {
  flex: 1 1 auto;
  min-height: 0;

  &__body,
  &__passed {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 7px;
    padding: 9px 12px;
    justify-content: center;
  }

  &__turn {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 13px;
    color: var(--muted);

    strong {
      font-size: 16px;
      color: var(--text);
    }
  }

  &__lead {
    padding: 2px 8px;
    border-radius: 999px;
    background: var(--gold-soft);
    color: #7a5413;
    font-size: 11px;
    font-weight: 600;
  }

  &__last {
    font-size: 11px;
    color: var(--muted);
  }

  &__actions {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  &__result {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
    text-align: center;
  }

  &__big,
  &__score {
    font-family: var(--font-display);
    font-size: 24px;
    font-weight: 700;
    color: var(--accent);
    font-variant-numeric: tabular-nums;

    &.is-defender {
      color: var(--gold);
    }
  }

  &__summary,
  &__passed p {
    margin: 0;
    font-size: 12px;
    color: var(--muted);
    line-height: 1.5;
  }

  &__tricks {
    display: flex;
    justify-content: center;
    gap: 16px;
    font-size: 12px;
    color: var(--muted);

    strong {
      font-size: 15px;
      color: var(--text);
    }
  }

  &__passed .play-panel__actions {
    justify-content: center;
    margin-top: 8px;
  }
}

.dda-box {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 9px 11px;
  border: 1px solid rgba(157, 111, 34, 0.34);
  border-radius: 8px;
  background: linear-gradient(180deg, #fdf8ec 0%, #f8f0dc 100%);

  &__title {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 11px;
    font-weight: 700;
    color: #7a5413;

    small {
      padding: 0 5px;
      border-radius: 4px;
      background: rgba(157, 111, 34, 0.16);
      font-size: 9px;
      letter-spacing: 0.06em;
    }
  }

  &__tricks,
  &__best {
    font-size: 12px;
    color: var(--text);

    strong {
      font-size: 14px;
      color: var(--accent);
      font-variant-numeric: tabular-nums;

      &.is-red { color: var(--suit-red); }
    }
  }

  &__tricks {
    display: flex;
    align-items: baseline;
    gap: 6px;
  }

  &__divider {
    color: var(--muted);
  }

  &__best strong {
    font-size: 16px;
    font-weight: 700;
  }

  &__actions {
    display: flex;
    gap: 6px;
    margin-top: 2px;

    .btn {
      height: 28px;
      padding: 0 10px;
      font-size: 12px;
    }
  }

  &__loading {
    font-size: 12px;
    color: var(--muted);
  }
}

.assumed-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 6px 10px;
  border: 1px solid var(--accent-border);
  border-radius: 8px;
  background: var(--accent-soft);
  font-size: 11.5px;
  color: var(--accent);

  strong {
    font-size: 14px;
  }

  button {
    border: 1px solid var(--accent-border);
    border-radius: 999px;
    background: var(--surface);
    color: var(--accent);
    padding: 2px 9px;
    font-size: 11px;
    font-weight: 600;
    cursor: pointer;

    &:hover {
      background: var(--accent);
      color: #f7f2e6;
    }
  }
}

.text-btn {
  margin-left: 6px;
  border: none;
  background: none;
  color: var(--gold);
  text-decoration: underline;
  cursor: pointer;
  font-size: 11px;
}
</style>
