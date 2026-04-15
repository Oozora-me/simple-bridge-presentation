<template>
  <div class="game-board">
    <div class="game-board-row game-board-top">
      <BridgeGamer
        v-bind="bridge.gamers.value.North"
        class="game-board-gamer"
      ></BridgeGamer>
    </div>
    <div class="game-board-row game-board-center">
      <BridgeGamer
        v-bind="bridge.gamers.value.West"
        class="game-board-gamer"
      ></BridgeGamer>
      <BridgeGamer
        v-bind="bridge.gamers.value.East"
        class="game-board-gamer"
      ></BridgeGamer>
    </div>
    <div class="game-board-row game-board-bottom">
      <BridgeGamer
        v-bind="bridge.gamers.value.South"
        class="game-board-gamer"
      ></BridgeGamer>
    </div>
    <div class="game-board-operations">
      <ColorPicker class="game-board-operation-item game-board-operation-item-color-picker" v-model="backgroundColor"></ColorPicker>
      <Button
        class="game-board-operation-item"
        severity="secondary"
        variant="outlined"
        :icon="`pi ${isFullscreen ? 'pi-window-minimize' : 'pi-window-maximize'}`"
        @click="toggleFullscreen"
      ></Button>
      <Button class="game-board-operation-item" severity="info" variant="outlined" @click="bridge.shuffle()">Shuffle</Button>
      <Button class="game-board-operation-item" severity="danger" variant="outlined" @click="bridge.reset">Reset</Button>
    </div>
    <div class="game-board-auction">
      <BridgeAuctionBoard :auctions="bridge.auctions.value"></BridgeAuctionBoard>
    </div>
  </div>
</template>

<script setup lang="ts">
import Button from 'primevue/button'
import { useFullscreen, useStorage } from '@vueuse/core'
import { BRIDGE_INJECTION_KEY, useBridge } from '../hooks/useBridge'
import BridgeGamer from './BridgeGamer.vue'
import BridgeAuctionBoard from './BridgeAuctionBoard.vue'
import { provide, watch } from 'vue'
import { ColorPicker } from 'primevue'

const bridge = useBridge()

provide(BRIDGE_INJECTION_KEY, bridge)

const { isFullscreen, toggle } = useFullscreen(document.documentElement)
const backgroundColor = useStorage('app-background-color', '#d1fae5')

function toggleFullscreen () {
  toggle()
}

watch(
  () => backgroundColor.value,
  () => {
    document.body.style.backgroundColor = `#${backgroundColor.value}`
  },
  { immediate: true }
)
</script>

<style scoped lang="scss">
.game-board {
  --gamer-width: 680px;
  --auction-width: 280px;

  position: relative;
  display: flex;
  flex-direction: column;

  .game-board-row {
    flex: 1;
    justify-content: center;
  }

  /**
    .game-board-top .game-board-gamer,
    .game-board-bottom .game-board-gamer {
      margin-left: calc(var(--gamer-width) / 2);
    }
  */

  .game-board-top,
  .game-board-bottom {
    display: flex;
    justify-content: center;
  }

  .game-board-center {
    display: flex;
  }

  .game-board-gamer {
    width: var(--gamer-width);
  }

  .game-board-operations {
    position: absolute;
    left: 0;
    top: 0;
    display: flex;
    
    .game-board-operation-item {
      margin-right: 1em;
      align-items: center;

      &-color-picker {
        align-self: center;
        // border: 2px solid gray;
        padding: 2px;
        background: black;
        // border-radius: var(--p-colorpicker-preview-border-radius);
        outline: none;

        :deep(input) {
          border-radius: 0;
          outline: none;
        }
      }
    }
  }

  .game-board-auction {
    position: absolute;
    right: 0;
    top: 0;
    display: flex;
    flex-direction: column;
    
    width: var(--auction-width);
  }
}
</style>
