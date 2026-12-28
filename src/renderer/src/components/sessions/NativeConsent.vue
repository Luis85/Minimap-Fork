<script setup lang="ts">
/** Der Knopf, der einer Anfrage zustimmt oder sie beantwortet; am Pfeil steht, was mehr erlaubt als diese eine Aktion. */
import { useMessages } from '../../composables/use-i18n'
import type { MenuItem } from '../../menus/menu-items'
import MenuArrow from '../ui/MenuArrow.vue'

defineProps<{
  word: string | undefined
  disabled: boolean
  wider: MenuItem[]
  /** Die Anfrage ist schon beantwortet oder abgelaufen. */
  locked: boolean
  /** Die Kennung der Zeile mit der Warnung. */
  warning: string
  /** Vorleser hören die Warnung auch am Knopf selbst. */
  dangerous: boolean
}>()
defineEmits<{ decide: [] }>()
const t = useMessages()
</script>

<template>
  <div class="split-button">
    <button
      type="button"
      class="button primary"
      :class="{ main: wider.length }"
      :aria-describedby="dangerous ? warning : undefined"
      :disabled="disabled"
      @click="$emit('decide')"
    >
      {{ word }}
    </button>
    <MenuArrow
      v-if="wider.length"
      :items="wider"
      :label="t.nativeDecision.more"
      :disabled="locked"
      :aria-describedby="warning"
    />
  </div>
</template>
