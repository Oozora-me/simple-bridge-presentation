<template>
  <Card class="bridge-card">
    <template #content>
      <div class="bridge-card-content">
        {{ value }}

        <div class="bridge-card-operations">
          <i class="pi pi-times" :style="{ color: 'var(--p-red-500)', fontSize: '12px' }" @click="removeCard"></i>
        </div>
      </div>
    </template>
  </Card>
</template>

<script setup lang="ts">
import Card from 'primevue/card'
import { BridgeCardType, BridgeCardValue } from '../utils/bridge'

defineProps<{ type: BridgeCardType, value: BridgeCardValue }>()

const emits = defineEmits<{
  (event: 'remove'): void
}>()

function removeCard () {
  emits('remove')
}
</script>

<style scoped lang="scss">
.bridge-card {
  --p-card-body-padding: 2px 1em;
  position: relative;

  :deep(.p-card-content) {
    font-size: 30px;
  }

  &-operations {
    position: absolute;
    top: -20px;
    right: 0;

    display: none;
  }

  &:hover {
    .bridge-card-operations {
      display: block;
    }
  }
}
</style>
