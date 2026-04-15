<template>
  <div class="bridge-gamer">
    <div class="bridge-gamer-summary">
      <Tag severity="secondary" :value="head(direction)"></Tag>&nbsp;
      <Tag severity="info" :value="`${hcp}HCP`"></Tag>
      <div class="bridge-gamer-summary-operations">
        <Button
          rounded
          size="small"
          variant="text"
          icon="pi pi-plus"
          @click="triggerCard($event)"
          :disabled="cards.length >= 13"
        ></Button>&nbsp;
        <Button rounded size="small" variant="text" severity="danger" icon="pi pi-times" @click="clearCards"></Button>
      </div>
    </div>
    <div class="bridge-gamer-cards">
      <div
        class="bridge-gamer-cards-section"
        v-for="(signals, index) in bridgeCardTypeSignals"
      >
        <div>{{ signals[1] }}</div>&nbsp;&nbsp;
        <div>
          <BridgeCards
            :cards="sortedCards[index].cards"
            @removeCard="removeCard"
          ></BridgeCards>
        </div>
        <div class="bridge-gamer-cards-section-operations">
          <Button size="small" @click="clearCards">Reset</Button>
        </div>
      </div>
    </div>

    <Popover ref="op">
      <BridgeCardsBoard
        class="bridge-cards-boards"
        @select="selectCard"
      ></BridgeCardsBoard>
    </Popover>
  </div>
</template>

<script setup lang="ts">
import Button from 'primevue/button'
import BridgeCards from './BridgeCards.vue';
import { Direction, bridgeCardTypeSignals, getHcp, sortCards, type BridgeCardPair } from '../utils/bridge';
import { Popover, Tag } from 'primevue';
import { computed, inject, nextTick, ref } from 'vue';
import { head } from 'lodash-es';
import { BRIDGE_INJECTION_KEY } from '../hooks/useBridge';
import BridgeCardsBoard from './BridgeCardsBoard.vue';

const props = defineProps<{
  direction: Direction,
  cards: Array<BridgeCardPair>
}>()

const bridge = inject(BRIDGE_INJECTION_KEY)
const sortedCards = computed(() => sortCards(props.cards))
const hcp = computed(() => getHcp(props.cards))
const op = ref<InstanceType<typeof Popover>>()
  
function triggerCard (event: Event) {
  op.value?.hide()
  
  nextTick(() => op.value?.show(event))
}

function selectCard (card: BridgeCardPair) {
  bridge?.insertGamerCards(props.direction, [card])
  op.value?.hide()
}

function clearCards () {
  bridge?.clearGamerCards(props.direction)
}

function removeCard (card: BridgeCardPair) {
  bridge?.removeGamerCard(props.direction, card)
}

</script>

<style scoped lang="scss">
.bridge-gamer {
  &-summary {
    display: flex;
    align-items: center;
    height: 40px;

    &-operations {
      // display: none;
      margin-left: 100px;
    }
  }

  &:hover {
    .bridge-gamer-summary-operations {
      display: block;
    }
  }
  &-cards {
    display: flex;
    flex-direction: column;
    
    &-section {
      display: flex;
      align-items: center;
      margin-bottom: 4px;
      height: 45px;

      &-operations {
        display: none;
        margin-left: auto;
      }

      // &:hover {
      //   .bridge-gamer-cards-section-operations {
      //     display: block;
      //   }
      // }
    }
  }
}
</style>
