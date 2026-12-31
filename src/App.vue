<template>
  <div class="presentation" :style="{ '--fit': fit }">
    <header class="toolbar">
      <div class="toolbar__brand">
        <span class="toolbar__mark">♠</span>
        <div>
          <h1>桥牌叫牌与出牌演示</h1>
          <span class="toolbar__subtitle">
            Bridge Bidding &amp; Play Presentation
            <a class="toolbar__beian" href="https://beian.miit.gov.cn/" target="_blank" rel="noreferrer" data-beian>皖ICP备2025094591号-2</a>
          </span>
        </div>
      </div>

      <div class="toolbar__actions">
        <div class="dealer" title="发牌者：本副第一个叫牌的人，切换后会清空叫牌与出牌记录">
          <span class="dealer__label">发牌者</span>
          <button
            v-for="dir in CLOCKWISE_DIRECTIONS"
            :key="dir"
            type="button"
            class="dealer__btn"
            :class="{ 'is-active': bridge.dealer.value === dir }"
            @click="bridge.setDealer(dir)"
          >{{ DIRECTION_LABELS[dir].short }}</button>
        </div>

        <span class="toolbar__divider"></span>

        <button type="button" class="btn btn--primary" @click="bridge.deal()">发新牌</button>
        <button type="button" class="btn" :disabled="!canUndo" @click="bridge.undo()">撤销</button>
        <button
          type="button"
          class="btn"
          :disabled="!bridge.calls.value.length"
          @click="bridge.resetAuction()"
        >重设叫牌</button>
        <button
          type="button"
          class="btn"
          :class="{ 'is-edit-active': bridge.editMode.value }"
          @click="bridge.toggleEditMode()"
        >{{ bridge.editMode.value ? '完成编辑' : '编辑手牌' }}</button>
        <button
          type="button"
          class="btn"
          :class="{ 'is-edit-active': bridge.allHandsHidden.value }"
          :title="bridge.allHandsHidden.value ? '显示四家手牌' : '隐藏四家手牌'"
          @click="toggleAllHands"
        >{{ bridge.allHandsHidden.value ? '显示手牌' : '隐藏手牌' }}</button>

        <span class="toolbar__divider"></span>

        <div class="theme-picker" title="切换牌桌风格">
          <span class="theme-picker__label">风格</span>
          <button
            v-for="item in THEMES"
            :key="item.id"
            type="button"
            class="theme-picker__dot"
            :class="{ 'is-active': theme === item.id }"
            :style="{ background: item.color }"
            :title="item.label"
            :aria-label="item.label"
            @click="theme = item.id"
          ></button>
        </div>
        <button
          type="button"
          class="btn btn--icon"
          :title="isFullscreen ? '退出全屏' : '全屏演示'"
          @click="toggleFullscreen"
        >{{ isFullscreen ? '⤡' : '⤢' }}</button>
      </div>
    </header>

    <main class="layout">
      <section class="table-area">
        <div class="table-surface">
          <BridgeHand
            class="hand-north"
            :direction="Direction.North"
            :cards="bridge.remainingGamers.value.North.cards"
            :is-turn="isTurn(Direction.North)"
            :is-dealer="bridge.dealer.value === Direction.North"
            :is-declarer="isDeclarer(Direction.North)"
            :is-dummy="bridge.playState.value?.dummy === Direction.North"
            :mode="handMode"
            :hidden="bridge.hiddenHands.value.includes(Direction.North)"
            @toggle-hidden="bridge.toggleHandHidden(Direction.North)"
          />

          <div class="table-middle">
            <BridgeHand
              class="hand-west"
              :direction="Direction.West"
              :cards="bridge.remainingGamers.value.West.cards"
              :is-turn="isTurn(Direction.West)"
              :is-dealer="bridge.dealer.value === Direction.West"
              :is-declarer="isDeclarer(Direction.West)"
              :is-dummy="bridge.playState.value?.dummy === Direction.West"
              :mode="handMode"
              :hidden="bridge.hiddenHands.value.includes(Direction.West)"
              @toggle-hidden="bridge.toggleHandHidden(Direction.West)"
            />

            <AuctionStatus v-if="bridge.phase.value === 'bidding'" />
            <div v-else-if="bridge.phase.value === 'editing'" class="center-banner">
              <div class="center-banner__eyebrow">手牌编辑</div>
              <div class="center-banner__title">摆牌模式</div>
              <p>点牌移除，点 + 补牌。完成后退出编辑，即可重新叫牌与出牌。</p>
              <button type="button" class="text-btn" @click="bridge.toggleEditMode()">完成编辑</button>
            </div>
            <div v-else-if="bridge.phase.value === 'passedOut'" class="center-banner">
              <div class="center-banner__eyebrow">叫牌结束</div>
              <div class="center-banner__title">全部不叫</div>
              <button type="button" class="text-btn" @click="bridge.resetAuction()">重新叫牌</button>
            </div>
            <TrickBoard v-else />

            <BridgeHand
              class="hand-east"
              :direction="Direction.East"
              :cards="bridge.remainingGamers.value.East.cards"
              :is-turn="isTurn(Direction.East)"
              :is-dealer="bridge.dealer.value === Direction.East"
              :is-declarer="isDeclarer(Direction.East)"
              :is-dummy="bridge.playState.value?.dummy === Direction.East"
              :mode="handMode"
              :hidden="bridge.hiddenHands.value.includes(Direction.East)"
              @toggle-hidden="bridge.toggleHandHidden(Direction.East)"
            />
          </div>

          <BridgeHand
            class="hand-south"
            :direction="Direction.South"
            :cards="bridge.remainingGamers.value.South.cards"
            :is-turn="isTurn(Direction.South)"
            :is-dealer="bridge.dealer.value === Direction.South"
            :is-declarer="isDeclarer(Direction.South)"
            :is-dummy="bridge.playState.value?.dummy === Direction.South"
            :mode="handMode"
            :hidden="bridge.hiddenHands.value.includes(Direction.South)"
            @toggle-hidden="bridge.toggleHandHidden(Direction.South)"
          />
        </div>
      </section>

      <aside class="side-panel">
        <div class="auction-anchor">
          <AuctionTable
            :bidding="bridge.phase.value === 'bidding'"
            @open-bid="bidPopoverOpen = true"
          />
          <BidPanel
            v-if="bridge.phase.value === 'bidding' && bidPopoverOpen"
            class="bid-popover"
          />
        </div>
        <DdPanel />
      </aside>
      <div v-if="bidPopoverOpen" class="popover-backdrop" @click="bidPopoverOpen = false"></div>
    </main>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, provide, ref, watch } from 'vue'
import { useFullscreen, useStorage } from '@vueuse/core'
import { BRIDGE_INJECTION_KEY, useBridge } from './hooks/useBridge'
import {
  BridgeBidType,
  CLOCKWISE_DIRECTIONS,
  DIRECTION_LABELS,
  Direction
} from './utils/bridge'
import BridgeHand from './components/BridgeHand.vue'
import AuctionStatus from './components/AuctionStatus.vue'
import TrickBoard from './components/TrickBoard.vue'
import AuctionTable from './components/AuctionTable.vue'
import BidPanel from './components/BidPanel.vue'
import DdPanel from './components/DdPanel.vue'
import type { CardMode } from './components/BridgeCard.vue'

const bridge = useBridge()
provide(BRIDGE_INJECTION_KEY, bridge)

const { isFullscreen, toggle } = useFullscreen(document.documentElement)
const THEMES = [
  { id: 'paper', label: '纸感绿', color: '#13543f' },
  { id: 'navy', label: '藏蓝', color: '#275882' },
  { id: 'walnut', label: '胡桃棕', color: '#66442d' },
  { id: 'slate', label: '石墨灰', color: '#465b54' }
] as const
const theme = useStorage('bridge-presentation-theme', 'paper')
const bidPopoverOpen = ref(false)

/** 牌桌按视口高度连续自适应缩放：保证任何高度下四家手牌与中央牌墩一屏完整呈现，不出现滚动 */
const fit = ref(1)
function updateFit () {
  const avail = window.innerHeight - 56 /* toolbar */ - 22 /* layout padding */ - 2 /* border */
  fit.value = Math.min(1.22, Math.max(0.62, avail / 830))
}

function toggleAllHands () {
  if (bridge.allHandsHidden.value) bridge.showAllHands()
  else bridge.hideAllHands()
}

watch(() => bridge.calls.value.length, () => { bidPopoverOpen.value = false })
watch(() => bridge.phase.value, () => { bidPopoverOpen.value = false })

const handMode = computed<CardMode>(() => {
  if (bridge.phase.value === 'editing') return 'edit'
  if (bridge.phase.value === 'playing') return 'play'
  return 'view'
})
const canUndo = computed(() => {
  if (bridge.assumedContract.value) return bridge.plays.value.length > 0
  return bridge.calls.value.length > 0 || bridge.plays.value.length > 0
})

function isTurn (direction: Direction) {
  return bridge.phase.value === 'editing'
    ? false
    : (bridge.auctionState.value.currentTurn === direction
      || bridge.playState.value?.currentTurn === direction)
}

/** 叫牌未结束前无法确定庄家，只在定约成立（含假设定约）后展示 */
function isDeclarer (direction: Direction) {
  return bridge.activeContract.value?.declarer === direction
    && (Boolean(bridge.assumedContract.value) || bridge.auctionState.value.ended)
}

function toggleFullscreen () {
  toggle()
}

watch(
  theme,
  (value) => { document.documentElement.dataset.theme = value },
  { immediate: true }
)

function onKeydown (event: KeyboardEvent) {
  if (event.metaKey || event.ctrlKey) {
    if (event.key.toLowerCase() === 'z') {
      event.preventDefault()
      bridge.undo()
    }
    return
  }
  if (event.altKey || event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) {
    return
  }

  const key = event.key.toLowerCase()
  if (key === 'escape') {
    if (bidPopoverOpen.value) {
      bidPopoverOpen.value = false
      return
    }
    if (bridge.editMode.value) {
      bridge.toggleEditMode()
      return
    }
  }
  if (bridge.phase.value !== 'bidding') return
  if (key === 'p') {
    bridge.placeBid({ bidType: BridgeBidType.Pass })
  } else if (key === 'x') {
    bridge.placeBid({ bidType: event.shiftKey ? BridgeBidType.Redouble : BridgeBidType.Double })
  }
}

onMounted(() => {
  updateFit()
  window.addEventListener('resize', updateFit)
  window.addEventListener('keydown', onKeydown)
})
onUnmounted(() => {
  window.removeEventListener('resize', updateFit)
  window.removeEventListener('keydown', onKeydown)
  bridge.dispose()
})
</script>

<style scoped lang="scss">
.presentation {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
}

.toolbar {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  height: 56px;
  padding: 0 20px;
  border-bottom: 1px solid var(--border);
  background: var(--surface);

  &__brand {
    display: flex;
    align-items: center;
    gap: 10px;

    h1 {
      margin: 0;
      font-size: 15px;
      font-weight: 700;
      line-height: 1.2;
    }
  }

  &__mark {
    font-size: 24px;
    color: var(--gold);
    line-height: 1;
  }

  &__subtitle {
    font-size: 10px;
    color: var(--muted);
    letter-spacing: 0.02em;
  }

  &__beian {
    margin-left: 6px;
    color: inherit;
    text-decoration: none;
    white-space: nowrap;

    &:hover {
      color: var(--gold);
      text-decoration: underline;
    }
  }

  &__actions {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: nowrap;
  }

  &__divider {
    width: 1px;
    height: 20px;
    background: var(--border);
    margin: 0 2px;
  }
}

.dealer {
  display: flex;
  align-items: center;
  gap: 3px;

  &__label {
    margin-right: 4px;
    font-size: 12px;
    color: var(--muted);
  }

  &__btn {
    height: 28px;
    min-width: 28px;
    padding: 0 6px;
    border: 1px solid var(--border);
    border-radius: 6px;
    background: var(--surface);
    color: var(--muted);
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;

    &:hover {
      border-color: var(--accent-border);
      color: var(--accent);
    }

    &.is-active {
      border-color: var(--accent);
      background: var(--accent);
      color: #f7f2e6;
    }
  }
}

.btn.is-edit-active {
  border-color: var(--gold);
  background: var(--gold-soft);
  color: #7a5413;
}

.theme-picker {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 32px;
  padding: 0 9px;
  border: 1px solid var(--border);
  border-radius: 999px;
  background: var(--surface);
  font-size: 12px;
  color: var(--muted);

  &__label {
    margin-right: 2px;
  }

  &__dot {
    width: 16px;
    height: 16px;
    padding: 0;
    border: 2px solid transparent;
    border-radius: 50%;
    cursor: pointer;
    transition: transform 0.12s ease, border-color 0.12s ease;

    &:hover {
      transform: scale(1.12);
    }

    &.is-active {
      border-color: var(--gold);
      box-shadow: 0 0 0 1px var(--surface) inset;
    }
  }
}

.layout {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: minmax(0, 1fr) 332px;
  gap: calc(12px * var(--fit, 1));
  padding: calc(10px * var(--fit, 1)) 16px calc(12px * var(--fit, 1));
}

.table-area {
  min-width: 0;
  min-height: 0;
  display: flex;
}

.table-surface {
  flex: 1;
  min-height: 0;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: calc(6px * var(--fit, 1));
  padding: calc(10px * var(--fit, 1)) calc(12px * var(--fit, 1));
  border: 1px solid rgba(232, 196, 120, 0.28);
  border-radius: 12px;
  background: radial-gradient(120% 90% at 50% 35%, var(--felt-1) 0%, var(--felt-2) 62%, var(--felt-3) 100%);
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.06), inset 0 0 60px rgba(0, 0, 0, 0.22);
}

.table-middle {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  gap: calc(10px * var(--fit, 1));
  align-items: center;
}

.center-banner {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 7px;
  width: 100%;
  max-width: 240px;
  padding: 16px 18px;
  border-radius: 12px;
  border: 1px solid rgba(232, 196, 120, 0.36);
  background: linear-gradient(180deg, var(--felt-panel-1) 0%, var(--felt-panel-2) 100%);
  box-shadow: 0 10px 24px -14px rgba(0, 0, 0, 0.6);
  color: #f7f1e0;
  text-align: center;

  &__eyebrow {
    font-size: 10px;
    font-weight: 600;
    letter-spacing: 0.18em;
    color: var(--gold);
  }

  &__title {
    font-size: 20px;
    font-weight: 500;
  }

  p {
    margin: 0;
    font-size: 11px;
    line-height: 1.5;
    color: rgba(247, 241, 224, 0.68);
  }
}

.text-btn {
  border: 1px solid rgba(232, 196, 120, 0.45);
  background: rgba(232, 196, 120, 0.14);
  color: #f2dca9;
  border-radius: 999px;
  padding: 3px 12px;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;

  &:hover {
    background: rgba(232, 196, 120, 0.28);
    color: #fff6df;
  }
}

.side-panel {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-height: 0;
  overflow: hidden;

  > :deep(.panel),
  > .auction-anchor {
    flex: none;
  }
}

.auction-anchor {
  position: relative;
}

.bid-popover {
  position: absolute;
  top: calc(100% + 8px);
  left: 0;
  right: 0;
  z-index: 60;
}

.popover-backdrop {
  position: fixed;
  inset: 0;
  z-index: 50;
}

.hand-north,
.hand-south {
  width: calc(520px * var(--fit, 1));
  max-width: 100%;
  margin: 0 auto;
  flex: none;
}

.hand-west,
.hand-east {
  width: calc(392px * var(--fit, 1));
  max-width: 100%;
  flex: none;
}

.hand-west {
  justify-self: start;
}

.hand-east {
  justify-self: end;
}

@media (max-width: 1100px) {
  .layout {
    grid-template-columns: minmax(0, 1fr) 296px;
    gap: 12px;
    padding: 12px;
  }

  .toolbar {
    padding: 0 12px;
  }
}
</style>
