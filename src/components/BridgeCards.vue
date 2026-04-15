<template>
  <div class="bridge-cards">
    <BridgeCard
      class="bridge-card-item"
      v-for="(card, index) in cards"
      :key="index"
      :type="card.cardType"
      :value="card.cardValue"
      @remove="removeCard(card)"
    ></BridgeCard>
  </div>
</template>

<script setup lang="ts">
import BridgeCard from './BridgeCard.vue'
import { type BridgeCardPair } from '../utils/bridge'

defineProps<{ cards: Array<BridgeCardPair> }>()
const emits = defineEmits<{
  (event: 'removeCard', payload: BridgeCardPair): void
}>()

function removeCard (card: BridgeCardPair) {
  emits('removeCard', card)
}
</script>

<style scoped lang="scss">
.bridge-cards {
  display: flex;

  .bridge-card-item {
    margin-right: 4px;
  }
}
</style>
